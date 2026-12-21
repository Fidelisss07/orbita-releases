import { app, shell, type DownloadItem, type Session, type WebContents } from 'electron'
import { existsSync } from 'node:fs'
import path from 'node:path'
import type { DownloadItemInfo } from '../shared/types'
import type { Browser } from './browser'

interface Live {
  item: DownloadItem
  info: DownloadItemInfo
  incognito: boolean
  lastBytes: number
  lastTime: number
}

/** Escolhe um nome que ainda não existe na pasta: "arquivo (1).pdf". */
export function uniquePath(dir: string, name: string, exists: (p: string) => boolean = existsSync): string {
  // eslint-disable-next-line no-control-regex
  const safe = name.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_').replace(/^\.+/, '_').slice(0, 200) || 'download'
  const ext = path.extname(safe)
  const base = safe.slice(0, safe.length - ext.length)
  let candidate = path.join(dir, safe)
  for (let i = 1; exists(candidate) && i < 1000; i++) candidate = path.join(dir, `${base} (${i})${ext}`)
  return candidate
}

/** Downloads: salva na pasta Downloads, mostra progresso e guarda a lista. */
export class Downloads {
  private live = new Map<number, Live>()
  private memoryOnly: DownloadItemInfo[] = []
  private nextMemId = -1

  constructor(private browser: Browser) {
    for (const [ses, incognito] of [
      [browser.mainSession, false],
      [browser.incognitoSession, true]
    ] as [Session, boolean][]) {
      ses.on('will-download', (_e, item, wc) => this.onDownload(item, wc, incognito))
    }
    browser.onPage('downloads:list', () => this.list())
    browser.onPage('downloads:open', (p: { id: number }) => this.open(p.id))
    browser.onPage('downloads:show', (p: { id: number }) => this.show(p.id))
    browser.onPage('downloads:cancel', (p: { id: number }) => this.live.get(p.id)?.item.cancel())
    browser.onPage('downloads:pause', (p: { id: number }) => this.live.get(p.id)?.item.pause())
    browser.onPage('downloads:resume', (p: { id: number }) => {
      const l = this.live.get(p.id)
      if (l?.item.canResume()) l.item.resume()
    })
    browser.onPage('downloads:remove', (p: { id: number }) => {
      if (this.live.has(p.id)) return
      if (p.id < 0) this.memoryOnly = this.memoryOnly.filter((d) => d.id !== p.id)
      else browser.db.deleteDownload(p.id)
      this.changed()
    })
    browser.onPage('downloads:clear', () => {
      browser.db.clearDownloads()
      this.memoryOnly = this.memoryOnly.filter((d) => d.state === 'progressing')
      this.changed()
    })
  }

  list(): DownloadItemInfo[] {
    const saved = this.browser.db.listDownloads().map((d) => this.live.get(d.id)?.info ?? d)
    return [...this.memoryOnly, ...saved].sort((a, b) => b.startedAt - a.startedAt)
  }

  activeCount(): number {
    return [...this.live.values()].filter((l) => l.info.state === 'progressing').length
  }

  private find(id: number): DownloadItemInfo | undefined {
    return this.list().find((d) => d.id === id)
  }

  private open(id: number): void {
    const d = this.find(id)
    if (d?.path && d.state === 'completed' && existsSync(d.path)) void shell.openPath(d.path)
  }

  private show(id: number): void {
    const d = this.find(id)
    if (d?.path && existsSync(d.path)) shell.showItemInFolder(d.path)
    else void shell.openPath(app.getPath('downloads'))
  }

  private onDownload(item: DownloadItem, wc: WebContents, incognito: boolean): void {
    const dir = app.getPath('downloads')
    const file = uniquePath(dir, item.getFilename())
    item.setSavePath(file)
    const info: DownloadItemInfo = {
      id: 0,
      url: item.getURL(),
      filename: path.basename(file),
      path: file,
      total: item.getTotalBytes(),
      received: 0,
      state: 'progressing',
      startedAt: Date.now(),
      endedAt: 0,
      speed: 0
    }
    if (incognito) {
      info.id = this.nextMemId--
      this.memoryOnly.unshift(info)
    } else {
      info.id = this.browser.db.addDownload(info)
    }
    const live: Live = { item, info, incognito, lastBytes: 0, lastTime: Date.now() }
    this.live.set(info.id, live)
    const tab = this.browser.tabs.byWebContents(wc)
    if (tab) tab.downloading++
    this.browser.toast(`Baixando ${info.filename}`)

    item.on('updated', (_e, state) => {
      const now = Date.now()
      const received = item.getReceivedBytes()
      if (now - live.lastTime >= 500) {
        info.speed = Math.max(0, ((received - live.lastBytes) * 1000) / (now - live.lastTime))
        live.lastBytes = received
        live.lastTime = now
      }
      info.received = received
      info.total = item.getTotalBytes()
      info.state = state === 'interrupted' ? 'interrupted' : item.isPaused() ? 'paused' : 'progressing'
      this.changed()
    })
    item.once('done', (_e, state) => {
      info.received = item.getReceivedBytes()
      info.total = item.getTotalBytes() || info.received
      info.state = state === 'completed' ? 'completed' : state === 'cancelled' ? 'cancelled' : 'interrupted'
      info.speed = 0
      info.endedAt = Date.now()
      if (!incognito) this.browser.db.updateDownload(info.id, info)
      this.live.delete(info.id)
      if (tab) tab.downloading = Math.max(0, tab.downloading - 1)
      if (state === 'completed') this.browser.toast(`Download concluído: ${info.filename}`)
      this.changed()
    })
    this.changed()
  }

  private changedTimer: NodeJS.Timeout | null = null
  private changed(): void {
    if (this.changedTimer) return
    this.changedTimer = setTimeout(() => {
      this.changedTimer = null
      const list = this.list()
      for (const t of this.browser.tabs.tabs) {
        if (t.url.startsWith('orbita://downloads')) t.wc?.send('orbita:event', 'downloads:changed', list)
      }
    }, 200)
  }
}
