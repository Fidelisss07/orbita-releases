// Lista fixa de canais IPC e validação do formato de cada mensagem.

export type Validator = (p: unknown) => boolean

const obj = (shape: Record<string, Validator>): Validator => (p) =>
  typeof p === 'object' && p !== null && !Array.isArray(p) && Object.entries(shape).every(([k, v]) => v((p as Record<string, unknown>)[k]))
export const none: Validator = (p) => p === undefined || p === null
export const str = (max = 4096): Validator => (p) => typeof p === 'string' && p.length <= max
export const int: Validator = (p) => Number.isInteger(p) && (p as number) >= 0 && (p as number) < 2 ** 31
/** Instante em milissegundos (Date.now() passa de 2^31). */
export const ts: Validator = (p) => Number.isSafeInteger(p) && (p as number) >= 0
export const num: Validator = (p) => typeof p === 'number' && Number.isFinite(p)
export const bool: Validator = (p) => typeof p === 'boolean'
export const opt = (v: Validator): Validator => (p) => p === undefined || v(p)
export const oneOf = (...vals: string[]): Validator => (p) => typeof p === 'string' && vals.includes(p)
export const any: Validator = () => true
const jsonValue: Validator = (p) => {
  try {
    return JSON.stringify(p).length < 100_000
  } catch {
    return false
  }
}

const id = obj({ id: int })
/** Downloads da aba anônima ficam só na memória, com id negativo. */
const sint: Validator = (p) => Number.isInteger(p) && Math.abs(p as number) < 2 ** 31
const dlId = obj({ id: sint })

/** Canais que as views de interface (topbar, dock, switcher…) podem usar. */
export const UI_CHANNELS = {
  'state:get': none,
  'tabs:activate': id,
  'tabs:close': id,
  'tabs:new': obj({ url: opt(str()), incognito: opt(bool) }),
  'tabs:pin': obj({ id: int, pinned: bool }),
  'tabs:mute': obj({ id: int, muted: bool }),
  'tabs:reopen': none,
  'tabs:move': obj({ id: int, index: int }),
  'tabs:menu': id,
  'nav:go': obj({ input: str(8192), newTab: opt(bool) }),
  'nav:back': none,
  'nav:forward': none,
  'nav:reload': none,
  'nav:stop': none,
  'win:minimize': none,
  'win:maximize': none,
  'win:close': none,
  'ui:hover': obj({ name: oneOf('topedge', 'topbar', 'edge', 'dock'), inside: bool, buttons: opt(int) }),
  'ui:close': obj({ name: oneOf('omnibox', 'dock', 'switcher', 'find', 'toast', 'prompt', 'onboarding') }),
  'ui:open': obj({ name: oneOf('omnibox', 'dock') }),
  'ui:topbarFocus': obj({ focused: bool }),
  'ui:page': obj({ name: oneOf('history', 'bookmarks', 'downloads', 'settings', 'uso') }),
  'app:menu': none,
  'panel:toggle': obj({ id: str(32) }),
  'panel:menu': obj({ id: str(32) }),
  'omnibox:suggest': obj({ text: str(2048) }),
  'find:query': obj({ text: str(1024), forward: bool, findNext: bool }),
  'find:stop': none,
  'switcher:pick': id,
  'bookmark:toggle': none,
  'adblock:toggleSite': none,
  'permission:answer': obj({ id: int, allow: bool, remember: bool }),
  'onboarding:done': none
} as const satisfies Record<string, Validator>

/** Canais das páginas internas orbita:// (nova aba, histórico, downloads, configurações, uso). */
export const PAGE_CHANNELS = {
  'settings:get': none,
  'settings:set': obj({ path: str(128), value: jsonValue }),
  'history:query': obj({ q: str(512), limit: int, offset: int }),
  'history:delete': id,
  'history:clear': obj({ sinceMs: ts }),
  'bookmarks:list': none,
  'bookmarks:add': obj({ title: str(1024), url: opt(str(8192)), parentId: opt(int) }),
  'bookmarks:update': obj({ id: int, title: opt(str(1024)), url: opt(str(8192)), parentId: opt(int) }),
  'bookmarks:delete': id,
  'downloads:list': none,
  'downloads:open': dlId,
  'downloads:show': dlId,
  'downloads:cancel': dlId,
  'downloads:pause': dlId,
  'downloads:resume': dlId,
  'downloads:clear': none,
  'downloads:remove': dlId,
  'permissions:list': none,
  'permissions:delete': obj({ origin: str(2048), permission: str(64) }),
  'data:clear': obj({ cookies: bool, cache: bool, history: bool, downloads: bool }),
  'metrics:get': none,
  'metrics:save': obj({ label: str(80) }),
  'metrics:history': none,
  'metrics:clear': none,
  'limiter:measure': none,
  'adblock:stats': none,
  'adblock:update': none,
  'newtab:info': none,
  'nav:go': obj({ input: str(8192), newTab: opt(bool) }),
  'cert:proceed': obj({ url: str(8192) }),
  'profiles:list': none,
  'profiles:create': obj({ name: str(64) }),
  'profiles:switch': obj({ name: str(64) }),
  'app:setDefault': none,
  'app:checkUpdate': none,
  'app:info': none,
  'electron:checkVersion': none
} as const satisfies Record<string, Validator>

export type UiChannel = keyof typeof UI_CHANNELS
export type PageChannel = keyof typeof PAGE_CHANNELS

/** Eventos que o processo principal envia para as views. */
export const EVENT_CHANNELS = [
  'state',
  'ui:show',
  'switcher:state',
  'find:result',
  'toast',
  'dock:backdrop',
  'downloads:changed',
  'permission:prompt',
  'metrics',
  'focus-input'
] as const
export type EventChannel = (typeof EVENT_CHANNELS)[number]

export function validate(table: Record<string, Validator>, channel: unknown, payload: unknown): boolean {
  if (typeof channel !== 'string' || !Object.prototype.hasOwnProperty.call(table, channel)) return false
  return table[channel](payload)
}
