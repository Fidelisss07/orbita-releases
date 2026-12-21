import { net, protocol, type Session } from 'electron'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { devServerUrl, rendererDir } from './paths'

/** Views de interface (só carregam nas views do próprio app). */
export const UI_PAGES = ['overlay'] as const
/** Páginas internas abertas em abas. */
export const INTERNAL_PAGES = ['newtab', 'history', 'downloads', 'settings', 'bookmarks', 'uso', 'error', 'certerror', 'incognito'] as const

/** Endereços em português das páginas internas (orbita://historico → pasta history). */
export const PAGE_ALIASES: Record<string, (typeof INTERNAL_PAGES)[number]> = {
  historico: 'history',
  favoritos: 'bookmarks',
  configuracoes: 'settings',
  downloads: 'downloads',
  uso: 'uso'
}
/** Endereço público (em português) de cada página interna. */
export const PAGE_URL: Partial<Record<(typeof INTERNAL_PAGES)[number], string>> = {
  history: 'orbita://historico/',
  bookmarks: 'orbita://favoritos/',
  settings: 'orbita://configuracoes/',
  downloads: 'orbita://downloads/'
}

/** Nome interno da página a partir do host (aceita o nome em português e o antigo, em inglês). */
export function internalPage(host: string): (typeof INTERNAL_PAGES)[number] | null {
  if (Object.prototype.hasOwnProperty.call(PAGE_ALIASES, host)) return PAGE_ALIASES[host]
  return (INTERNAL_PAGES as readonly string[]).includes(host) ? (host as (typeof INTERNAL_PAGES)[number]) : null
}

const ALL = new Set<string>([...UI_PAGES, ...INTERNAL_PAGES])

/** Fornece miniaturas das abas: orbita://thumb/<id>. */
let thumbProvider: (id: number) => Buffer | null = () => null
export function setThumbProvider(fn: (id: number) => Buffer | null): void {
  thumbProvider = fn
}

export function registerSchemes(): void {
  protocol.registerSchemesAsPrivileged([
    { scheme: 'orbita', privileges: { standard: true, secure: true, supportFetchAPI: true, codeCache: true } }
  ])
}

const handled = new WeakSet<Session>()

export function handleProtocol(ses: Session): void {
  if (handled.has(ses)) return
  handled.add(ses)
  ses.protocol.handle('orbita', async (req) => {
    const u = new URL(req.url)
    if (u.hostname === 'thumb') {
      const buf = thumbProvider(Number(u.pathname.slice(1)))
      if (!buf) return new Response(null, { status: 404 })
      return new Response(new Uint8Array(buf), { headers: { 'content-type': 'image/jpeg', 'cache-control': 'no-store' } })
    }
    const host = internalPage(u.hostname) ?? u.hostname
    if (!ALL.has(host)) return new Response('Página não encontrada', { status: 404 })

    const rel = u.pathname === '/' || u.pathname === '' ? `${host}/index.html` : decodeURIComponent(u.pathname.slice(1))
    if (devServerUrl) return net.fetch(`${devServerUrl}/${rel}`)

    const file = path.normalize(path.join(rendererDir, rel))
    if (!file.startsWith(rendererDir + path.sep)) return new Response(null, { status: 403 })
    try {
      return await net.fetch(pathToFileURL(file).href)
    } catch {
      return new Response('Arquivo não encontrado', { status: 404 })
    }
  })
}
