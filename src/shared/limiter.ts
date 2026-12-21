// Limite de RAM (como o GX Control): escolhe quais abas descansar quando o navegador passa do teto.
import type { Settings } from './settings'
import { exemption, type RestTab } from './rest'

export interface LimiterTab extends RestTab {
  id: number
  lastActiveAt: number
}

/**
 * Ids das abas a descartar agora, das usadas há mais tempo para as mais recentes.
 * Nunca a ativa, nunca as já descartadas nem as exceções do modo descanso (áudio, câmera, fixadas...).
 * Descarta no máximo `max` por vez: a memória medida demora a cair, então o resto fica para a próxima rodada.
 */
export function pickToDiscard(tabs: LimiterTab[], usedMB: number, limit: Settings['limiter'], rest: Settings['rest'], max = 2): number[] {
  if (!limit.enabled || usedMB <= limit.ramGb * 1024) return []
  return tabs
    .filter((t) => !t.active && t.life !== 'discarded' && !exemption(t, rest))
    .sort((a, b) => a.lastActiveAt - b.lastActiveAt)
    .slice(0, max)
    .map((t) => t.id)
}

/** Opções do limite oferecidas no menu e nas configurações (GB). */
export const LIMIT_OPTIONS = [2, 3, 4, 6, 8, 12, 16]
