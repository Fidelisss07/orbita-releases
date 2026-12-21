import {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  Menu,
  screen,
  session,
  shell,
  type Input,
  type IpcMainInvokeEvent,
  type Session,
  type WebContents
} from 'electron'
import { EventEmitter } from 'node:events'
import { join } from 'node:path'
import { PAGE_CHANNELS, UI_CHANNELS, validate } from '../shared/ipc'
import { matchShortcut, type Action } from '../shared/shortcuts'
import { SwitcherMachine, type SwitcherEffect } from '../shared/switcherMachine'
import type { BrowserState, Security, Suggestion } from '../shared/types'
import { classifyUrl, hostMatches, hostOf, parseInput, searchUrl, SEARCH_ENGINES } from '../shared/url'
import { attachContextMenu } from './contextMenu'
import type { Database } from './db/Database'
import { handleProtocol, internalPage, PAGE_URL, type INTERNAL_PAGES, setThumbProvider } from './protocol'
import type { SettingsStore } from './settings'
import { INCOGNITO_PARTITION, MAIN_PARTITION, NEWTAB_URL, TabManager, type Tab } from './tabs/TabManager'
import { CHROME_HEIGHT, Overlay, TOP_HEIGHTS } from './ui/Overlay'
import { Panels } from './panels'
import { LIMIT_OPTIONS } from '../shared/limiter'

const EDGE_PX = 6
const TOP_DWELL_MS = 200
const TOP_HIDE_MS = 800
const DOCK_DWELL_MS = 150
const POLL_MS = 50
const SWITCH_FADE_MS = 200
const CLOSE_FADE_MS = 140

type Handler = (payload: never, e: IpcMainInvokeEvent) => unknown

/** Canais de página que só certas páginas internas podem usar. */
const PAGE_ACCESS: Partial<Record<string, string[]>> = {
  'settings:set': ['settings'],
  'data:clear': ['settings', 'history'],
  'cert:proceed': ['certerror'],
  'permissions:delete': ['settings'],
  'profiles:create': ['settings'],
  'profiles:switch': ['settings'],
  'app:setDefault': ['settings'],
  'metrics:save': ['uso'],
  'metrics:clear': ['uso'],
  'limiter:measure': ['uso', 'settings']
}

/**
 * Janela principal do navegador: liga abas, interface, atalhos e IPC.
 */
export class Browser extends EventEmitter {
  readonly win: BrowserWindow
  readonly tabs: TabManager
  readonly overlay: Overlay
  readonly panels: Panels
  readonly switcher = new SwitcherMachine()
  private switcherTimer: NodeJS.Timeout | null = null
  private uiHandlers = new Map<string, Handler>()
  private pageHandlers = new Map<string, Handler>()
  private pollTimer: NodeJS.Timeout | null = null
  private topDwell: NodeJS.Timeout | null = null
  private topHide: NodeJS.Timeout | null = null
  private dockDwell: NodeJS.Timeout | null = null
  private mouseButtonsDown = false
  private topbarFocused = false
  private stateTimer: NodeJS.Timeout | null = null
  private saveTimer: NodeJS.Timeout | null = null
  /** Hosts cujo erro de certificado o usuário aceitou nesta sessão. */
  private certAllowed = new Map<string, string>()
  private certSeen = new Map<string, string>()
  private findText = ''
  /** Contadores do dia: bloqueios e memória devolvida ao sistema ao descartar abas (KB). */
  readonly stats = {
    day: new Date().toDateString(),
    blocked: 0,
    freedKb: 0,
    rollover: (): void => {
      const today = new Date().toDateString()
      if (this.stats.day !== today) {
        this.stats.day = today
        this.stats.blocked = 0
        this.stats.freedKb = 0
      }
    },
    blockedToday: (): number => (this.stats.day === new Date().toDateString() ? this.stats.blocked : 0),
    freedTodayKb: (): number => (this.stats.day === new Date().toDateString() ? this.stats.freedKb : 0)
  }
  private htmlFullscreen = false

  constructor(
    readonly db: Database,
    readonly settings: SettingsStore
  ) {
    super()
    this.win = new BrowserWindow({
      width: 1280,
      height: 800,
      minWidth: 480,
      minHeight: 360,
      frame: false,
      backgroundColor: '#05070d',
      show: false,
      title: 'Orbita',
      // No app instalado o Windows usa o ícone do .exe; aqui é só para rodar em desenvolvimento.
      icon: app.isPackaged ? undefined : join(app.getAppPath(), 'build', 'icon.png'),
      webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false }
    })
    const bounds = db.get<Electron.Rectangle & { maximized?: boolean }>('windowBounds')
    if (bounds && screen.getAllDisplays().some((d) => rectsIntersect(d.workArea, bounds))) {
      this.win.setBounds(bounds)
      if (bounds.maximized) this.win.maximize()
    }

    for (const ses of [session.defaultSession, this.mainSession, this.incognitoSession]) handleProtocol(ses)
    this.setupCertificates()

    this.tabs = new TabManager(this.win, {
      attach: (view) => {
        this.win.contentView.addChildView(view, 0)
        this.layout()
      },
      wire: (tab, wc) => this.wireTab(tab, wc),
      onInput: (wc, e, input) => this.onInput(wc, e, input),
      securityOf: (url) => this.securityOf(url),
      autoplayBlocked: () => this.settings.get().blockAutoplay
    })
    setThumbProvider((id) => this.tabs.get(id)?.thumb ?? null)
    this.panels = new Panels(this.win, this.settings, this.db, {
      layout: () => this.layout(),
      onInput: (wc, e, input) => this.onInput(wc, e, input),
      openTab: (url) => this.tabs.create({ url }),
      guard: (e, url, wc) => this.guardNavigation(e, url, wc)
    })
    this.panels.on('changed', () => this.scheduleState())
    this.overlay = new Overlay(this.win, (wc, e, input) => this.onInput(wc, e, input))

