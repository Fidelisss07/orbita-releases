import type { Session, WebContents } from 'electron'
import type { PermissionPrompt } from '../shared/types'
import { originOf } from '../shared/url'
import type { Browser } from './browser'

/** Permissões que sempre perguntam ao usuário (o padrão é negar). */
export const ASK = new Set(['media', 'geolocation', 'notifications', 'midi', 'midiSysex', 'clipboard-read', 'display-capture', 'idle-detection', 'window-management', 'speaker-selection'])
/** Permissões liberadas sem perguntar (não expõem dados nem dispositivos). */
export const ALLOW = new Set(['fullscreen', 'pointerLock', 'clipboard-sanitized-write', 'keyboardLock'])

interface Pending {
  prompt: PermissionPrompt
  key: string
  incognito: boolean
  wc: WebContents
  callbacks: ((ok: boolean) => void)[]
}

/** Nome guardado para a permissão (câmera e microfone juntos como "media"). */
export function permissionKey(permission: string): string {
  return permission === 'camera' || permission === 'microphone' ? 'media' : permission
}

/**
 * Pedidos de câmera, microfone, localização e notificações: negar por padrão, perguntar
 * e guardar a resposta por site. Abas anônimas não gravam nada no disco.
 */
export class Permissions {
  queue: Pending[] = []
  private nextId = 1
  private incognitoDecisions = new Map<string, 'allow' | 'deny'>()

  constructor(private browser: Browser) {
    this.attach(browser.mainSession, false)
    this.attach(browser.incognitoSession, true)
    browser.onUi('permission:answer', (p: { id: number; allow: boolean; remember: boolean }) => this.answer(p.id, p.allow, p.remember))
    browser.onPage('permissions:list', () => browser.db.listPermissions())
    browser.onPage('permissions:delete', (p: { origin: string; permission: string }) => browser.db.deletePermission(p.origin, p.permission))
    browser.tabs.on('closed', (tab) => {
      // Pedidos de uma aba fechada são negados.
      for (const q of this.queue.filter((x) => x.wc === tab.wc || x.wc.isDestroyed())) this.resolve(q, false)
    })
  }

  private decision(origin: string, permission: string, incognito: boolean): 'allow' | 'deny' | undefined {
    if (incognito) return this.incognitoDecisions.get(origin + '|' + permission)
    return this.browser.db.getPermission(origin, permission)
  }

  private attach(ses: Session, incognito: boolean): void {
    ses.setPermissionRequestHandler((wc, permission, callback, details) => {
      if (ALLOW.has(permission)) return callback(true)
      const origin = originOf(details.requestingUrl || wc.getURL())
      if (!origin || !ASK.has(permission)) return callback(false)
      const key = permissionKey(permission)
      const saved = this.decision(origin, key, incognito)
      if (saved) {
        if (saved === 'allow') this.markMedia(wc, key)
        return callback(saved === 'allow')
      }
      this.enqueue(wc, origin, key, incognito, callback, details as { mediaTypes?: string[] })
    })
    ses.setPermissionCheckHandler((_wc, permission, requestingOrigin) => {
      if (ALLOW.has(permission)) return true
      const origin = originOf(requestingOrigin)
      if (!origin) return false
      return this.decision(origin, permissionKey(permission), incognito) === 'allow'
    })
    ses.setDevicePermissionHandler(() => false) // USB/HID/serial: não
  }

  private enqueue(wc: WebContents, origin: string, permission: string, incognito: boolean, cb: (ok: boolean) => void, details: { mediaTypes?: string[] }): void {
    const same = this.queue.find((q) => q.wc === wc && q.prompt.origin === origin && q.prompt.permission === permission)
    if (same) {
      same.callbacks.push(cb)
      return
    }
    let shown = permission
    if (permission === 'media' && details.mediaTypes?.length === 1) shown = details.mediaTypes[0] === 'video' ? 'media-video' : 'media-audio'
    const pending: Pending = { prompt: { id: this.nextId++, origin, permission: shown }, key: permission, incognito, wc, callbacks: [cb] }
    this.queue.push(pending)
    if (this.queue.length === 1) this.show()
  }

  private show(): void {
    const head = this.queue[0]
    if (!head) {
      this.browser.overlay.send('permission:prompt', null)
      this.browser.overlay.hide('prompt')
      return
    }
    // Mostra o pedido quando a aba que pediu está na frente.
    const tab = this.browser.tabs.byWebContents(head.wc)
    if (tab && tab.id !== this.browser.tabs.activeId) this.browser.tabs.activate(tab.id)
    this.browser.overlay.send('permission:prompt', head.prompt)
    this.browser.overlay.show('prompt')
  }

  answer(id: number, allow: boolean, remember: boolean): void {
    const q = this.queue.find((x) => x.prompt.id === id)
    if (!q) return
    const key = q.key
    if (remember) {
      const d = allow ? 'allow' : 'deny'
      if (q.incognito) this.incognitoDecisions.set(q.prompt.origin + '|' + key, d)
      else this.browser.db.setPermission(q.prompt.origin, key, d)
    }
    if (allow) this.markMedia(q.wc, key)
    this.resolve(q, allow)
  }

  private resolve(q: Pending, ok: boolean): void {
    this.queue = this.queue.filter((x) => x !== q)
    for (const cb of q.callbacks) cb(ok)
    this.show()
    this.browser.tabs.active?.wc?.focus()
  }

  private markMedia(wc: WebContents, key: string): void {
    if (key !== 'media' && key !== 'display-capture') return
    const tab = this.browser.tabs.byWebContents(wc)
    if (tab) tab.usesMedia = true
  }

  clearIncognito(): void {
    this.incognitoDecisions.clear()
  }
}
