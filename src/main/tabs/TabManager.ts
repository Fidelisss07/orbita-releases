import { EventEmitter } from 'node:events'
import {
  app,
  WebContentsView,
  type BrowserWindow,
  type Input,
  type NavigationEntry,
  type WebContents,
  type WebPreferences
} from 'electron'
import { removeId, touch } from '../../shared/mru'
import type { Security, TabInfo, TabLife } from '../../shared/types'
import { TAB_PRELOAD } from '../paths'

export const MAIN_PARTITION = 'persist:main'
export const INCOGNITO_PARTITION = 'orbita-incognito'
export const NEWTAB_URL = 'orbita://newtab/'

export interface SavedTab {
  url: string
  title: string
  favicon: string
  pinned: boolean
  entries?: NavigationEntry[]
  index?: number
}

export class Tab {
  view: WebContentsView | null = null
  url: string
  title: string
  favicon = ''
  loading = false
  audible = false
  muted = false
  pinned = false
  life: TabLife = 'live'
  security: Security = 'none'
  zoom = 0
  thumb: Buffer | null = null
  thumbVersion = 0
  blocked = 0
  lastActiveAt = Date.now()
  hiddenSince = 0
  frozen = false
  /** Histórico de navegação guardado quando a aba é descartada. */
  saved: { entries: NavigationEntry[]; index: number } | null = null
  /** Aba recebeu câmera/microfone (não pode dormir). */
  usesMedia = false
  downloading = 0
  closing = false
  lastUserInput = 0

  constructor(
    readonly id: number,
    readonly incognito: boolean,
    url: string,
    title = ''
  ) {
    this.url = url
    this.title = title
  }

  get wc(): WebContents | null {
    return this.view && !this.view.webContents.isDestroyed() ? this.view.webContents : null
  }

  info(): TabInfo {
    const wc = this.wc
    return {
      id: this.id,
      url: this.url,
      title: this.title || this.url,
      favicon: this.favicon,
      loading: this.loading,
      audible: this.audible,
      muted: this.muted,
      pinned: this.pinned,
      incognito: this.incognito,
      life: this.life,
      security: this.security,
      canGoBack: wc ? wc.navigationHistory.canGoBack() : (this.saved?.index ?? 0) > 0,
      canGoForward: wc ? wc.navigationHistory.canGoForward() : false,
      zoom: this.zoom,
      thumb: this.thumb ? this.thumbVersion : 0,
      blocked: this.blocked
    }
  }
}

export interface CreateOptions {
  url?: string
  title?: string
  favicon?: string
  active?: boolean
  incognito?: boolean
  pinned?: boolean
  index?: number
  /** Cria a aba já descartada (carrega só quando for escolhida). */
  lazy?: boolean
  entries?: NavigationEntry[]
  entryIndex?: number
  /** WebContents criado pelo Chromium para window.open (mantém o opener). */
  webContents?: WebContents
  webPreferences?: WebPreferences
}

export interface TabHooks {
  attach(view: WebContentsView): void
  wire(tab: Tab, wc: WebContents): void
  onInput(wc: WebContents, event: Electron.Event, input: Input): void
  securityOf(url: string): Security
  autoplayBlocked(): boolean
}

/**
 * Dona das abas: cria, troca, fecha, descarta. Cada aba é um WebContentsView;
 * só a aba ativa fica presa à janela.
 */
export class TabManager extends EventEmitter {
  tabs: Tab[] = []
  activeId = -1
  mru: number[] = []
  private nextId = 1
  private closed: { tab: SavedTab; position: number }[] = []

  constructor(
    private win: BrowserWindow,
    private hooks: TabHooks
  ) {
    super()
  }

  get active(): Tab | undefined {
    return this.get(this.activeId)
  }

  get(id: number): Tab | undefined {
    return this.tabs.find((t) => t.id === id)
  }

  byWebContents(wc: WebContents): Tab | undefined {
    return this.tabs.find((t) => t.wc === wc)
  }

  changed(): void {
    this.emit('changed')
  }

  webPreferences(incognito: boolean): WebPreferences {
    return {
      partition: incognito ? INCOGNITO_PARTITION : MAIN_PARTITION,
      preload: TAB_PRELOAD,
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true,
      allowRunningInsecureContent: false,
      plugins: true, // visualizador de PDF embutido do Chromium
      spellcheck: true,
      autoplayPolicy: this.hooks.autoplayBlocked() ? 'document-user-activation-required' : 'no-user-gesture-required'
    }
  }

