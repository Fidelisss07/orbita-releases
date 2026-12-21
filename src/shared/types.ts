// Tipos compartilhados entre o processo principal e a interface.

export type TabLife = 'live' | 'frozen' | 'discarded'
export type Security = 'https' | 'http' | 'internal' | 'cert-error' | 'none'

export interface TabInfo {
  id: number
  url: string
  title: string
  favicon: string
  loading: boolean
  audible: boolean
  muted: boolean
  pinned: boolean
  incognito: boolean
  life: TabLife
  security: Security
  canGoBack: boolean
  canGoForward: boolean
  zoom: number
  thumb: number // versão da miniatura (0 = sem miniatura)
  blocked: number
}

export interface BrowserState {
  tabs: TabInfo[]
  activeId: number
  mru: number[]
  fullscreen: boolean
  maximized: boolean
  incognitoActive: boolean
  accent: string
  adblockOn: boolean
  adblockSiteOff: boolean
  bookmarked: boolean
  /** Barra do topo fixa (sempre visível, a página começa abaixo dela). */
  fixedBar: boolean
  /** Painéis laterais que aparecem na barra. */
  panels: PanelInfo[]
  /** RAM usada pelo navegador inteiro (MB), medida a cada poucos segundos. */
  ramMB: number
  /** Teto do limite de RAM em MB (0 = desligado). */
  ramLimitMB: number
}

export interface PanelInfo {
  id: string
  title: string
  favicon?: string
  open: boolean
  loaded: boolean
}

export interface Suggestion {
  type: 'search' | 'url' | 'history' | 'bookmark' | 'tab'
  title: string
  url: string
  tabId?: number
  favicon?: string
  /** Última visita (histórico). */
  at?: number
  /** Nome do motor (pesquisa). */
  engine?: string
}

export interface SwitcherState {
  order: number[]
  index: number
}

export interface FindResult {
  active: number
  total: number
}

export interface HistoryEntry {
  id: number
  url: string
  title: string
  visitedAt: number
}

export interface Bookmark {
  id: number
  parentId: number | null
  title: string
  url: string | null
  position: number
  createdAt: number
}

export interface DownloadItemInfo {
  id: number
  url: string
  filename: string
  path: string
  total: number
  received: number
  state: 'progressing' | 'completed' | 'cancelled' | 'interrupted' | 'paused'
  startedAt: number
  /** Quando terminou (0 se ainda não terminou). */
  endedAt: number
  speed: number
}

export interface SitePermission {
  origin: string
  permission: string
  decision: 'allow' | 'deny'
}

export interface PermissionPrompt {
  id: number
  origin: string
  permission: string
}

export interface MetricsSnapshot {
  at: number
  totalMemMB: number
  totalCpu: number
  processes: { pid: number; type: string; memMB: number; cpu: number; label: string }[]
  tabs: { live: number; frozen: number; discarded: number }
  windowHidden: boolean
  restEnabled: boolean
  blockedToday: number
  electron: string
  chrome: string
}

export interface MetricsRecord {
  at: number
  label: string
  totalMemMB: number
  totalCpu: number
  tabs: { live: number; frozen: number; discarded: number }
  windowHidden: boolean
  electron: string
}
