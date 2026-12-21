import { app, Menu, WebContentsView, type BrowserWindow, type Input, type WebContents } from 'electron'
import { EventEmitter } from 'node:events'
import { PANELS, panelById, panelWidth } from '../shared/panels'
import type { PanelInfo } from '../shared/types'
import { classifyUrl } from '../shared/url'
import type { Database } from './db/Database'
import type { SettingsStore } from './settings'
import { MAIN_PARTITION } from './tabs/TabManager'

interface Hooks {
  layout: () => void
  onInput: (wc: WebContents, e: Electron.Event, input: Input) => void
  openTab: (url: string) => void
  guard: (e: Electron.Event, url: string, wc: WebContents) => void
}

/**
 * Painéis laterais: cada site do catálogo vira uma view à esquerda da página, com a mesma sessão das
 * abas (login compartilhado). Fechar o painel só esconde: o site continua vivo para receber mensagens,
 * até ser descarregado pelo menu. Mesmas proteções das abas (sandbox, sem Node, navegação vigiada).
 */
export class Panels extends EventEmitter {
  private views = new Map<string, WebContentsView>()
  private favicons: Record<string, string>
  openId: string | null = null

  constructor(
    private win: BrowserWindow,
    private settings: SettingsStore,
    private db: Database,
    private hooks: Hooks
  ) {
    super()
    this.favicons = db.get<Record<string, string>>('panelFavicons') ?? {}
    settings.on('change', () => {
      const s = settings.get().panels
      if (!s.enabled) for (const id of [...this.views.keys()]) this.unload(id)
      else for (const id of [...this.views.keys()]) if (!s.shown.includes(id)) this.unload(id)
      this.hooks.layout()
      this.emit('changed')
    })
  }

  /** Largura ocupada agora (0 se nenhum painel está aberto). */
  width(windowWidth: number): number {
    return this.openId ? panelWidth(this.settings.get().panels.width, windowWidth) : 0
  }

  shown(): string[] {
    const s = this.settings.get().panels
    return s.enabled ? s.shown.filter((id) => panelById(id)) : []
  }

  info(): PanelInfo[] {
    return this.shown().map((id) => {
      const p = panelById(id)!
      return { id, title: p.title, favicon: this.favicons[id], open: this.openId === id, loaded: this.views.has(id) }
    })
  }

  toggle(id: string): void {
    if (!this.shown().includes(id)) return
    if (this.openId === id) return this.close()
    const prev = this.openId ? this.views.get(this.openId) : undefined
    prev?.setVisible(false)
    const view = this.views.get(id) ?? this.create(id)
    this.openId = id
    view.setVisible(true)
    this.hooks.layout()
    view.webContents.focus()
    this.emit('changed')
  }

  close(): void {
    if (!this.openId) return
    this.views.get(this.openId)?.setVisible(false)
    this.openId = null
    this.hooks.layout()
    this.emit('changed')
  }

  layout(x: number, y: number, width: number, height: number): void {
    if (!this.openId) return
    // 1 px a menos: a cor da janela aparece como uma linha separando o painel da página.
    this.views.get(this.openId)?.setBounds({ x, y, width: Math.max(0, width - 1), height })
  }

  private create(id: string): WebContentsView {
    const def = panelById(id)!
    const view = new WebContentsView({
      webPreferences: { partition: MAIN_PARTITION, sandbox: true, contextIsolation: true, nodeIntegration: false, webSecurity: true }
    })
    view.setBackgroundColor('#05070d')
    const wc = view.webContents
    wc.on('before-input-event', (e, input) => this.hooks.onInput(wc, e, input))
    wc.on('will-navigate', (e, url) => this.hooks.guard(e, url, wc))
    wc.on('will-redirect', (e, url) => {
      if (classifyUrl(url) === 'blocked') e.preventDefault()
    })
    // Links que abrem janela vão para uma aba nova (o painel fica no site dele).
    wc.setWindowOpenHandler((d) => {
      if (classifyUrl(d.url) === 'allowed' && !d.url.startsWith('orbita:')) this.hooks.openTab(d.url)
      return { action: 'deny' }
    })
    wc.on('page-favicon-updated', (_e, icons) => {
      const icon = icons.find((u) => /^https:\/\//.test(u))
      if (!icon || this.favicons[id] === icon) return
      this.favicons[id] = icon
      this.db.set('panelFavicons', this.favicons)
      this.emit('changed')
    })
    wc.on('render-process-gone', () => this.unload(id))
    this.win.contentView.addChildView(view, 0)
    this.views.set(id, view)
    // Nos testes automáticos o painel abre uma página do servidor local em vez do site de verdade.
    const testBase = !app.isPackaged && process.env.ORBITA_TEST_SCRIPT ? process.env.ORBITA_PANEL_URL : undefined
    void wc.loadURL(testBase ? `${testBase}${encodeURIComponent(def.title)}` : def.url)
    return view
  }

  /** Fecha o site do painel de vez (libera a memória). */
  unload(id: string): void {
    const view = this.views.get(id)
    if (!view) return
    this.views.delete(id)
    if (this.openId === id) this.openId = null
    this.win.contentView.removeChildView(view)
    if (!view.webContents.isDestroyed()) view.webContents.close()
    this.hooks.layout()
    this.emit('changed')
  }

  menu(id: string): void {
    const def = panelById(id)
    if (!def) return
    const view = this.views.get(id)
    const s = this.settings.get().panels
    Menu.buildFromTemplate([
      { label: this.openId === id ? `Esconder ${def.title}` : `Abrir ${def.title}`, click: () => this.toggle(id) },
      { label: 'Recarregar', enabled: !!view, click: () => view?.webContents.reload() },
      { label: 'Abrir numa aba', click: () => this.hooks.openTab(view?.webContents.getURL() || def.url) },
      { label: 'Descarregar (libera memória)', enabled: !!view, click: () => this.unload(id) },
      { type: 'separator' },
      {
        label: 'Largura do painel',
        submenu: [360, 420, 520, 640].map((w) => ({
          label: `${w} px`,
          type: 'radio' as const,
          checked: s.width === w,
          click: () => this.settings.set('panels.width', w)
        }))
      },
      { label: 'Tirar da barra', click: () => this.settings.set('panels.shown', s.shown.filter((x) => x !== id)) }
    ]).popup({ window: this.win })
  }

  /** Itens do submenu "Painéis laterais" do menu Orbita. */
  menuItems(): Electron.MenuItemConstructorOptions[] {
    const s = this.settings.get().panels
    return [
      { label: 'Mostrar painéis na barra', type: 'checkbox', checked: s.enabled, click: () => this.settings.set('panels.enabled', !s.enabled) },
      { type: 'separator' },
      ...PANELS.map((p) => ({
        label: p.title,
        type: 'checkbox' as const,
        checked: s.shown.includes(p.id),
        enabled: s.enabled,
        click: () => this.settings.set('panels.shown', s.shown.includes(p.id) ? s.shown.filter((x) => x !== p.id) : [...s.shown, p.id])
      }))
    ]
  }

  /** Processos dos painéis (para a medição e para o limite de RAM não contar como aba). */
  pids(): Map<number, string> {
    const out = new Map<number, string>()
    for (const [id, v] of this.views) {
      try {
        out.set(v.webContents.getOSProcessId(), 'Painel ' + (panelById(id)?.title ?? id))
      } catch {
        /* sem processo */
      }
    }
    return out
  }
}