    this.tabs.on('changed', () => this.scheduleState())
    this.tabs.on('activated', () => setImmediate(() => this.layoutEdgeLine()))
    this.tabs.on('navigated', (tab: Tab) => this.onNavigated(tab))
    this.tabs.on('title', (tab: Tab) => {
      if (!tab.incognito && /^https?:/.test(tab.url)) this.db.updateTitle(tab.url, tab.title)
    })
    this.tabs.on('closed', (tab: Tab) => {
      this.applySwitcher(this.switcher.removeTab(tab.id))
      if (tab.incognito && !this.tabs.hasIncognito()) void this.clearIncognito()
    })
    this.settings.on('change', () => {
      this.scheduleState()
      this.layout()
    })

    this.win.on('resize', () => this.layout())
    this.win.on('maximize', () => this.scheduleState())
    this.win.on('unmaximize', () => this.scheduleState())
    this.win.on('enter-full-screen', () => this.onFullscreen())
    this.win.on('leave-full-screen', () => this.onFullscreen())
    this.win.on('focus', () => {
      this.mouseButtonsDown = false
    })
    this.win.on('blur', () => {
      // Sem foco o Ctrl pode ser solto sem avisarmos: cancela o seletor.
      this.applySwitcher(this.switcher.cancel())
    })
    this.win.on('show', () => this.startPolling())
    this.win.on('restore', () => this.startPolling())
    this.win.on('focus', () => this.startPolling())
    this.win.on('hide', () => this.stopPolling())
    this.win.on('minimize', () => this.stopPolling())
    this.win.on('close', () => this.saveNow())

