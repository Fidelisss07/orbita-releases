import { DatabaseSync } from 'node:sqlite'
import type { Bookmark, DownloadItemInfo, HistoryEntry, SitePermission } from '../../shared/types'

const SCHEMA = `
CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  url TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  visited_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS history_time ON history(visited_at DESC);
CREATE INDEX IF NOT EXISTS history_url ON history(url);
CREATE TABLE IF NOT EXISTS bookmarks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  parent_id INTEGER REFERENCES bookmarks(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  url TEXT,
  position INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS downloads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  url TEXT NOT NULL,
  filename TEXT NOT NULL,
  path TEXT NOT NULL DEFAULT '',
  total INTEGER NOT NULL DEFAULT 0,
  received INTEGER NOT NULL DEFAULT 0,
  state TEXT NOT NULL,
  started_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS permissions (
  origin TEXT NOT NULL,
  permission TEXT NOT NULL,
  decision TEXT NOT NULL,
  PRIMARY KEY (origin, permission)
);
`

type Row = Record<string, unknown>

/** Banco local (SQLite embutido do Node). Só o processo principal acessa. */
export class Database {
  private db: DatabaseSync

  constructor(file: string) {
    this.db = new DatabaseSync(file)
    this.db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;')
    this.db.exec(SCHEMA)
    // Migração: hora em que o download terminou.
    const cols = (this.db.prepare('PRAGMA table_info(downloads)').all() as Row[]).map((c) => String(c.name))
    if (!cols.includes('ended_at')) this.db.exec('ALTER TABLE downloads ADD COLUMN ended_at INTEGER NOT NULL DEFAULT 0')
  }

  close(): void {
    this.db.close()
  }

  // --- chave/valor ---
  get<T>(key: string): T | undefined {
    const row = this.db.prepare('SELECT value FROM kv WHERE key = ?').get(key) as Row | undefined
    if (!row) return undefined
    try {
      return JSON.parse(String(row.value)) as T
    } catch {
      return undefined
    }
  }

