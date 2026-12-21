import os from 'node:os'
import { EventEmitter } from 'node:events'
import { powerMonitor, type BrowserWindow } from 'electron'
import { decide, type RestTab } from '../../shared/rest'
import { hostOf } from '../../shared/url'
import type { SettingsStore } from '../settings'
import type { Tab, TabManager } from '../tabs/TabManager'

const TICK_MS = 10_000

/**
 * Modo descanso: congela abas pelo protocolo de depuração (Page.setWebLifecycleState) e descarta as que
 * ficaram muito tempo sem uso. As regras ficam em src/shared/rest.ts.
 */
export class RestMode extends EventEmitter {
  private away = false
  private awaySince = 0
  private locked = false
  private timer: NodeJS.Timeout | null = null
  private lowered = new Set<number>()

  constructor(
    private win: BrowserWindow,
    private tabs: TabManager,
    private settings: SettingsStore
  ) {
    super()
    const update = () => this.updateAway()
    for (const ev of ['minimize', 'restore', 'hide', 'show', 'focus', 'blur'] as const) win.on(ev as 'show', update)
    powerMonitor.on('lock-screen', () => {
      this.locked = true
      update()
    })
    powerMonitor.on('unlock-screen', () => {
      this.locked = false
      update()
    })
    powerMonitor.on('suspend', () => {
      this.locked = true
      update()
    })
    powerMonitor.on('resume', () => {
      this.locked = false
      update()
    })
    // Aba escolhida acorda na hora.
    tabs.on('activated', (tab: Tab) => {
      if (tab.life === 'frozen') void this.wake(tab)
    })
    tabs.on('closed', (tab: Tab) => this.lowered.delete(tab.id))
    settings.on('change', () => this.tick())
    this.start()
    this.updateAway()
  }

  start(): void {
    if (this.timer) return
    this.timer = setInterval(() => this.tick(), TICK_MS)
    this.timer.unref()
  }

  isAway(): boolean {
    return this.away
  }

  private computeAway(): boolean {
    if (this.locked || this.win.isMinimized() || !this.win.isVisible()) return true
    return this.settings.get().rest.onBlur && !this.win.isFocused()
  }

  private updateAway(): void {
    const away = this.computeAway()
    if (away === this.away) return
    this.away = away
    this.awaySince = Date.now()
    if (!away) {
      // De volta: acorda a aba ativa primeiro.
      const active = this.tabs.active
      if (active?.life === 'frozen') void this.wake(active)
    }
    this.emit('away', away)
    // Ao sair, espera o primeiro prazo; ao voltar, aplica já.
    if (!away) this.tick()
  }

  private restTab(tab: Tab): RestTab {
    const active = tab.id === this.tabs.activeId
    return {
      active,
      life: tab.life,
      pinned: tab.pinned,
      audible: tab.audible,
      usesMedia: tab.usesMedia,
      downloading: tab.downloading > 0,
      loading: tab.loading,
      host: hostOf(tab.url),
      backgroundSince: active ? 0 : tab.hiddenSince || tab.lastActiveAt
    }
  }

  tick(now = Date.now()): void {
    const ctx = { now, away: this.away, awaySince: this.awaySince, settings: this.settings.get().rest }
    for (const tab of [...this.tabs.tabs]) {
      if (tab.closing) continue
      const action = decide(this.restTab(tab), ctx)
      if (action === 'freeze') void this.freeze(tab)
      else if (action === 'wake') void this.wake(tab)
      else if (action === 'discard') this.discard(tab)
    }
  }

  async freeze(tab: Tab): Promise<boolean> {
    const wc = tab.wc
    if (!wc || tab.life !== 'live') return false
    try {
      if (!wc.debugger.isAttached()) wc.debugger.attach('1.3')
      await wc.debugger.sendCommand('Page.setWebLifecycleState', { state: 'frozen' })
    } catch (e) {
      // Ex.: DevTools aberto ou página especial. A aba fica acordada.
      this.emit('error', tab, e)
      return false
    }
    tab.life = 'frozen'
    tab.frozen = true
    this.lowerPriority(tab)
    this.tabs.emit('changed')
    return true
  }

  async wake(tab: Tab): Promise<void> {
    const wc = tab.wc
    if (!wc || tab.life !== 'frozen') return
    tab.life = 'live'
    tab.frozen = false
    this.restorePriority(tab)
    try {
      await wc.debugger.sendCommand('Page.setWebLifecycleState', { state: 'active' })
      wc.debugger.detach()
    } catch {
      /* aba fechada no meio do caminho */
    }
    this.tabs.emit('changed')
  }

  discard(tab: Tab): void {
    this.restorePriority(tab)
    if (tab.wc?.debugger.isAttached()) {
      try {
        tab.wc.debugger.detach()
      } catch {
        /* ignorado */
      }
    }
    this.tabs.discard(tab.id)
  }

  private pid(tab: Tab): number {
    try {
      return tab.wc?.getOSProcessId() ?? 0
    } catch {
      return 0
    }
  }

  /** Baixa a prioridade só se nenhuma aba acordada usa o mesmo processo. */
  private lowerPriority(tab: Tab): void {
    if (!this.settings.get().rest.lowerPriority) return
    const pid = this.pid(tab)
    if (!pid) return
    const shared = this.tabs.tabs.some((t) => t !== tab && t.life === 'live' && this.pid(t) === pid)
    if (shared) return
    try {
      os.setPriority(pid, os.constants.priority.PRIORITY_BELOW_NORMAL)
      this.lowered.add(tab.id)
    } catch {
      /* sem permissão: segue sem mudar a prioridade */
    }
  }

  private restorePriority(tab: Tab): void {
    if (!this.lowered.delete(tab.id)) return
    const pid = this.pid(tab)
    if (!pid) return
    try {
      os.setPriority(pid, os.constants.priority.PRIORITY_NORMAL)
    } catch {
      /* no Linux voltar a prioridade exige permissão; no Windows funciona */
    }
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer)
    this.timer = null
  }
}
