import type { Settings } from './settings'
import { hostMatches } from './url'

/** O que o modo descanso precisa saber de uma aba. Lógica pura, testada em tests/rest.test.ts. */
export interface RestTab {
  active: boolean
  life: 'live' | 'frozen' | 'discarded'
  pinned: boolean
  audible: boolean
  usesMedia: boolean
  downloading: boolean
  loading: boolean
  host: string
  /** Desde quando a aba está em segundo plano (0 se é a ativa). */
  backgroundSince: number
}

export interface RestContext {
  now: number
  /** Janela minimizada, oculta, tela bloqueada (ou sem foco, se a opção estiver ligada). */
  away: boolean
  /** Desde quando a janela está fora de uso. */
  awaySince: number
  settings: Settings['rest']
}

export type RestAction = 'freeze' | 'discard' | 'wake' | null

/** Por que a aba nunca dorme, ou null se pode dormir. */
export function exemption(tab: RestTab, s: Settings['rest']): string | null {
  if (tab.audible) return 'tocando áudio'
  if (tab.usesMedia) return 'usando câmera ou microfone'
  if (tab.downloading) return 'baixando arquivo'
  if (tab.loading) return 'carregando'
  if (tab.pinned && s.pinnedExempt) return 'fixada'
  if (tab.host && s.neverSleep.some((p) => hostMatches(tab.host, p))) return 'na lista "nunca dormir"'
  return null
}

/**
 * Decide o próximo passo para uma aba.
 * - Janela fora de uso: congela tudo depois de hiddenFreezeSec; descarta as que estão em segundo plano
 *   depois de hiddenDiscardMin. A aba ativa só congela, para voltar na hora.
 * - Janela em uso: a ativa acorda; as de segundo plano congelam depois de bgFreezeMin e são
 *   descartadas depois de bgDiscardMin.
 * - Abas congeladas em segundo plano continuam assim até serem escolhidas.
 * - Exceções nunca congelam nem são descartadas (e acordam se estiverem congeladas).
 */
export function decide(tab: RestTab, ctx: RestContext): RestAction {
  const s = ctx.settings
  if (tab.life === 'discarded') return null
  const frozen = tab.life === 'frozen'
  if (!s.enabled || exemption(tab, s)) return frozen ? 'wake' : null

  if (ctx.away) {
    const elapsed = ctx.now - ctx.awaySince
    if (!tab.active && elapsed >= s.hiddenDiscardMin * 60_000) {
      const bgElapsed = ctx.now - (tab.backgroundSince || ctx.awaySince)
      if (bgElapsed >= s.hiddenDiscardMin * 60_000) return 'discard'
    }
    if (!frozen && elapsed >= s.hiddenFreezeSec * 1000) return 'freeze'
    return null
  }

  if (tab.active) return frozen ? 'wake' : null
  const bg = ctx.now - tab.backgroundSince
  if (bg >= s.bgDiscardMin * 60_000) return 'discard'
  if (!frozen && bg >= s.bgFreezeMin * 60_000) return 'freeze'
  return null
}
