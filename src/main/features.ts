import { app } from 'electron'
import { classifyUrl, SEARCH_ENGINES } from '../shared/url'
import type { Browser } from './browser'
import { Downloads } from './downloads'
import { Permissions } from './permissions'
import { Adblock } from './adblock/Adblock'
import { RestMode } from './rest/RestMode'
import { Metrics } from './metrics'
import { hostOf } from '../shared/url'

/** Caminhos de configuração que as páginas internas podem mudar. */
const SETTABLE = new Set([
  'searchEngine',
  'restoreSession',
  'dock.enabled',
  'dock.disabledSites',
  'topbar.hoverEnabled',
  'topbar.autoHide',
  'rest.enabled',
  'rest.hiddenFreezeSec',
  'rest.hiddenDiscardMin',
  'rest.bgFreezeMin',
  'rest.bgDiscardMin',
  'rest.onBlur',
  'rest.pinnedExempt',
  'rest.lowerPriority',
  'rest.neverSleep',
  'adblock.enabled',
  'adblock.disabledSites',
  'blockAutoplay',
  'blockPopups',
  'theme.accent',
  'onboardingDone',
  'shortcutsOnNewTab'
])

export interface Features {
  downloads: Downloads
  permissions: Permissions
  adblock: Adblock
  rest: RestMode
  metrics: Metrics
}

/** Liga os recursos do dia a dia (downloads, permissões, histórico, favoritos, configurações). */
export function setupFeatures(browser: Browser): Features {
  const { settings, db } = browser
  const downloads = new Downloads(browser)
  const permissions = new Permissions(browser)

  browser.onPage('settings:get', () => settings.get())
  browser.onPage('settings:set', (p: { path: string; value: unknown }) => {
    if (!SETTABLE.has(p.path)) throw new Error('configuração não permitida')
    if (p.path === 'theme.accent' && !/^#[0-9a-f]{6}$/i.test(String(p.value))) throw new Error('cor inválida')
    return settings.set(p.path, p.value)
  })
  browser.onPage('newtab:info', () => {
    const s = settings.get()
    return {
      shortcuts: s.shortcutsOnNewTab,
      blockedToday: browser.stats.blockedToday(),
      freedTodayKb: browser.stats.freedTodayKb(),
      sleeping: browser.tabs.tabs.filter((t) => t.life !== 'live' || t.frozen).length,
      engine: SEARCH_ENGINES.find((e) => e.id === s.searchEngine)?.name ?? ''
    }
  })

  // Histórico
  browser.onPage('history:query', (p: { q: string; limit: number; offset: number }) => db.queryHistory(p.q, Math.min(p.limit, 500), p.offset))
  browser.onPage('history:delete', (p: { id: number }) => db.deleteHistory(p.id))
  browser.onPage('history:clear', (p: { sinceMs: number }) => db.clearHistory(p.sinceMs))

  // Favoritos
  browser.onPage('bookmarks:list', () => db.listBookmarks())
  // Só endereços http(s) e orbita:// entram nos favoritos.
  const checkUrl = (url?: string) => {
    if (url !== undefined && (!/^(https?|orbita):/i.test(url) || classifyUrl(url) !== 'allowed')) throw new Error('endereço inválido')
  }
  browser.onPage('bookmarks:add', (p: { title: string; url?: string; parentId?: number }) => {
    checkUrl(p.url)
    return db.addBookmark(p.title, p.url ?? null, p.parentId ?? null)
  })
  browser.onPage('bookmarks:update', (p: { id: number; title?: string; url?: string; parentId?: number }) => {
    checkUrl(p.url)
    return db.updateBookmark(p.id, { title: p.title, url: p.url, parentId: p.parentId === 0 ? null : p.parentId })
  })
  browser.onPage('bookmarks:delete', (p: { id: number }) => db.deleteBookmark(p.id))

  // Limpar dados de navegação
  browser.onPage('data:clear', async (p: { cookies: boolean; cache: boolean; history: boolean; downloads: boolean }) => {
    const ses = browser.mainSession
    if (p.cookies) await ses.clearStorageData()
    if (p.cache) {
      await ses.clearCache()
      await ses.clearCodeCaches({})
    }
    if (p.history) db.clearHistory(0)
    if (p.downloads) db.clearDownloads()
    return true
  })

  browser.onPage('app:info', () => ({
    version: app.getVersion(),
    electron: process.versions.electron,
    chrome: process.versions.chrome,
    node: process.versions.node,
    userData: app.getPath('userData')
  }))

  browser.on('incognito-cleared', () => permissions.clearIncognito())

  // Bloqueio de anúncios
  const adblock = new Adblock(settings, [browser.mainSession, browser.incognitoSession])
  const saved = db.get<{ day: string; blocked: number; freedKb?: number }>('blockStats')
  if (saved && saved.day === browser.stats.day) {
    browser.stats.blocked = saved.blocked
    browser.stats.freedKb = saved.freedKb ?? 0
  }
  let saveTimer: NodeJS.Timeout | null = null
  const saveStats = () => {
    saveTimer ??= setTimeout(() => {
      saveTimer = null
      db.set('blockStats', { day: browser.stats.day, blocked: browser.stats.blocked, freedKb: browser.stats.freedKb })
    }, 5000)
  }
  browser.tabs.on('freed', (kb: number) => {
    browser.stats.rollover()
    browser.stats.freedKb += kb
    saveStats()
  })
  adblock.on('blocked', (wcId: number) => {
    browser.stats.rollover()
    browser.stats.blocked++
    const tab = browser.tabs.tabs.find((t) => t.wc?.id === wcId)
    if (tab) {
      tab.blocked++
      if (tab.id === browser.tabs.activeId) browser.tabs.emit('changed')
    }
    saveStats()
  })
  void adblock.start()
  browser.onUi('adblock:toggleSite', () => {
    const tab = browser.tabs.active
    const host = tab ? hostOf(tab.url) : ''
    if (!tab || !host) return
    const list = settings.get().adblock.disabledSites
    const off = list.includes(host)
    settings.set('adblock.disabledSites', off ? list.filter((h) => h !== host) : [...list, host])
    browser.toast(off ? `Bloqueio ligado em ${host}` : `Bloqueio desligado em ${host}`)
    tab.wc?.reload()
  })
  browser.onPage('adblock:stats', () => adblock.stats())
  browser.onPage('adblock:update', async () => {
    await adblock.update()
    return adblock.stats()
  })

  // Modo descanso e medição
  const rest = new RestMode(browser.win, browser.tabs, settings)
  const metrics = new Metrics(browser, rest)
  browser.onPage('metrics:get', () => metrics.snapshot())
  browser.onPage('metrics:save', (p: { label: string }) => metrics.save(p.label))
  browser.onPage('metrics:history', () => metrics.history())
  browser.onPage('metrics:clear', () => metrics.clear())

  return { downloads, permissions, adblock, rest, metrics }
}
