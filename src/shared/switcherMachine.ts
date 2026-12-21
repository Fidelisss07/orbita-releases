// Máquina de estados do Ctrl+Tab. Fica no processo principal, nunca na view do seletor.
import { step } from './mru'

export const SHOW_DELAY_MS = 200

export type SwitcherEffect =
  | { type: 'none' }
  | { type: 'schedule-show'; delay: number }
  | { type: 'show'; order: number[]; index: number }
  | { type: 'update'; order: number[]; index: number }
  | { type: 'commit'; id: number; wasShown: boolean }
  | { type: 'cancel'; wasShown: boolean }

export class SwitcherMachine {
  state: 'idle' | 'pending' | 'shown' = 'idle'
  order: number[] = []
  index = 0

  /** Ctrl+Tab (ou Ctrl+Shift+Tab) apertado. `mru` começa pela aba atual. */
  tab(mru: number[], shift: boolean): SwitcherEffect {
    if (this.state === 'idle') {
      if (mru.length < 2) return { type: 'none' }
      this.order = [...mru]
      this.index = step(0, this.order.length, shift ? -1 : 1)
      this.state = 'pending'
      return { type: 'schedule-show', delay: SHOW_DELAY_MS }
    }
    this.index = step(this.index, this.order.length, shift ? -1 : 1)
    if (this.state === 'pending') {
      // Segundo Tab rápido: já mostra o seletor.
      this.state = 'shown'
      return { type: 'show', order: this.order, index: this.index }
    }
    return { type: 'update', order: this.order, index: this.index }
  }

  /** O tempo de espera acabou com o Ctrl ainda apertado. */
  timeout(): SwitcherEffect {
    if (this.state !== 'pending') return { type: 'none' }
    this.state = 'shown'
    return { type: 'show', order: this.order, index: this.index }
  }

  /** Ctrl solto: confirma a escolha. */
  release(): SwitcherEffect {
    if (this.state === 'idle') return { type: 'none' }
    const wasShown = this.state === 'shown'
    const id = this.order[this.index]
    this.reset()
    return { type: 'commit', id, wasShown }
  }

  /** Clique num cartão. */
  pick(id: number): SwitcherEffect {
    if (this.state === 'idle') return { type: 'none' }
    const wasShown = this.state === 'shown'
    this.reset()
    return { type: 'commit', id, wasShown }
  }

  cancel(): SwitcherEffect {
    if (this.state === 'idle') return { type: 'none' }
    const wasShown = this.state === 'shown'
    this.reset()
    return { type: 'cancel', wasShown }
  }

  /** Uma aba foi fechada enquanto o seletor estava aberto. */
  removeTab(id: number): SwitcherEffect {
    if (this.state === 'idle' || !this.order.includes(id)) return { type: 'none' }
    const i = this.order.indexOf(id)
    this.order = this.order.filter((x) => x !== id)
    if (this.order.length === 0) return this.cancel()
    if (i < this.index || this.index >= this.order.length) this.index = Math.max(0, this.index - 1)
    return this.state === 'shown' ? { type: 'update', order: this.order, index: this.index } : { type: 'none' }
  }

  private reset(): void {
    this.state = 'idle'
    this.order = []
    this.index = 0
  }
}
