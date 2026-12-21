// Interpretação do que o usuário digita na barra de endereço e validação de URLs.

export interface SearchEngine {
  id: string
  name: string
  url: string // {q} é trocado pelo termo
}

export const SEARCH_ENGINES: SearchEngine[] = [
  { id: 'duckduckgo', name: 'DuckDuckGo', url: 'https://duckduckgo.com/?q={q}' },
  { id: 'google', name: 'Google', url: 'https://www.google.com/search?q={q}' },
  { id: 'bing', name: 'Bing', url: 'https://www.bing.com/search?q={q}' },
  { id: 'brave', name: 'Brave Search', url: 'https://search.brave.com/search?q={q}' },
  { id: 'startpage', name: 'Startpage', url: 'https://www.startpage.com/do/search?q={q}' }
]

export const DEFAULT_ENGINE = 'duckduckgo'

export function searchUrl(query: string, engineId: string = DEFAULT_ENGINE): string {
  const engine = SEARCH_ENGINES.find((e) => e.id === engineId) ?? SEARCH_ENGINES[0]
  return engine.url.replace('{q}', encodeURIComponent(query.trim()))
}

export type InputResult =
  | { kind: 'url'; url: string }
  | { kind: 'search'; url: string; query: string }
  | { kind: 'external'; url: string }
  | { kind: 'blocked'; reason: string }
  | { kind: 'empty' }

const ALLOWED = new Set(['http:', 'https:', 'orbita:'])
const EXTERNAL = new Set(['mailto:', 'tel:'])
const DANGEROUS = /^(javascript|file|data|vbscript|blob|filesystem|chrome|devtools|view-source):/i

export type UrlClass = 'allowed' | 'external' | 'blocked'

/** Classifica uma URL já completa antes de navegar. */
export function classifyUrl(raw: string): UrlClass {
  let u: URL
  try {
    u = new URL(raw)
  } catch {
    return 'blocked'
  }
  if (ALLOWED.has(u.protocol)) return 'allowed'
  if (EXTERNAL.has(u.protocol)) return 'external'
  return 'blocked'
}

const TLD_LIKE = /^[a-z]{2,63}$|^xn--[a-z0-9-]{1,59}$/i
const LABEL = /^(?!-)[a-z0-9-]{1,63}(?<!-)$/i

function looksLikeHost(host: string): boolean {
  if (/^localhost$/i.test(host)) return true
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return host.split('.').every((n) => Number(n) <= 255)
  if (/^\[[0-9a-f:]+\]$/i.test(host)) return true
  const labels = host.split('.')
  if (labels.length < 2) return false
  const tld = labels[labels.length - 1]
  if (!TLD_LIKE.test(tld)) return false
  return labels.every((l) => LABEL.test(l) || /^[\p{L}\p{N}-]+$/u.test(l))
}

/** Converte o texto digitado em uma navegação (URL ou busca). */
export function parseInput(text: string, engineId: string = DEFAULT_ENGINE): InputResult {
  const input = text.trim()
  if (!input) return { kind: 'empty' }

  if (DANGEROUS.test(input)) return { kind: 'blocked', reason: 'Esquema não permitido' }

  // Já tem esquema com "//".
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(input)) {
    const cls = classifyUrl(input)
    if (cls === 'allowed') return { kind: 'url', url: new URL(input).href }
    if (cls === 'external') return { kind: 'external', url: input }
    return { kind: 'blocked', reason: 'Esquema não permitido' }
  }

  if (/^(mailto|tel):/i.test(input)) return { kind: 'external', url: input }

  if (/\s/.test(input)) return { kind: 'search', url: searchUrl(input, engineId), query: input }

  // host[:porta][/caminho][?busca][#âncora]
  const m = /^([^/?#:]+|\[[^\]]+\])(:\d{1,5})?([/?#].*)?$/.exec(input)
  if (m && looksLikeHost(m[1])) {
    const local = /^(localhost|\d{1,3}(\.\d{1,3}){3}|\[.*\])$/i.test(m[1])
    try {
      return { kind: 'url', url: new URL((local ? 'http://' : 'https://') + input).href }
    } catch {
      /* cai na busca */
    }
  }

  return { kind: 'search', url: searchUrl(input, engineId), query: input }
}

/** Texto curto para mostrar na barra: sem "https://" e sem a barra final. */
/**
 * Tira os códigos %XX do caminho só para mostrar (como os outros navegadores).
 * O endereço de verdade não muda. Separadores (/ ? # &) continuam codificados, e
 * caracteres invisíveis ou que invertem o texto voltam codificados, para não enganar.
 */
function legivel(rest: string): string {
  let out: string
  try {
    out = decodeURI(rest)
  } catch {
    return rest
  }
  // eslint-disable-next-line no-control-regex -- de propósito: caracteres de controle voltam codificados
  return out.replace(/[\u0000-\u001f\u007f-\u009f\u00ad\u061c\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, (c) => encodeURIComponent(c))
}

/** Endereço completo (com https://), só com os códigos %XX trocados por letras. */
export function readableUrl(url: string): string {
  try {
    const u = new URL(url)
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return url
    return u.protocol + '//' + u.host + legivel(u.pathname + u.search + u.hash)
  } catch {
    return url
  }
}

export function displayUrl(url: string): string {
  if (!url) return ''
  try {
    const u = new URL(url)
    if (u.protocol === 'orbita:' && u.hostname === 'newtab') return ''
    if (u.protocol === 'https:' || u.protocol === 'http:') {
      let s = u.host + legivel(u.pathname + u.search + u.hash)
      if (s.endsWith('/') && u.pathname === '/' && !u.search && !u.hash) s = s.slice(0, -1)
      return s.replace(/^www\./, '')
    }
    return url
  } catch {
    return url
  }
}

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname
  } catch {
    return ''
  }
}

export function originOf(url: string): string {
  try {
    const u = new URL(url)
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.origin : ''
  } catch {
    return ''
  }
}

/** Confere se um host bate com um padrão de lista (ex.: "web.whatsapp.com" ou "whatsapp.com"). */
export function hostMatches(host: string, pattern: string): boolean {
  const h = host.toLowerCase().replace(/^www\./, '')
  const p = pattern.toLowerCase().trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/^www\./, '')
  if (!p) return false
  return h === p || h.endsWith('.' + p)
}
