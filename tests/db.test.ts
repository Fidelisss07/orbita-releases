import { describe, expect, it } from 'vitest'
import { Database } from '../src/main/db/Database'

describe('Database', () => {
  it('guarda chave/valor', () => {
    const db = new Database(':memory:')
    db.set('a', { b: 1 })
    expect(db.get('a')).toEqual({ b: 1 })
    expect(db.get('x')).toBeUndefined()
  })
  it('agrupa visitas repetidas e busca', () => {
    const db = new Database(':memory:')
    db.addVisit('https://a.com/', 'A', 1000)
    db.addVisit('https://a.com/', 'A2', 2000)
    db.addVisit('https://b.com/', 'Bê', 3000)
    expect(db.countHistory()).toBe(2)
    expect(db.queryHistory('', 10, 0).map((h) => h.url)).toEqual(['https://b.com/', 'https://a.com/'])
    expect(db.queryHistory('a2', 10, 0)).toHaveLength(1)
    expect(db.queryHistory('100%', 10, 0)).toHaveLength(0)
  })
  it('favoritos com pastas', () => {
    const db = new Database(':memory:')
    const folder = db.addBookmark('Pasta', null, null)
    const b = db.addBookmark('Site', 'https://s.com/', folder)
    expect(db.findBookmark('https://s.com/')?.parentId).toBe(folder)
    db.updateBookmark(folder, { parentId: b }) // não pode virar filho do próprio filho
    expect(db.listBookmarks().find((x) => x.id === folder)?.parentId).toBeNull()
    db.deleteBookmark(folder)
    expect(db.listBookmarks()).toHaveLength(0)
  })
  it('permissões por site', () => {
    const db = new Database(':memory:')
    db.setPermission('https://a.com', 'media', 'deny')
    expect(db.getPermission('https://a.com', 'media')).toBe('deny')
    db.setPermission('https://a.com', 'media', 'allow')
    expect(db.listPermissions()).toHaveLength(1)
  })
})