  set(key: string, value: unknown): void {
    this.db.prepare('INSERT INTO kv(key, value) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(key, JSON.stringify(value))
  }

  // --- histórico ---
  addVisit(url: string, title: string, at = Date.now()): void {
    // Mesma URL em menos de 30 minutos só atualiza o título e a hora.
    const last = this.db.prepare('SELECT id, visited_at FROM history WHERE url = ? ORDER BY visited_at DESC LIMIT 1').get(url) as Row | undefined
    if (last && at - Number(last.visited_at) < 30 * 60_000) {
      this.db.prepare('UPDATE history SET title = CASE WHEN ? <> \'\' THEN ? ELSE title END, visited_at = ? WHERE id = ?').run(title, title, at, Number(last.id))
      return
    }
    this.db.prepare('INSERT INTO history(url, title, visited_at) VALUES(?, ?, ?)').run(url, title, at)
  }

  updateTitle(url: string, title: string): void {
    if (!title) return
    this.db.prepare('UPDATE history SET title = ? WHERE id = (SELECT id FROM history WHERE url = ? ORDER BY visited_at DESC LIMIT 1)').run(title, url)
  }

  queryHistory(q: string, limit: number, offset: number): HistoryEntry[] {
    const like = `%${q.replace(/[%_\\]/g, (c) => '\\' + c)}%`
    const rows = this.db
      .prepare(
        `SELECT id, url, title, visited_at FROM history
         WHERE (? = '' OR url LIKE ? ESCAPE '\\' OR title LIKE ? ESCAPE '\\')
         ORDER BY visited_at DESC LIMIT ? OFFSET ?`
      )
      .all(q, like, like, limit, offset) as Row[]
    return rows.map((r) => ({ id: Number(r.id), url: String(r.url), title: String(r.title), visitedAt: Number(r.visited_at) }))
  }

  /** Sugestões: URLs distintas, mais visitadas e recentes primeiro. */
  suggestHistory(q: string, limit: number): { url: string; title: string; last: number }[] {
    const like = `%${q.replace(/[%_\\]/g, (c) => '\\' + c)}%`
    return (
      this.db
        .prepare(
          `SELECT url, MAX(title) AS title, COUNT(*) AS n, MAX(visited_at) AS last FROM history
           WHERE url LIKE ? ESCAPE '\\' OR title LIKE ? ESCAPE '\\'
           GROUP BY url ORDER BY n DESC, last DESC LIMIT ?`
        )
        .all(like, like, limit) as Row[]
    ).map((r) => ({ url: String(r.url), title: String(r.title), last: Number(r.last) }))
  }

  topSites(limit: number): { url: string; title: string }[] {
    return (
      this.db
        .prepare(`SELECT url, MAX(title) AS title, COUNT(*) AS n FROM history WHERE visited_at > ? GROUP BY url ORDER BY n DESC LIMIT ?`)
        .all(Date.now() - 30 * 86400_000, limit) as Row[]
    ).map((r) => ({ url: String(r.url), title: String(r.title) }))
  }

  deleteHistory(id: number): void {
    this.db.prepare('DELETE FROM history WHERE id = ?').run(id)
  }

  clearHistory(sinceMs: number): void {
    this.db.prepare('DELETE FROM history WHERE visited_at >= ?').run(sinceMs)
  }

  countHistory(): number {
    return Number((this.db.prepare('SELECT COUNT(*) AS n FROM history').get() as Row).n)
  }

  // --- favoritos ---
  listBookmarks(): Bookmark[] {
    return (this.db.prepare('SELECT * FROM bookmarks ORDER BY parent_id, position, id').all() as Row[]).map(toBookmark)
  }

  findBookmark(url: string): Bookmark | undefined {
    const r = this.db.prepare('SELECT * FROM bookmarks WHERE url = ? LIMIT 1').get(url) as Row | undefined
    return r ? toBookmark(r) : undefined
  }

  addBookmark(title: string, url: string | null, parentId: number | null): number {
    const pos = Number((this.db.prepare('SELECT COALESCE(MAX(position), -1) + 1 AS p FROM bookmarks WHERE parent_id IS ?').get(parentId) as Row).p)
    const res = this.db.prepare('INSERT INTO bookmarks(parent_id, title, url, position, created_at) VALUES(?, ?, ?, ?, ?)').run(parentId, title, url, pos, Date.now())
    return Number(res.lastInsertRowid)
  }

  updateBookmark(id: number, patch: { title?: string; url?: string; parentId?: number | null }): void {
    const cur = this.db.prepare('SELECT * FROM bookmarks WHERE id = ?').get(id) as Row | undefined
    if (!cur) return
    if (patch.parentId !== undefined && patch.parentId !== null) {
      // Impede mover uma pasta para dentro dela mesma.
      let p: number | null = patch.parentId
      while (p !== null) {
        if (p === id) return
        const r = this.db.prepare('SELECT parent_id FROM bookmarks WHERE id = ?').get(p) as Row | undefined
        p = r && r.parent_id !== null ? Number(r.parent_id) : null
      }
    }
    this.db
      .prepare('UPDATE bookmarks SET title = ?, url = ?, parent_id = ? WHERE id = ?')
      .run(patch.title ?? String(cur.title), patch.url ?? (cur.url as string | null), patch.parentId !== undefined ? patch.parentId : (cur.parent_id as number | null), id)
  }

  searchBookmarks(q: string, limit: number): Bookmark[] {
    const like = `%${q.replace(/[%_\\]/g, (c) => '\\' + c)}%`
    return (this.db.prepare(`SELECT * FROM bookmarks WHERE url IS NOT NULL AND (url LIKE ? ESCAPE '\\' OR title LIKE ? ESCAPE '\\') LIMIT ?`).all(like, like, limit) as Row[]).map(toBookmark)
  }

  deleteBookmark(id: number): void {
    this.db.prepare('DELETE FROM bookmarks WHERE id = ?').run(id)
  }

  // --- downloads ---
  addDownload(d: Omit<DownloadItemInfo, 'id' | 'speed' | 'endedAt'>): number {
    const res = this.db
      .prepare('INSERT INTO downloads(url, filename, path, total, received, state, started_at) VALUES(?, ?, ?, ?, ?, ?, ?)')
      .run(d.url, d.filename, d.path, d.total, d.received, d.state, d.startedAt)
    return Number(res.lastInsertRowid)
  }

  updateDownload(id: number, d: Partial<DownloadItemInfo>): void {
    const cur = this.db.prepare('SELECT * FROM downloads WHERE id = ?').get(id) as Row | undefined
    if (!cur) return
    this.db
      .prepare('UPDATE downloads SET filename = ?, path = ?, total = ?, received = ?, state = ?, ended_at = ? WHERE id = ?')
      .run(
        d.filename ?? String(cur.filename),
        d.path ?? String(cur.path),
        d.total ?? Number(cur.total),
        d.received ?? Number(cur.received),
        d.state ?? String(cur.state),
        d.endedAt ?? Number(cur.ended_at ?? 0),
        id
      )
  }

  listDownloads(): DownloadItemInfo[] {
    return (this.db.prepare('SELECT * FROM downloads ORDER BY started_at DESC LIMIT 200').all() as Row[]).map((r) => ({
      id: Number(r.id),
      url: String(r.url),
      filename: String(r.filename),
      path: String(r.path),
      total: Number(r.total),
      received: Number(r.received),
      state: String(r.state) as DownloadItemInfo['state'],
      startedAt: Number(r.started_at),
      endedAt: Number(r.ended_at ?? 0),
      speed: 0
    }))
  }

  deleteDownload(id: number): void {
    this.db.prepare("DELETE FROM downloads WHERE id = ? AND state <> 'progressing'").run(id)
  }

  clearDownloads(): void {
    this.db.prepare("DELETE FROM downloads WHERE state <> 'progressing'").run()
  }

  // --- permissões ---
  getPermission(origin: string, permission: string): 'allow' | 'deny' | undefined {
    const r = this.db.prepare('SELECT decision FROM permissions WHERE origin = ? AND permission = ?').get(origin, permission) as Row | undefined
    return r ? (String(r.decision) as 'allow' | 'deny') : undefined
  }

  setPermission(origin: string, permission: string, decision: 'allow' | 'deny'): void {
    this.db.prepare('INSERT INTO permissions(origin, permission, decision) VALUES(?, ?, ?) ON CONFLICT(origin, permission) DO UPDATE SET decision = excluded.decision').run(origin, permission, decision)
  }

  listPermissions(): SitePermission[] {
    return (this.db.prepare('SELECT * FROM permissions ORDER BY origin').all() as Row[]).map((r) => ({
      origin: String(r.origin),
      permission: String(r.permission),
      decision: String(r.decision) as 'allow' | 'deny'
    }))
  }

  deletePermission(origin: string, permission: string): void {
    this.db.prepare('DELETE FROM permissions WHERE origin = ? AND permission = ?').run(origin, permission)
  }
}

function toBookmark(r: Row): Bookmark {
  return {
    id: Number(r.id),
    parentId: r.parent_id === null ? null : Number(r.parent_id),
    title: String(r.title),
    url: r.url === null ? null : String(r.url),
    position: Number(r.position),
    createdAt: Number(r.created_at)
  }
}
