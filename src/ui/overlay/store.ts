import { create } from 'zustand'
import type { BrowserState, FindResult, PermissionPrompt, SwitcherState } from '../../shared/types'

export interface OverlayStore {
  state: BrowserState | null
  modes: string[]
  payload: Record<string, unknown>
  switcher: SwitcherState
  backdrop: string
  find: FindResult
  prompt: PermissionPrompt | null
  /** Camada de tela cheia que está se apagando (troca de aba com transição). */
  fading: { mode: string; ms: number } | null
}

export const useStore = create<OverlayStore>(() => ({
  state: null,
  modes: [],
  payload: {},
  switcher: { order: [], index: 0 },
  backdrop: '',
  find: { active: 0, total: 0 },
  prompt: null,
  fading: null
}))