  create(opts: CreateOptions = {}): Tab {
    const incognito = !!opts.incognito
    const tab = new Tab(this.nextId++, incognito, opts.url ?? NEWTAB_URL, opts.title ?? '')
    tab.favicon = opts.favicon ?? ''
    tab.pinned = !!opts.pinned
    tab.security = this.hooks.securityOf(tab.url)

    let index = opts.index ?? this.tabs.length
    if (tab.pinned) index = Math.min(index, this.pinnedCount())
    else index = Math.max(index, this.pinnedCount())
    this.tabs.splice(index, 0, tab)

    if (opts.lazy && !opts.webContents) {
      tab.life = 'discarded'
      if (opts.entries?.length) tab.saved = { entries: opts.entries, index: opts.entryIndex ?? opts.entries.length - 1 }
    } else {
      this.createView(tab, opts.webContents, opts.webPreferences)
      if (!opts.webContents) void this.loadInitial(tab, opts.entries, opts.entryIndex)
    }

    if (opts.active !== false) this.activate(tab.id)
    else this.mru = [...this.mru, tab.id]
    this.changed()
    return tab
  }

  private async loadInitial(tab: Tab, entries?: NavigationEntry[], index?: number): Promise<void> {
    const wc = tab.wc
    if (!wc) return
    if (entries && entries.length) {
      try {
        await wc.navigationHistory.restore({ entries, index: index ?? entries.length - 1 })
        return
      } catch {
        /* se falhar, carrega só a URL */
      }
    }
    wc.loadURL(tab.url).catch(() => undefined)
  }

  private createView(tab: Tab, adopt?: WebContents, prefs?: WebPreferences): void {
    const view = adopt
      ? new WebContentsView({ webContents: adopt, webPreferences: prefs })
      : new WebContentsView({ webPreferences: this.webPreferences(tab.incognito) })
    view.setBackgroundColor('#05070d')
    tab.view = view
    tab.life = 'live'
    const wc = view.webContents
    this.applyZoom(tab)
    wc.on('before-input-event', (e, input) => {
      if (input.type === 'keyDown' || input.type === 'mouseDown') tab.lastUserInput = Date.now()
      this.hooks.onInput(wc, e, input)
    })
    wc.on('input-event', (_e, input) => {
      if (input.type === 'mouseDown' || input.type === 'keyDown' || input.type === 'gestureTap') tab.lastUserInput = Date.now()
    })
    wc.on('did-start-loading', () => {
      tab.loading = true
      this.changed()
    })
    wc.on('did-stop-loading', () => {
      tab.loading = false
      this.changed()
    })
    wc.on('page-title-updated', (_e, title) => {
      tab.title = title
      this.emit('title', tab)
      this.changed()
    })
    wc.on('page-favicon-updated', (_e, favicons) => {
      tab.favicon = favicons[0] ?? ''
      this.changed()
    })
    wc.on('did-start-navigation', (details) => {
      if (details.isMainFrame && !details.isSameDocument) {
        tab.blocked = 0
      }
    })
    wc.on('did-navigate', (_e, url) => {
      tab.url = url
      this.applyZoom(tab)
      tab.security = this.hooks.securityOf(url)
      tab.favicon = ''
      this.emit('navigated', tab)
      this.changed()
    })
    wc.on('did-navigate-in-page', (_e, url, isMainFrame) => {
      if (!isMainFrame) return
      tab.url = url
      this.emit('navigated', tab)
      this.changed()
    })
    wc.on('audio-state-changed', (e) => {
      tab.audible = e.audible
      this.changed()
    })
    wc.on('zoom-changed', (_e, dir) => this.zoom(tab.id, dir === 'in' ? 1 : -1))
    wc.on('destroyed', () => {
      // window.close() pelo site, ou crash sem recuperação.
      if (tab.view?.webContents === wc && tab.life === 'live' && !tab.closing) this.close(tab.id)
    })
    this.hooks.wire(tab, wc)
  }

  pinnedCount(): number {
    return this.tabs.filter((t) => t.pinned).length
  }

  activate(id: number): void {
    const tab = this.get(id)
    if (!tab) return
    const prev = this.active
    if (prev && prev.id !== id) {
      prev.hiddenSince = Date.now()
      const oldView = prev.view
      if (oldView) {
        // Captura a miniatura antes de tirar a aba da tela.
        this.captureThumb(prev).finally(() => {
          if (this.activeId !== prev.id) this.win.contentView.removeChildView(oldView)
        })
      }
    }
    this.activeId = id
    tab.lastActiveAt = Date.now()
    tab.hiddenSince = 0
    this.mru = touch(this.mru, id)
    if (tab.life === 'discarded') this.restore(tab)
    this.emit('activated', tab, prev)
    if (tab.view) this.hooks.attach(tab.view)
    tab.wc?.focus()
    this.changed()
  }

