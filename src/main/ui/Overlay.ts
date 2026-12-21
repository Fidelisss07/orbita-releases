import { WebContentsView, type BrowserWindow, type Input, type WebContents } from 'electron'
import { UI_PRELOAD } from '../paths'

export type TopMode = 'topbar' | 'find' | 'prompt' | 'toast'
export type FullMode = 'omnibox' | 'dock' | 'switcher' | 'onboarding'
export type Mode = TopMode | FullMode

/** Altura de cada peça empilhada no topo (precisa bater com o CSS da interface). */
export const TOP_HEIGHTS: Record<TopMode, number> = { topbar: 86, find: 60, prompt: 120, toast: 60 }
/** Altura da barra fixa (fileira de abas 40 + barra de endereço 46): a página começa abaixo dela. */
export const CHROME_HEIGHT = TOP_HEIGHTS.topbar
const TOP_ORDER: TopMode[] = ['topbar', 'find', 'prompt', 'toast']
const FULL: FullMode[] = ['omnibox', 'dock', 'switcher', 'onboarding']

/**
 * Uma única view de interface, transparente, que mostra a barra do topo, a
 * barra de endereço, a roda de abas, o seletor e os avisos. Ela muda de tamanho
 * conforme o que está visível e some quando nada está aberto. Ver DECISIONS.md.
 */
export class Overlay {
  readonly view: WebContentsView

  pid(): number {
    try {
      return this.view.webContents.getOSProcessId()
    } catch {
      return 0
    }
  }
  readonly modes = new Set<Mode>()
  private loaded = false
  private queue: [string, unknown][] = []

  constructor(
    private win: BrowserWindow,
    onInput: (wc: WebContents, e: Electron.Event, input: Input) => void
  ) {
    this.view = new WebContentsView({
      webPreferences: {
        preload: UI_PRELOAD,
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
        webSecurity: true,
        spellcheck: false,
        backgroundThrottling: false
      }
    })
    this.view.setBackgroundColor('#00000000')
    this.view.setVisible(false)
    const wc = this.view.webContents
    wc.on('before-input-event', (e, input) => onInput(wc, e, input))
    wc.on('did-start-loading', () => {
      this.loaded = false
    })
    wc.on('render-process-gone', () => {
      // Se a interface travar, recarrega sozinha.
      this.loaded = false
      setTimeout(() => !wc.isDestroyed() && wc.reload(), 500)
    })
    // A interface nunca navega para fora do próprio app.
    wc.on('will-navigate', (e) => e.preventDefault())
    wc.setWindowOpenHandler(() => ({ action: 'deny' }))
    win.contentView.addChildView(this.view)
    void wc.loadURL('orbita://overlay/')
  }

  /** A página da interface montou e já escuta eventos: entrega o que ficou na fila. */
  ready(): void {
    this.loaded = true
    const q = this.queue
    this.queue = []
    for (const [c, d] of q) this.wc.send('orbita:event', c, d)
    this.send('ui:show', { modes: [...this.modes], mode: null })
  }

  get wc(): WebContents {
    return this.view.webContents
  }

  has(mode: Mode): boolean {
    return this.modes.has(mode)
  }

  isFull(): boolean {
    return FULL.some((m) => this.modes.has(m))
  }

  show(mode: Mode, payload?: unknown): void {
    this.cancelFade(mode)
    if (FULL.includes(mode as FullMode)) for (const m of FULL) if (m !== mode) this.modes.delete(m)
    this.modes.add(mode)
    this.send('ui:show', { modes: [...this.modes], mode, payload })
    this.layout()
    if (mode === 'omnibox' || mode === 'find' || mode === 'onboarding' || mode === 'dock') this.wc.focus()
  }

  private fades = new Map<Mode, ReturnType<typeof setTimeout>>()

  private cancelFade(mode: Mode): void {
    const t = this.fades.get(mode)
    if (t) clearTimeout(t)
    this.fades.delete(mode)
  }

  /**
   * Some com um esmaecer curto: a aba nova já está por baixo, então ela aparece através
   * da camada que se apaga (troca de aba com transição, em vez de corte seco).
   */
  fadeOut(mode: Mode, ms: number, done?: () => void): void {
    if (!this.modes.has(mode) || this.fades.has(mode)) return
    this.send('ui:fade', { mode, ms })
    this.fades.set(
      mode,
      setTimeout(() => {
        this.fades.delete(mode)
        this.hide(mode)
        done?.()
      }, ms)
    )
  }

  hide(mode: Mode): boolean {
    this.cancelFade(mode)
    if (!this.modes.delete(mode)) return false
    this.send('ui:show', { modes: [...this.modes], mode: null })
    this.layout()
    return true
  }

  send(channel: string, data: unknown): void {
    if (this.wc.isDestroyed()) return
    if (!this.loaded) this.queue.push([channel, data])
    else this.wc.send('orbita:event', channel, data)
  }

  /**
   * Põe o foco do teclado na view de interface sem mostrar nada (1 px no canto).
   * Usado no Ctrl+Tab: o Chromium descarta a soltura do Ctrl na view onde o Tab foi
   * bloqueado, então a soltura precisa chegar numa view "limpa". Ver DECISIONS.md.
   */
  catchKeys(on: boolean): void {
    this.catching = on
    this.layout()
    if (on) this.wc.focus()
  }

  private catching = false
  private idleLine = false

  /**
   * Linha luminosa no centro do rodapé (Tela 1). Uma View nativa não desenha por cima das
   * páginas, então a própria view de interface (já carregada) vira uma faixa de 120×3 px
   * quando nada mais está aberto.
   */
  setIdleLine(on: boolean): void {
    if (this.idleLine === on) return
    this.idleLine = on
    this.layout()
  }

  /** Mantém a view por cima das abas e com o tamanho certo. */
  layout(): void {
    const [w, h] = this.win.getContentSize()
    if (this.modes.size === 0) {
      if (this.catching) {
        this.view.setBounds({ x: 0, y: 0, width: 1, height: 1 })
        this.raise()
        this.view.setVisible(true)
      } else if (this.idleLine) {
        this.view.setBounds({ x: Math.round(w / 2 - 60), y: h - 3, width: 120, height: 3 })
        this.raise()
        this.view.setVisible(true)
      } else this.view.setVisible(false)
      return
    }
    if (this.isFull()) {
      this.view.setBounds({ x: 0, y: 0, width: w, height: h })
    } else {
      const height = TOP_ORDER.filter((m) => this.modes.has(m)).reduce((s, m) => s + TOP_HEIGHTS[m], 0)
      this.view.setBounds({ x: 0, y: 0, width: w, height: Math.min(h, height) })
    }
    this.raise()
    this.view.setVisible(true)
  }

  raise(): void {
    // addChildView de uma view que já está na janela a move para o topo.
    this.win.contentView.addChildView(this.view)
  }
}
