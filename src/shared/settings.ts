// Configurações do navegador e seus valores padrão.

export interface Settings {
  searchEngine: string
  restoreSession: boolean
  homeIsNewTab: boolean
  dock: { enabled: boolean; disabledSites: string[] }
  /** autoHide: a barra some e aparece ao encostar o mouse no topo (modo antigo); padrão: sempre visível. */
  topbar: { hoverEnabled: boolean; autoHide: boolean }
  rest: {
    enabled: boolean
    hiddenFreezeSec: number
    hiddenDiscardMin: number
    bgFreezeMin: number
    bgDiscardMin: number
    onBlur: boolean
    pinnedExempt: boolean
    lowerPriority: boolean
    neverSleep: string[]
  }
  adblock: { enabled: boolean; disabledSites: string[]; lastUpdate: number }
  blockAutoplay: boolean
  blockPopups: boolean
  theme: { accent: string }
  /** Painéis laterais (mensageiros e música): quais aparecem na barra e a largura do painel. */
  panels: { enabled: boolean; shown: string[]; width: number }
  /** Limite de RAM: acima de ramGb, abas antigas em segundo plano vão descansar (descartadas). */
  limiter: { enabled: boolean; ramGb: number }
  onboardingDone: boolean
  shortcutsOnNewTab: { title: string; url: string }[]
}

export const DEFAULT_SETTINGS: Settings = {
  searchEngine: 'duckduckgo',
  restoreSession: true,
  homeIsNewTab: true,
  dock: { enabled: true, disabledSites: [] },
  topbar: { hoverEnabled: true, autoHide: false },
  rest: {
    enabled: true,
    hiddenFreezeSec: 30,
    hiddenDiscardMin: 5,
    bgFreezeMin: 2,
    bgDiscardMin: 15,
    onBlur: false,
    pinnedExempt: true,
    lowerPriority: true,
    neverSleep: ['web.whatsapp.com']
  },
  adblock: { enabled: true, disabledSites: [], lastUpdate: 0 },
  blockAutoplay: true,
  blockPopups: true,
  theme: { accent: '#00e5ff' },
  panels: { enabled: true, shown: ['whatsapp', 'telegram', 'discord', 'spotify'], width: 420 },
  limiter: { enabled: false, ramGb: 4 },
  onboardingDone: false,
  shortcutsOnNewTab: [
    { title: 'DuckDuckGo', url: 'https://duckduckgo.com' },
    { title: 'YouTube', url: 'https://www.youtube.com' },
    { title: 'GitHub', url: 'https://github.com' },
    { title: 'Wikipédia', url: 'https://pt.wikipedia.org' },
    { title: 'Gmail', url: 'https://mail.google.com' },
    { title: 'WhatsApp', url: 'https://web.whatsapp.com' },
    { title: 'Notícias', url: 'https://news.google.com' },
    { title: 'Mapas', url: 'https://www.openstreetmap.org' }
  ]
}

/** Cores de destaque da ficha 06 (ciano, roxo, magenta, prata). */
export const THEME_COLORS = { ciano: '#00e5ff', roxo: '#7b3cff', magenta: '#ff42c8', prata: '#c9d2dc' } as const
export type ThemeColor = keyof typeof THEME_COLORS
export const ACCENTS: string[] = Object.values(THEME_COLORS)

type Json = string | number | boolean | null | Json[] | { [k: string]: Json }

/** Mescla valores salvos com os padrões, descartando chaves e tipos inválidos. */
export function mergeSettings(saved: unknown, defaults: Settings = DEFAULT_SETTINGS): Settings {
  return mergeValue(defaults as unknown as Json, saved) as unknown as Settings
}

function mergeValue(def: Json, val: unknown): Json {
  if (val === undefined || val === null) return def
  if (Array.isArray(def)) {
    if (!Array.isArray(val)) return def
    if (def.length > 0 && typeof def[0] === 'object') return val as Json
    return val.filter((x) => typeof x === typeof (def[0] ?? x)) as Json
  }
  if (typeof def === 'object' && def !== null) {
    if (typeof val !== 'object' || Array.isArray(val)) return def
    const out: Record<string, Json> = {}
    for (const k of Object.keys(def)) out[k] = mergeValue((def as Record<string, Json>)[k], (val as Record<string, unknown>)[k])
    return out
  }
  return typeof val === typeof def ? (val as Json) : def
}

/** Atualiza um caminho "a.b.c" num objeto de configurações, retornando uma cópia. */
export function setPath(settings: Settings, path: string, value: unknown): Settings {
  const parts = path.split('.')
  const copy = structuredClone(settings) as unknown as Record<string, unknown>
  let cur = copy
  for (let i = 0; i < parts.length - 1; i++) {
    const next = cur[parts[i]]
    if (typeof next !== 'object' || next === null) throw new Error('caminho inválido: ' + path)
    cur = next as Record<string, unknown>
  }
  const last = parts[parts.length - 1]
  if (!(last in cur)) throw new Error('caminho inválido: ' + path)
  cur[last] = value
  return mergeSettings(copy)
}