    this.registerIpc()
    this.layout()
  }

  get mainSession(): Session {
    return session.fromPartition(MAIN_PARTITION)
  }

  get incognitoSession(): Session {
    return session.fromPartition(INCOGNITO_PARTITION)
  }

  // ------------------------------------------------------------------ início

  start(): void {
    const s = this.settings.get()
    const saved = this.db.get<ReturnType<TabManager['serialize']>>('session')
    const restored = s.restoreSession && saved ? this.tabs.restoreSession(saved) : false
    if (!restored) this.tabs.create({ url: NEWTAB_URL })
    this.win.show()
    this.startPolling()
    if (!s.onboardingDone) setTimeout(() => !this.settings.get().onboardingDone && this.overlay.show('onboarding'), 800)
    const args = process.argv.slice(app.isPackaged ? 1 : 2).filter((a) => /^https?:\/\//i.test(a))
    for (const url of args) this.openUrl(url)
  }

  /** Abre uma URL vinda de fora (link clicado em outro app). */
  openUrl(url: string): void {
    if (classifyUrl(url) !== 'allowed' || url.startsWith('orbita:')) return
    this.tabs.create({ url })
    if (this.win.isMinimized()) this.win.restore()
    this.win.show()
    this.win.focus()
  }

  // ------------------------------------------------------------------ layout

  /**
   * Barra fixa: fica sempre visível e a página começa abaixo dela, como num navegador comum.
   * Some em tela cheia (F11 ou vídeo) e quando a opção "esconder a barra" está ligada.
   */
  fixedBar(): boolean {
    if (!this.settings) return false
    return !this.settings.get().topbar.autoHide && !this.win.isFullScreen() && !this.htmlFullscreen
  }

  layout(): void {
    const [w, h] = this.win.getContentSize()
    const fixed = this.fixedBar()
    if (this.overlay) {
      if (fixed && !this.overlay.has('topbar')) this.overlay.show('topbar')
      else if (!fixed && this.overlay.has('topbar') && this.barWasFixed) this.overlay.hide('topbar')
    }
    this.barWasFixed = fixed
    const top = fixed ? Math.min(CHROME_HEIGHT, h) : 0
    // Painel lateral aberto: ocupa a esquerda e empurra a página (some em tela cheia).
    const full = this.win.isFullScreen() || this.htmlFullscreen
    const left = this.panels && !full ? this.panels.width(w) : 0
    this.panels?.layout(0, top, left, Math.max(0, h - top))
    const tab = this.tabs?.active
    if (tab?.view) {
      tab.view.setBounds({ x: left, y: top, width: Math.max(0, w - left), height: Math.max(0, h - top) })
      this.tabs.applyZoom(tab)
    }
    this.layoutEdgeLine()
    this.overlay?.layout()
  }
  private barWasFixed = false

  private layoutEdgeLine(): void {
    if (!this.settings) return
    const [w, h] = this.win.getContentSize()
    void w
    void h
    const show = this.settings.get().dock.enabled && !this.htmlFullscreen && !this.win.isFullScreen() && this.dockAllowed()
    this.overlay?.setIdleLine(show)
  }

  private onFullscreen(): void {
    if (!this.win.isFullScreen()) this.htmlFullscreen = false
    this.layout()
    this.layoutEdgeLine()
    this.scheduleState()
  }

  // ------------------------------------------------------------------ estado para a interface

  state(): BrowserState {
    const s = this.settings.get()
    const active = this.tabs.active
    const host = active ? hostOf(active.url) : ''
    return {
      tabs: this.tabs.tabs.map((t) => t.info()),
      activeId: this.tabs.activeId,
      mru: this.tabs.mru,
      fullscreen: this.win.isFullScreen(),
      maximized: this.win.isMaximized(),
      incognitoActive: !!active?.incognito,
      accent: active?.incognito ? '#ff42c8' : s.theme.accent,
      adblockOn: s.adblock.enabled,
      adblockSiteOff: !!host && s.adblock.disabledSites.some((p) => hostMatches(host, p)),
      bookmarked: !!active && !!this.db.findBookmark(active.url),
      fixedBar: this.fixedBar(),
      panels: this.panels.info(),
      ramMB: this.ramMB,
      ramLimitMB: s.limiter.enabled ? s.limiter.ramGb * 1024 : 0
    }
  }

  /** RAM total medida pelo limite (features.ts); a barra mostra o número. */
  ramMB = 0
  refreshState(): void {
    this.scheduleState()
  }

  private scheduleState(): void {
    if (this.stateTimer) return
    this.stateTimer = setTimeout(() => {
      this.stateTimer = null
      this.overlay.send('state', this.state())
      this.scheduleSave()
    }, 16)
  }

  private scheduleSave(): void {
    if (this.saveTimer) return
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null
      this.saveNow()
    }, 1500)
  }

  saveNow(): void {
    try {
      this.db.set('session', this.tabs.serialize())
      if (!this.win.isDestroyed() && !this.win.isMinimized() && !this.win.isFullScreen()) {
        const b = this.win.isMaximized() ? this.win.getNormalBounds() : this.win.getBounds()
        this.db.set('windowBounds', { ...b, maximized: this.win.isMaximized() })
      }
    } catch (err) {
      console.error('falha ao salvar sessão', err)
    }
  }

  // ------------------------------------------------------------------ abas: eventos de cada página

  private wireTab(tab: Tab, wc: WebContents): void {
    // Botões do mouse apertados no site (arrastando, rolando a barra): a dock não abre.
    wc.on('input-event', (_e, input) => {
      // (os eventos de movimento não trazem o estado dos botões, então só descida/subida contam)
      if (input.type === 'mouseDown') this.mouseButtonsDown = true
      else if (input.type === 'mouseUp') this.mouseButtonsDown = false
    })
    wc.setWindowOpenHandler((details) => {
      const cls = classifyUrl(details.url)
      if (details.url === 'about:blank' || details.url === '') {
        // Alguns logins abrem about:blank e depois navegam: deixa abrir como popup.
      } else if (cls === 'external') {
        void this.confirmExternal(details.url)
        return { action: 'deny' }
      } else if (cls !== 'allowed' || details.url.startsWith('orbita:')) {
        return { action: 'deny' }
      }
      if (this.settings.get().blockPopups && Date.now() - tab.lastUserInput > 1500 && details.disposition !== 'background-tab') {
        this.toast('Popup bloqueado: ' + (hostOf(details.url) || details.url))
        return { action: 'deny' }
      }
      const isPopup = details.disposition === 'new-window' && /(width|height|popup)/i.test(details.features)
      if (isPopup) {
        // Popup de login (OAuth): janela de verdade, mantendo a referência ao site de origem.
        return {
          action: 'allow',
          overrideBrowserWindowOptions: {
            width: 520,
            height: 680,
            autoHideMenuBar: true,
            backgroundColor: '#ffffff',
            parent: this.win,
            webPreferences: { ...this.tabs.webPreferences(tab.incognito), preload: undefined }
          }
        }
      }
      // Link com target=_blank ou window.open sem tamanho: vira aba, mantendo o opener.
      const idx = this.tabs.tabs.indexOf(tab) + 1
      return {
        action: 'allow',
        outlivesOpener: true,
        createWindow: (options) => {
          const t = this.tabs.create({
            url: details.url,
            incognito: tab.incognito,
            index: idx,
            active: details.disposition !== 'background-tab',
            webContents: (options as { webContents?: WebContents }).webContents,
            webPreferences: options.webPreferences
          })
          return t.wc as WebContents
        }
      }
    })
    wc.on('did-create-window', (child) => {
      const cwc = child.webContents
      cwc.on('will-navigate', (e, url) => this.guardNavigation(e, url, cwc))
      cwc.setWindowOpenHandler((d) => {
        if (classifyUrl(d.url) === 'allowed' && !d.url.startsWith('orbita:')) this.tabs.create({ url: d.url, incognito: tab.incognito })
        return { action: 'deny' }
      })
      cwc.on('before-input-event', (e, input) => {
        if (input.type === 'keyDown' && input.key === 'Escape') child.close()
        if (input.type === 'keyDown' && input.key === 'F12') cwc.toggleDevTools()
        void e
      })
    })
    wc.on('will-navigate', (e, url) => this.guardNavigation(e, url, wc))
    wc.on('will-redirect', (e, url) => {
      if (classifyUrl(url) === 'blocked') e.preventDefault()
    })
    wc.on('did-fail-load', (_e, code, desc, url, isMainFrame) => {
      if (!isMainFrame || code === -3 || url.startsWith('orbita:')) return
      if (code <= -200 && code > -300) {
        const q = new URLSearchParams({ url, code: String(code), desc })
        void wc.loadURL('orbita://certerror/?' + q.toString())
        return
      }
      const q = new URLSearchParams({ url, code: String(code), desc })
      void wc.loadURL('orbita://error/?' + q.toString())
    })
    wc.on('render-process-gone', (_e, details) => {
      if (details.reason === 'clean-exit') return
      const q = new URLSearchParams({ url: tab.url, code: 'crash', desc: details.reason })
      setTimeout(() => {
        if (!wc.isDestroyed()) void wc.loadURL('orbita://error/?' + q.toString())
      }, 100)
    })
    wc.on('enter-html-full-screen', () => {
      this.htmlFullscreen = true
      if (!this.win.isFullScreen()) this.win.setFullScreen(true)
    })
    wc.on('leave-html-full-screen', () => {
      if (this.htmlFullscreen) this.win.setFullScreen(false)
      this.htmlFullscreen = false
    })
    wc.on('found-in-page', (_e, r) => {
      if (tab.id === this.tabs.activeId) this.overlay.send('find:result', { active: r.activeMatchOrdinal, total: r.matches })
    })
    wc.on('did-finish-load', () => {
      if (tab.url.startsWith('orbita://') && tab.incognito) wc.send('orbita:event', 'incognito', true)
    })
    attachContextMenu(wc, {
      openInNewTab: (url, incognito) => this.tabs.create({ url, incognito: incognito ?? tab.incognito, active: false, index: this.tabs.tabs.indexOf(tab) + 1 }),
      search: (text) => this.tabs.create({ url: searchUrl(text, this.settings.get().searchEngine), incognito: tab.incognito, index: this.tabs.tabs.indexOf(tab) + 1 }),
      saveAs: (url) => wc.downloadURL(url),
      inspect: (w, x, y) => w.inspectElement(x, y)
    })
    this.emit('tab-wired', tab, wc)
  }

  guardNavigation(e: Electron.Event, url: string, wc: WebContents): void {
    const cls = classifyUrl(url)
    const from = wc.getURL()
    if (cls === 'external') {
      e.preventDefault()
      void this.confirmExternal(url)
    } else if (cls === 'blocked') {
      e.preventDefault()
    } else if (url.startsWith('orbita:') && !from.startsWith('orbita:')) {
      // Site comum não pode abrir páginas internas.
      e.preventDefault()
    }
  }

  private async confirmExternal(url: string): Promise<void> {
    const scheme = url.split(':')[0]
    const { response } = await dialog.showMessageBox(this.win, {
      type: 'question',
      buttons: ['Abrir', 'Cancelar'],
      defaultId: 1,
      cancelId: 1,
      title: 'Abrir aplicativo externo',
      message: `Este link quer abrir um aplicativo externo (${scheme}:).`,
      detail: url.length > 200 ? url.slice(0, 200) + '…' : url
    })
    if (response === 0) await shell.openExternal(url)
  }

  private onNavigated(tab: Tab): void {
    if (tab.id === this.tabs.activeId) this.layoutEdgeLine()
    if (!tab.incognito && /^https?:/.test(tab.url)) this.db.addVisit(tab.url, tab.title)
    if (tab.id === this.tabs.activeId && this.overlay.has('find')) {
      this.overlay.hide('find')
    }
    this.emit('navigated', tab)
  }

  securityOf(url: string): Security {
    if (url.startsWith('orbita:')) return 'internal'
    if (url.startsWith('https:')) return this.certAllowed.has(hostOf(url)) ? 'cert-error' : 'https'
    if (url.startsWith('http:')) return 'http'
    return 'none'
  }

  private setupCertificates(): void {
    app.on('certificate-error', (event, _wc, url, _error, cert, callback) => {
      const host = hostOf(url)
      this.certSeen.set(host, cert.fingerprint)
      if (this.certAllowed.get(host) === cert.fingerprint) {
        event.preventDefault()
        callback(true)
      } else {
        callback(false)
      }
    })
  }

  // ------------------------------------------------------------------ teclado

  onInput(wc: WebContents, e: Electron.Event, input: Input): void {
    if (input.type === 'mouseDown') this.mouseButtonsDown = true
    if (input.type === 'mouseUp') this.mouseButtonsDown = false
    const action = matchShortcut(input)
    if (!action) return
    if (action.type === 'switcherRelease') {
      // Nunca bloqueia a soltura do Ctrl para o site.
      this.applySwitcher(this.switcher.release())
      return
    }
    if (action.type === 'escape') {
      if (this.closeTopOverlay()) e.preventDefault()
      return
    }
    // Na view de interface o Tab do seletor não é bloqueado aqui (a página bloqueia no DOM),
    // senão o Chromium descartaria a soltura do Ctrl que vem depois.
    if (!(action.type === 'switcher' && wc === this.overlay.wc)) e.preventDefault()
    this.run(action, wc)
  }

  run(action: Action, _source?: WebContents): void {
    const tab = this.tabs.active
    switch (action.type) {
      case 'newTab':
        this.tabs.create({ url: NEWTAB_URL, incognito: !!tab?.incognito && false })
        break
      case 'closeTab':
        if (tab) this.tabs.close(tab.id)
        break
      case 'reopenTab':
        this.tabs.reopenClosed()
        break
      case 'omnibox':
        this.openOmnibox()
        break
      case 'find':
        this.overlay.show('find', { text: this.findText })
        break
      case 'dock':
        if (this.overlay.has('dock')) this.overlay.hide('dock')
        else void this.openDock()
        break
      case 'history':
        this.openInternal('history')
        break
      case 'downloads':
        this.openInternal('downloads')
        break
      case 'settings':
        this.openInternal('settings')
        break
      case 'bookmark':
        this.toggleBookmark()
        break
      case 'incognito':
        this.tabs.create({ url: 'orbita://incognito/', incognito: true })
        break
      case 'goToTab': {
        const list = this.tabs.tabs
        const t = action.index === -1 ? list[list.length - 1] : list[action.index]
        if (t) this.tabs.activate(t.id)
        break
      }
      case 'nextTab': {
        const list = this.tabs.tabs
        const i = list.findIndex((t) => t.id === this.tabs.activeId)
        const t = list[(i + action.delta + list.length) % list.length]
        if (t) this.tabs.activate(t.id)
        break
      }
      case 'zoom':
        if (tab) this.tabs.zoom(tab.id, action.delta === 0 ? 'reset' : action.delta)
        if (tab) this.toast(`Zoom: ${Math.round(Math.pow(1.2, tab.zoom) * 100)}%`)
        break
      case 'fullscreen':
        this.win.setFullScreen(!this.win.isFullScreen())
        break
      case 'devtools':
        tab?.wc?.toggleDevTools()
        break
      case 'reload':
        if (tab?.life === 'discarded') this.tabs.activate(tab.id)
        else if (action.hard) tab?.wc?.reloadIgnoringCache()
        else tab?.wc?.reload()
        break
      case 'back':
        tab?.wc?.navigationHistory.goBack()
        break
      case 'forward':
        tab?.wc?.navigationHistory.goForward()
        break
      case 'print':
        tab?.wc?.print()
        break
      case 'switcher':
        if (this.overlay.has('dock')) this.overlay.hide('dock')
        void this.captureActiveThumb()
        this.applySwitcher(this.switcher.tab(this.tabs.mru, action.shift))
        break
    }
  }

  private closeTopOverlay(): boolean {
    if (this.switcher.state !== 'idle') {
      this.applySwitcher(this.switcher.cancel())
      return true
    }
    for (const m of ['onboarding', 'omnibox', 'dock', 'find', 'prompt', 'topbar'] as const) {
      if (m === 'topbar' && this.fixedBar()) continue
      if (this.overlay.has(m)) {
        this.hideOverlay(m)
        return true
      }
    }
    return false
  }

  hideOverlay(mode: Parameters<Overlay['hide']>[0]): void {
    if (mode === 'find') this.tabs.active?.wc?.stopFindInPage('keepSelection')
    if (mode === 'onboarding') this.settings.set('onboardingDone', true)
    // Roda e barra de endereço somem esmaecendo (o foco já volta para a página na hora).
    if ((mode === 'dock' || mode === 'omnibox') && this.overlay.has(mode)) {
      this.tabs.active?.wc?.focus()
      this.overlay.fadeOut(mode, CLOSE_FADE_MS)
      return
    }
    const wasFull = this.overlay.isFull()
    this.overlay.hide(mode)
    if (wasFull && !this.overlay.isFull() || mode === 'find') this.tabs.active?.wc?.focus()
  }

  // ------------------------------------------------------------------ Ctrl+Tab

  private applySwitcher(fx: SwitcherEffect): void {
    if (fx.type === 'schedule-show') {
      this.overlay.catchKeys(true)
      if (this.switcherTimer) clearTimeout(this.switcherTimer)
      this.switcherTimer = setTimeout(() => this.applySwitcher(this.switcher.timeout()), fx.delay)
      return
    }
    if (fx.type === 'show') {
      void this.backdrop().then((img) => {
        if (this.switcher.state === 'shown') this.overlay.send('dock:backdrop', img)
      })
      this.overlay.show('switcher', { order: fx.order, index: fx.index })
      this.overlay.send('switcher:state', { order: fx.order, index: fx.index })
      return
    }
    if (fx.type === 'update') {
      this.overlay.send('switcher:state', { order: fx.order, index: fx.index })
      return
    }
    if (fx.type === 'commit' || fx.type === 'cancel') {
      if (this.switcherTimer) clearTimeout(this.switcherTimer)
      this.switcherTimer = null
      this.overlay.catchKeys(false)
      if (fx.type === 'commit' && fx.id !== undefined) this.tabs.activate(fx.id)
      if (fx.wasShown) this.overlay.fadeOut('switcher', SWITCH_FADE_MS, () => this.tabs.active?.wc?.focus())
      else this.tabs.active?.wc?.focus()
    }
  }

  private async captureActiveThumb(): Promise<void> {
    const t = this.tabs.active
    if (t) await this.tabs.captureThumb(t)
  }

  /** Imagem da aba atual, pequena, para o fundo desfocado. */
  async backdrop(): Promise<string> {
    const wc = this.tabs.active?.wc
    if (!wc) return ''
    try {
      const img = await wc.capturePage()
      if (img.isEmpty()) return ''
      return 'data:image/jpeg;base64,' + img.resize({ width: 480 }).toJPEG(60).toString('base64')
    } catch {
      return ''
    }
  }

  // ------------------------------------------------------------------ barra do topo e dock (posição do mouse)

  private startPolling(): void {
    if (this.pollTimer || this.win.isMinimized() || !this.win.isVisible()) return
    this.pollTimer = setInterval(() => this.poll(), POLL_MS)
  }

  private stopPolling(): void {
    if (this.pollTimer) clearInterval(this.pollTimer)
    this.pollTimer = null
  }

  private poll(): void {
    if (this.win.isDestroyed() || this.win.isMinimized() || !this.win.isVisible()) return this.stopPolling()
    const p = screen.getCursorScreenPoint()
    const b = this.win.getContentBounds()
    const inside = p.x >= b.x && p.x < b.x + b.width && p.y >= b.y && p.y < b.y + b.height
    const y = p.y - b.y
    const s = this.settings.get()
    const full = this.overlay.isFull()

    // Barra do topo
    const atTop = inside && y < EDGE_PX
    const overBar = inside && y < TOP_HEIGHTS.topbar
    const fixed = this.fixedBar()
    if (!fixed && s.topbar.hoverEnabled && !full && !this.htmlFullscreen) {
      if (atTop && !this.overlay.has('topbar') && !this.topDwell && !this.mouseButtonsDown) {
        this.topDwell = setTimeout(() => {
          this.topDwell = null
          const q = screen.getCursorScreenPoint()
          const bb = this.win.getContentBounds()
          if (q.y - bb.y < EDGE_PX + 4 && q.x >= bb.x && q.x < bb.x + bb.width) this.showTopbar()
        }, TOP_DWELL_MS)
      } else if (!atTop && this.topDwell) {
        clearTimeout(this.topDwell)
        this.topDwell = null
      }
    }
    if (!fixed && this.overlay.has('topbar')) {
      if (overBar || this.topbarFocused) {
        if (this.topHide) clearTimeout(this.topHide)
        this.topHide = null
      } else if (!this.topHide) {
        this.topHide = setTimeout(() => {
          this.topHide = null
          if (!this.topbarFocused) this.overlay.fadeOut('topbar', CLOSE_FADE_MS)
        }, TOP_HIDE_MS)
      }
    }

    // Dock do rodapé
    const atBottom = inside && y >= b.height - EDGE_PX
    if (atBottom && !full && !this.dockDwell && this.dockAllowed()) {
      this.dockDwell = setTimeout(() => {
        this.dockDwell = null
        const q = screen.getCursorScreenPoint()
        const bb = this.win.getContentBounds()
        if (q.y - bb.y >= bb.height - EDGE_PX - 2 && q.y - bb.y <= bb.height && !this.mouseButtonsDown && !this.overlay.isFull()) void this.openDock()
      }, DOCK_DWELL_MS)
    } else if (!atBottom && this.dockDwell) {
      clearTimeout(this.dockDwell)
      this.dockDwell = null
    }
  }

  private dockAllowed(): boolean {
    const s = this.settings.get()
    if (!s.dock.enabled || this.mouseButtonsDown || this.htmlFullscreen) return false
    const host = hostOf(this.tabs.active?.url ?? '')
    return !(host && s.dock.disabledSites.some((p) => hostMatches(host, p)))
  }

  showTopbar(): void {
    this.overlay.show('topbar')
  }

  async openDock(): Promise<void> {
    void this.captureActiveThumb()
    const img = await this.backdrop()
    this.overlay.show('dock')
    this.overlay.send('dock:backdrop', img)
  }

  openOmnibox(text?: string): void {
    // Com a barra fixa o endereço abre dentro da barra e não precisa da foto da aba.
    if (!this.fixedBar()) void this.backdrop().then((img) => this.overlay.send('dock:backdrop', img))
    const tab = this.tabs.active
    let url = tab && !tab.url.startsWith('orbita://newtab') && !tab.url.startsWith('orbita://incognito') ? tab.url : ''
    // Na página de erro, o campo começa com o endereço que falhou, para corrigir e tentar de novo.
    if (/^orbita:\/\/(error|certerror)\//.test(url)) {
      const falhou = new URL(url).searchParams.get('url') ?? ''
      url = /^https?:\/\//i.test(falhou) ? falhou : ''
    }
    this.overlay.show('omnibox', { text: text ?? url })
  }

  openInternal(page: (typeof INTERNAL_PAGES)[number]): void {
    const url = PAGE_URL[page] ?? `orbita://${page}/`
    const existing = this.tabs.tabs.find((t) => !t.incognito && t.url.startsWith('orbita://') && internalPage(hostOf(t.url)) === page)
    if (existing) this.tabs.activate(existing.id)
    else this.tabs.create({ url })
  }

  toast(text: string): void {
    this.overlay.show('toast', { text, at: Date.now() })
    setTimeout(() => this.overlay.hide('toast'), 2600)
  }

  toggleBookmark(): void {
    const tab = this.tabs.active
    if (!tab || !/^https?:/.test(tab.url)) return
    const existing = this.db.findBookmark(tab.url)
    if (existing) {
      this.db.deleteBookmark(existing.id)
      this.toast('Removido dos favoritos')
    } else {
      this.db.addBookmark(tab.title || tab.url, tab.url, null)
      this.toast('Adicionado aos favoritos')
    }
    this.scheduleState()
  }

  /** Clique direito numa aba da fileira (menu nativo, como nos outros navegadores). */
  tabMenu(id: number): void {
    const tab = this.tabs.get(id)
    if (!tab) return
    const i = this.tabs.tabs.indexOf(tab)
    const others = this.tabs.tabs.filter((t) => t !== tab && !t.pinned)
    const right = this.tabs.tabs.slice(i + 1).filter((t) => !t.pinned)
    Menu.buildFromTemplate([
      { label: 'Nova aba à direita', click: () => this.tabs.create({ url: tab.incognito ? 'orbita://incognito/' : NEWTAB_URL, incognito: tab.incognito, index: i + 1 }) },
      { type: 'separator' },
      { label: 'Recarregar', click: () => tab.wc?.reload() },
      { label: 'Duplicar', click: () => this.tabs.create({ url: tab.url, incognito: tab.incognito, index: i + 1 }) },
      { label: tab.pinned ? 'Desafixar' : 'Fixar', click: () => this.tabs.pin(id, !tab.pinned) },
      { label: tab.muted ? 'Ativar som do site' : 'Silenciar site', click: () => this.tabs.mute(id, !tab.muted) },
      { type: 'separator' },
      { label: 'Fechar', accelerator: 'Ctrl+W', click: () => this.tabs.close(id) },
      { label: 'Fechar outras abas', enabled: others.length > 0, click: () => others.forEach((t) => this.tabs.close(t.id)) },
      { label: 'Fechar abas à direita', enabled: right.length > 0, click: () => right.forEach((t) => this.tabs.close(t.id)) },
      { type: 'separator' },
      { label: 'Reabrir aba fechada', accelerator: 'Ctrl+Shift+T', click: () => this.tabs.reopenClosed() }
    ]).popup({ window: this.win })
  }

  /** Menu Orbita (clique na logo do canto): atalhos, painéis, limite de RAM e "sobre". */
  appMenu(): void {
    const s = this.settings.get()
    const lim = s.limiter
    Menu.buildFromTemplate([
      { label: 'Nova aba', accelerator: 'Ctrl+T', click: () => this.run({ type: 'newTab' }) },
      { label: 'Nova aba anônima', accelerator: 'Ctrl+Shift+N', click: () => this.run({ type: 'incognito' }) },
      { label: 'Reabrir aba fechada', accelerator: 'Ctrl+Shift+T', click: () => this.run({ type: 'reopenTab' }) },
      { type: 'separator' },
      { label: 'Histórico', accelerator: 'Ctrl+H', click: () => this.openInternal('history') },
      { label: 'Downloads', accelerator: 'Ctrl+J', click: () => this.openInternal('downloads') },
      { label: 'Favoritos', click: () => this.openInternal('bookmarks') },
      { label: 'Memória e CPU', click: () => this.openInternal('uso') },
      { type: 'separator' },
      { label: 'Painéis laterais', submenu: this.panels.menuItems() },
      {
        label: lim.enabled ? `Limite de RAM: ${lim.ramGb} GB` : 'Limite de RAM: desligado',
        submenu: [
          { label: 'Desligado', type: 'radio', checked: !lim.enabled, click: () => this.settings.set('limiter.enabled', false) },
          { type: 'separator' },
          ...LIMIT_OPTIONS.map((gb) => ({
            label: `${gb} GB`,
            type: 'radio' as const,
            checked: lim.enabled && lim.ramGb === gb,
            click: () => {
              this.settings.set('limiter.ramGb', gb)
              this.settings.set('limiter.enabled', true)
            }
          }))
        ]
      },
      { type: 'separator' },
      { label: 'Localizar na página', accelerator: 'Ctrl+F', click: () => this.run({ type: 'find' }) },
      { label: 'Imprimir', accelerator: 'Ctrl+P', click: () => this.run({ type: 'print' }) },
      { label: 'Tela cheia', accelerator: 'F11', click: () => this.run({ type: 'fullscreen' }) },
      { type: 'separator' },
      { label: 'Configurações', click: () => this.openInternal('settings') },
      { label: 'Procurar atualização', click: () => void Promise.resolve(this.callPage('app:checkUpdate')).then((r) => typeof r === 'string' && this.toast(r)) },
      { label: 'Sobre o Orbita', click: () => void this.about() },
      { type: 'separator' },
      { label: 'Sair', click: () => app.quit() }
    ]).popup({ window: this.win, x: 6, y: 38 })
  }

  private async about(): Promise<void> {
    await dialog.showMessageBox(this.win, {
      type: 'none',
      title: 'Sobre o Orbita',
      message: `Orbita ${app.getVersion()}`,
      detail: `Navegador pessoal leve.\nElectron ${process.versions.electron} · Chromium ${process.versions.chrome}\n\nAtualiza sozinho pelos Releases de Fidelisss07/orbita-releases.`,
      buttons: ['OK']
    })
  }

  async clearIncognito(): Promise<void> {
    const ses = this.incognitoSession
    await ses.clearStorageData()
    await ses.clearCache()
    await ses.clearAuthCache()
    this.emit('incognito-cleared')
  }

  // ------------------------------------------------------------------ barra de endereço

  go(input: string, newTab = false): void {
    const s = this.settings.get()
    const r = parseInput(input, s.searchEngine)
    if (r.kind === 'empty') return
    if (r.kind === 'blocked') return this.toast('Endereço bloqueado: ' + r.reason)
    if (r.kind === 'external') {
      void this.confirmExternal(r.url)
      return
    }
    const tab = this.tabs.active
    if (r.url.startsWith('orbita://') && !internalPage(hostOf(r.url))) return this.toast('Página interna desconhecida')
    if (newTab || !tab) this.tabs.create({ url: r.url, incognito: !!tab?.incognito })
    else this.tabs.navigate(tab.id, r.url)
    this.tabs.active?.wc?.focus()
  }

  suggest(text: string): Suggestion[] {
    const q = text.trim()
    if (!q) return []
    const s = this.settings.get()
    const out: Suggestion[] = []
    const parsed = parseInput(q, s.searchEngine)
    if (parsed.kind === 'url') out.push({ type: 'url', title: parsed.url, url: parsed.url })
    const engine = SEARCH_ENGINES.find((e) => e.id === s.searchEngine)?.name ?? ''
    out.push({ type: 'search', title: q, url: searchUrl(q, s.searchEngine), engine })
    const lower = q.toLowerCase()
    for (const t of this.tabs.tabs) {
      if (t.id === this.tabs.activeId) continue
      if (t.title.toLowerCase().includes(lower) || t.url.toLowerCase().includes(lower)) out.push({ type: 'tab', title: t.title || t.url, url: t.url, tabId: t.id, favicon: t.favicon })
      if (out.filter((o) => o.type === 'tab').length >= 2) break
    }
    for (const b of this.db.searchBookmarks(q, 3)) if (b.url) out.push({ type: 'bookmark', title: b.title, url: b.url })
    const seen = new Set(out.map((o) => o.url))
    for (const h of this.db.suggestHistory(q, 6)) {
      if (seen.has(h.url)) continue
      seen.add(h.url)
      out.push({ type: 'history', title: h.title || h.url, url: h.url, at: h.last })
    }
    return out.slice(0, 12)
  }

  // ------------------------------------------------------------------ IPC

  onUi<C extends keyof typeof UI_CHANNELS>(channel: C, fn: (payload: never, e: IpcMainInvokeEvent) => unknown): void {
    this.uiHandlers.set(channel, fn as Handler)
  }

  onPage<C extends keyof typeof PAGE_CHANNELS>(channel: C, fn: (payload: never, e: IpcMainInvokeEvent) => unknown): void {
    this.pageHandlers.set(channel, fn as Handler)
  }

  /** Página interna que fez o pedido, se o remetente for uma aba com orbita:// no quadro principal. */
  /** Chama um tratador de interface direto do processo principal (usado pelos roteiros de teste). */
  callUi(channel: string, payload?: unknown): unknown {
    return this.uiHandlers.get(channel)?.(payload as never, {} as IpcMainInvokeEvent)
  }

  callPage(channel: string, payload?: unknown): unknown {
    return this.pageHandlers.get(channel)?.(payload as never, {} as IpcMainInvokeEvent)
  }

  private internalPageOf(e: IpcMainInvokeEvent): string | null {
    const frame = e.senderFrame
    if (!frame || frame !== e.sender.mainFrame) return null
    if (!this.tabs.byWebContents(e.sender)) return null
    try {
      const u = new URL(frame.url)
      if (u.protocol !== 'orbita:') return null
      return internalPage(u.hostname)
    } catch {
      return null
    }
  }

  private registerIpc(): void {
    ipcMain.handle('orbita:ui', async (e, channel: unknown, payload: unknown) => {
      if (e.sender !== this.overlay.wc || e.senderFrame !== e.sender.mainFrame) throw new Error('remetente não autorizado')
      if (!validate(UI_CHANNELS, channel, payload)) throw new Error('mensagem inválida')
      const fn = this.uiHandlers.get(channel as string)
      return fn ? fn(payload as never, e) : undefined
    })
    ipcMain.handle('orbita:page', async (e, channel: unknown, payload: unknown) => {
      const page = this.internalPageOf(e)
      if (!page) throw new Error('remetente não autorizado')
      if (!validate(PAGE_CHANNELS, channel, payload)) throw new Error('mensagem inválida')
      const allowed = PAGE_ACCESS[channel as string]
      if (allowed && !allowed.includes(page)) throw new Error('página sem acesso a este canal')
      const fn = this.pageHandlers.get(channel as string)
      return fn ? fn(payload as never, e) : undefined
    })

    type P<T> = T
    this.onUi('state:get', () => {
      setTimeout(() => this.overlay.ready(), 0)
      return this.state()
    })
    this.onUi('tabs:activate', (p: P<{ id: number }>) => {
      this.tabs.activate(p.id)
      if (this.overlay.has('dock')) this.overlay.fadeOut('dock', SWITCH_FADE_MS, () => this.tabs.active?.wc?.focus())
    })
    this.onUi('tabs:close', (p: P<{ id: number }>) => this.tabs.close(p.id))
    this.onUi('tabs:new', (p: P<{ url?: string; incognito?: boolean }>) => {
      if (this.overlay.has('dock')) this.hideOverlay('dock')
      if (p.url) this.go(p.url, true)
      else this.tabs.create({ url: p.incognito ? 'orbita://incognito/' : NEWTAB_URL, incognito: p.incognito })
    })
    this.onUi('tabs:pin', (p: P<{ id: number; pinned: boolean }>) => this.tabs.pin(p.id, p.pinned))
    this.onUi('tabs:mute', (p: P<{ id: number; muted: boolean }>) => this.tabs.mute(p.id, p.muted))
    this.onUi('tabs:reopen', () => this.tabs.reopenClosed())
    this.onUi('tabs:move', (p: P<{ id: number; index: number }>) => this.tabs.move(p.id, p.index))
    this.onUi('tabs:menu', (p: P<{ id: number }>) => this.tabMenu(p.id))
    this.onUi('nav:go', (p: P<{ input: string; newTab?: boolean }>) => {
      this.hideOverlay('omnibox')
      this.go(p.input, p.newTab)
    })
    this.onUi('nav:back', () => this.tabs.active?.wc?.navigationHistory.goBack())
    this.onUi('nav:forward', () => this.tabs.active?.wc?.navigationHistory.goForward())
    this.onUi('nav:reload', () => this.run({ type: 'reload', hard: false }))
    this.onUi('nav:stop', () => this.tabs.active?.wc?.stop())
    this.onUi('win:minimize', () => this.win.minimize())
    this.onUi('win:maximize', () => (this.win.isMaximized() ? this.win.unmaximize() : this.win.maximize()))
    this.onUi('win:close', () => this.win.close())
    this.onUi('ui:close', (p: P<{ name: Parameters<Overlay['hide']>[0] | 'switcher' }>) => {
      if (p.name === 'switcher') this.applySwitcher(this.switcher.cancel())
      else this.hideOverlay(p.name)
    })
    this.onUi('ui:open', (p: P<{ name: 'omnibox' | 'dock' }>) => (p.name === 'omnibox' ? this.openOmnibox() : void this.openDock()))
    this.onUi('ui:hover', () => undefined)
    this.onUi('ui:page', (p: P<{ name: 'history' | 'bookmarks' | 'downloads' | 'settings' | 'uso' }>) => this.openInternal(p.name))
    this.onUi('app:menu', () => this.appMenu())
    this.onUi('panel:toggle', (p: P<{ id: string }>) => this.panels.toggle(p.id))
    this.onUi('panel:menu', (p: P<{ id: string }>) => this.panels.menu(p.id))
    this.onUi('ui:topbarFocus', (p: P<{ focused: boolean }>) => {
      this.topbarFocused = p.focused
    })
    this.onUi('omnibox:suggest', (p: P<{ text: string }>) => this.suggest(p.text))
    this.onUi('find:query', (p: P<{ text: string; forward: boolean; findNext: boolean }>) => {
      this.findText = p.text
      const wc = this.tabs.active?.wc
      if (!wc) return
      if (!p.text) {
        wc.stopFindInPage('clearSelection')
        this.overlay.send('find:result', { active: 0, total: 0 })
        return
      }
      wc.findInPage(p.text, { forward: p.forward, findNext: p.findNext })
    })
    this.onUi('find:stop', () => this.hideOverlay('find'))
    this.onUi('switcher:pick', (p: P<{ id: number }>) => this.applySwitcher(this.switcher.pick(p.id)))
    this.onUi('bookmark:toggle', () => this.toggleBookmark())
    this.onUi('onboarding:done', () => this.hideOverlay('onboarding'))

    this.onPage('nav:go', (p: P<{ input: string; newTab?: boolean }>, e) => {
      const tab = this.tabs.byWebContents(e.sender)
      if (tab && tab.id !== this.tabs.activeId) this.tabs.activate(tab.id)
      this.go(p.input, p.newTab)
    })
    this.onPage('cert:proceed', (p: P<{ url: string }>, e) => {
      const host = hostOf(p.url)
      const fp = this.certSeen.get(host)
      if (!fp || classifyUrl(p.url) !== 'allowed' || !p.url.startsWith('https:')) return false
      this.certAllowed.set(host, fp)
      void e.sender.loadURL(p.url)
      return true
    })
  }
}

function rectsIntersect(a: Electron.Rectangle, b: Electron.Rectangle): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
}