  /** Recria a aba descartada e recarrega a página. */
  restore(tab: Tab): void {
    if (tab.life !== 'discarded') return
    const saved = tab.saved
    tab.saved = null
    this.createView(tab)
    void this.loadInitial(tab, saved?.entries, saved?.index)
    this.emit('restored', tab)
  }

  /**
   * Memória do processo da aba (KB), só se nenhuma outra aba viva usa o mesmo processo:
   * é o que o descarte devolve de fato ao sistema.
   */
  private processMemoryKb(tab: Tab): number {
    try {
      const pid = tab.wc?.getOSProcessId()
      if (!pid) return 0
      const shared = this.tabs.some((t) => t !== tab && t.wc && !t.wc.isDestroyed() && t.wc.getOSProcessId() === pid)
      if (shared) return 0
      return app.getAppMetrics().find((m) => m.pid === pid)?.memory.workingSetSize ?? 0
    } catch {
      return 0
    }
  }

  /** Libera a memória da aba, guardando o que precisa para voltar. */
  discard(id: number): boolean {
    const tab = this.get(id)
    if (!tab || tab.life === 'discarded' || id === this.activeId) return false
    const wc = tab.wc
    if (wc) {
      const entries = wc.navigationHistory.getAllEntries()
      tab.saved = { entries, index: wc.navigationHistory.getActiveIndex() }
    }
    const freedKb = this.processMemoryKb(tab)
    const view = tab.view
    tab.view = null
    tab.life = 'discarded'
    tab.frozen = false
    tab.loading = false
    tab.audible = false
    if (view) {
      this.win.contentView.removeChildView(view)
      view.webContents.close()
    }
    if (freedKb > 0) this.emit('freed', freedKb)
    this.changed()
    return true
  }

  close(id: number): void {
    const idx = this.tabs.findIndex((t) => t.id === id)
    if (idx < 0) return
    const tab = this.tabs[idx]
    tab.closing = true
    if (!tab.incognito && !tab.url.startsWith('orbita://newtab')) {
      const wc = tab.wc
      this.closed.push({
        position: idx,
        tab: {
          url: tab.url,
          title: tab.title,
          favicon: tab.favicon,
          pinned: tab.pinned,
          entries: wc ? wc.navigationHistory.getAllEntries() : tab.saved?.entries,
          index: wc ? wc.navigationHistory.getActiveIndex() : tab.saved?.index
        }
      })
      if (this.closed.length > 25) this.closed.shift()
    }
    this.tabs.splice(idx, 1)
    this.mru = removeId(this.mru, id)
    const view = tab.view
    tab.view = null
    if (view) {
      this.win.contentView.removeChildView(view)
      if (!view.webContents.isDestroyed()) view.webContents.close()
    }
    this.emit('closed', tab)
    if (this.activeId === id) {
      this.activeId = -1
      const next = this.mru[0] ?? this.tabs[Math.min(idx, this.tabs.length - 1)]?.id
      if (next !== undefined) this.activate(next)
    }
    if (this.tabs.length === 0) this.create({ url: NEWTAB_URL })
    this.changed()
  }

  reopenClosed(): Tab | undefined {
    const last = this.closed.pop()
    if (!last) return undefined
    const t = last.tab
    return this.create({ url: t.url, title: t.title, favicon: t.favicon, pinned: t.pinned, index: last.position, entries: t.entries, entryIndex: t.index })
  }

  pin(id: number, pinned: boolean): void {
    const tab = this.get(id)
    if (!tab || tab.pinned === pinned) return
    this.tabs = this.tabs.filter((t) => t !== tab)
    tab.pinned = pinned
    const at = this.pinnedCount()
    this.tabs.splice(at, 0, tab)
    this.changed()
  }

  /** Muda a aba de lugar (arrastar na fileira). Fixadas e não fixadas não se misturam. */
  move(id: number, index: number): void {
    const tab = this.get(id)
    if (!tab) return
    const from = this.tabs.indexOf(tab)
    const rest = this.tabs.filter((t) => t !== tab)
    const pinned = rest.filter((t) => t.pinned).length
    const to = tab.pinned ? Math.max(0, Math.min(index, pinned)) : Math.max(pinned, Math.min(index, rest.length))
    if (to === from) return
    rest.splice(to, 0, tab)
    this.tabs = rest
    this.changed()
  }

