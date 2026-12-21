import fs from 'node:fs/promises'
import path from 'node:path'
import { EventEmitter } from 'node:events'
import { createRequire } from 'node:module'
import { app, ipcMain, net, webContents, type Session } from 'electron'
import { ElectronBlocker, fromElectronDetails, adsAndTrackingLists } from '@ghostery/adblocker-electron'
import { hostMatches, hostOf } from '../../shared/url'
import type { SettingsStore } from '../settings'

const DAY = 24 * 60 * 60 * 1000
const PRELOAD = createRequire(import.meta.url).resolve('@ghostery/adblocker-electron-preload')
const IPC_INJECT = '@ghostery/adblocker/inject-cosmetic-filters'
const IPC_MUTATION = '@ghostery/adblocker/is-mutation-observer-enabled'

export interface AdblockStats {
  ready: boolean
  lastUpdate: number
  lists: number
  error: string
}

/**
 * Bloqueio de anúncios e rastreadores na rede (@ghostery/adblocker-electron).
 *
 * Em vez de `enableBlockingInSession`, liga o motor às sessões aqui: a função da biblioteca registra os
 * canais IPC globais uma vez por sessão, e a segunda sessão (anônima) dava erro de canal repetido.
 * Também é aqui que entram o desligamento por site e o contador por aba.
 * Este é o ÚNICO lugar do projeto que registra onBeforeRequest/onHeadersReceived.
 */
export class Adblock extends EventEmitter {
  private engine: ElectronBlocker | null = null
  private error = ''
  private updating: Promise<void> | null = null
  private timer: NodeJS.Timeout | null = null
  private readonly dir = path.join(app.getPath('userData'), 'adblock')
  private readonly file = path.join(this.dir, 'engine.bin')

  constructor(
    private settings: SettingsStore,
    private sessions: Session[]
  ) {
    super()
    ipcMain.handle(IPC_INJECT, (e, url: string, msg?: unknown) => {
      if (!this.activeFor(e.sender.getURL())) return
      return this.engine?.onInjectCosmeticFilters(e as never, url, msg as never)
    })
    ipcMain.handle(IPC_MUTATION, (e) => this.engine?.onIsMutationObserverEnabled(e as never) ?? false)
    for (const ses of sessions) {
      ses.registerPreloadScript({ type: 'frame', filePath: PRELOAD })
      ses.webRequest.onBeforeRequest({ urls: ['<all_urls>'] }, (d, cb) => this.onBeforeRequest(d, cb))
      ses.webRequest.onHeadersReceived({ urls: ['<all_urls>'] }, (d, cb) => {
        if (!this.engine || !this.activeFor(this.pageUrl(d.webContentsId, d.url))) return cb({})
        this.engine.onHeadersReceived(d, cb)
      })
    }
  }

  async start(): Promise<void> {
    await this.load()
    // Confere a idade das listas a cada hora; atualiza uma vez por dia.
    this.timer = setInterval(() => void this.maybeUpdate(), 60 * 60 * 1000)
    this.timer.unref()
    void this.maybeUpdate()
  }

  stats(): AdblockStats {
    return { ready: !!this.engine, lastUpdate: this.settings.get().adblock.lastUpdate, lists: this.listCount(), error: this.error }
  }

  private listCount(): number {
    return this.engine ? adsAndTrackingLists.length : 0
  }

  /** O site onde a requisição acontece (a página principal da aba). */
  private pageUrl(wcId: number | undefined, fallback: string): string {
    const wc = wcId ? webContents.fromId(wcId) : undefined
    return wc?.getURL() || fallback
  }

  activeFor(url: string): boolean {
    const s = this.settings.get().adblock
    if (!s.enabled) return false
    const host = hostOf(url)
    return !host || !s.disabledSites.some((p) => hostMatches(host, p))
  }

  private onBeforeRequest(
    details: Electron.OnBeforeRequestListenerDetails,
    callback: (r: Electron.CallbackResponse) => void
  ): void {
    const engine = this.engine
    if (!engine || details.resourceType === 'mainFrame') return callback({})
    if (!this.activeFor(this.pageUrl(details.webContentsId, details.referrer))) return callback({})
    const request = fromElectronDetails(details)
    if (engine.config.guessRequestTypeFromUrl && request.type === 'other') request.guessTypeOfRequest()
    const { redirect, match } = engine.match(request)
    if (redirect) callback({ redirectURL: redirect.dataUrl })
    else if (match) callback({ cancel: true })
    else return callback({})
    this.emit('blocked', details.webContentsId ?? 0, details.url)
  }

  private async load(): Promise<void> {
    // Testes automáticos: lista fixa local, sem internet.
    const testList = !app.isPackaged ? process.env.ORBITA_ADBLOCK_LIST : undefined
    if (testList) {
      this.engine = ElectronBlocker.parse(await fs.readFile(testList, 'utf8'), { loadCosmeticFilters: true })
      return
    }
    try {
      this.engine = ElectronBlocker.deserialize(new Uint8Array(await fs.readFile(this.file)))
    } catch {
      await this.update()
    }
  }

  private async maybeUpdate(): Promise<void> {
    if (process.env.ORBITA_ADBLOCK_LIST && !app.isPackaged) return
    if (Date.now() - this.settings.get().adblock.lastUpdate >= DAY || !this.engine) await this.update()
  }

  /** Baixa as listas de novo (EasyList, EasyPrivacy, uBlock) e troca o motor sem desligar o bloqueio. */
  update(): Promise<void> {
    if (this.updating) return this.updating
    this.updating = (async () => {
      try {
        const engine = await ElectronBlocker.fromPrebuiltAdsAndTracking((url: string) => net.fetch(url) as never)
        await fs.mkdir(this.dir, { recursive: true })
        await fs.writeFile(this.file, engine.serialize())
        this.engine = engine
        this.error = ''
        this.settings.set('adblock.lastUpdate', Date.now())
      } catch (e) {
        this.error = e instanceof Error ? e.message : String(e)
      } finally {
        this.updating = null
      }
    })()
    return this.updating
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer)
  }
}