  mute(id: number, muted: boolean): void {
    const tab = this.get(id)
    if (!tab) return
    tab.muted = muted
    tab.wc?.setAudioMuted(muted)
    this.changed()
  }

  /**
   * Páginas do Orbita foram desenhadas para 1920×1080 sem barra. Na janela real a área da
   * página é menor, então elas recebem um zoom de base (área ÷ desenho) — tudo fica na
   * mesma proporção da barra, sem texto gigante nem cartões estourando. O zoom do usuário
   * (Ctrl+/−) multiplica por cima. Sites comuns não mudam.
   */
  applyZoom(tab: Tab): void {
    const wc = tab.wc
    if (!wc || !tab.view) return
    // Só as páginas feitas a partir das fichas (1920×1080). Erros e o resto usam tamanho normal.
    if (!/^orbita:\/\/(newtab|incognito|history|historico|bookmarks|favoritos|downloads|settings|configuracoes|uso)\b/.test(tab.url)) {
      wc.setZoomLevel(tab.zoom)
      return
    }
    const { width, height } = tab.view.getBounds()
    const base = width > 0 && height > 0 ? Math.max(0.5, Math.min(1, width / 1920, height / 1000)) : 1
    wc.setZoomFactor(base * Math.pow(1.2, tab.zoom))
  }

  zoom(id: number, delta: number | 'reset'): void {
    const tab = this.get(id)
    if (!tab) return
    tab.zoom = delta === 'reset' ? 0 : Math.max(-6, Math.min(6, tab.zoom + delta))
    this.applyZoom(tab)
    this.changed()
  }

  navigate(id: number, url: string): void {
    const tab = this.get(id)
    if (!tab) return
    if (tab.life === 'discarded') {
      tab.saved = null
      tab.url = url
      this.restore(tab)
      return
    }
    tab.url = url
    tab.wc?.loadURL(url).catch(() => undefined)
    this.changed()
  }

  async captureThumb(tab: Tab): Promise<void> {
    const wc = tab.wc
    if (!wc || wc.isLoading() && !tab.title) return
    try {
      const img = await Promise.race([
        wc.capturePage(),
        new Promise<null>((r) => setTimeout(() => r(null), 400))
      ])
      if (!img || img.isEmpty()) return
      const size = img.getSize()
      const resized = size.width > 320 ? img.resize({ width: 320, quality: 'good' }) : img
      tab.thumb = resized.toJPEG(70)
      tab.thumbVersion++
      this.changed()
    } catch {
      /* página pode ter sido fechada */
    }
  }

  serialize(): { tabs: SavedTab[]; active: number } {
    const normal = this.tabs.filter((t) => !t.incognito)
    return {
      tabs: normal.map((t) => {
        const wc = t.wc
        const entries = wc ? wc.navigationHistory.getAllEntries() : t.saved?.entries
        const index = wc ? wc.navigationHistory.getActiveIndex() : t.saved?.index
        // Limita o histórico guardado por aba para o arquivo de sessão não crescer à toa.
        const trimmed = entries && entries.length > 30 ? entries.slice(-30) : entries
        const idx = entries && trimmed && index !== undefined ? Math.max(0, index - (entries.length - trimmed.length)) : undefined
        return { url: t.url, title: t.title, favicon: t.favicon, pinned: t.pinned, entries: trimmed, index: idx }
      }),
      active: Math.max(0, normal.findIndex((t) => t.id === this.activeId))
    }
  }

  restoreSession(saved: { tabs: SavedTab[]; active: number }): boolean {
    const list = saved.tabs.filter((t) => typeof t.url === 'string' && t.url)
    if (!list.length) return false
    list.forEach((t, i) => {
      const isActive = i === Math.min(saved.active, list.length - 1)
      this.create({
        url: t.url,
        title: t.title,
        favicon: t.favicon,
        pinned: t.pinned,
        lazy: !isActive,
        active: false,
        entries: t.entries,
        entryIndex: t.index
      })
    })
    const activeTab = this.tabs[Math.min(saved.active, this.tabs.length - 1)]
    // Ordem de uso: a ativa primeiro, depois a ordem visual.
    this.mru = [activeTab.id, ...this.tabs.filter((t) => t !== activeTab).map((t) => t.id)]
    this.activate(activeTab.id)
    return true
  }

  hasIncognito(): boolean {
    return this.tabs.some((t) => t.incognito)
  }
}
