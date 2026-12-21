import { describe, expect, it } from 'vitest'
import { PAGE_CHANNELS, UI_CHANNELS, validate } from '../src/shared/ipc'

describe('validação de IPC', () => {
  it('aceita mensagens corretas', () => {
    expect(validate(UI_CHANNELS, 'tabs:activate', { id: 3 })).toBe(true)
    expect(validate(UI_CHANNELS, 'nav:back', undefined)).toBe(true)
    expect(validate(UI_CHANNELS, 'tabs:new', {})).toBe(true)
    expect(validate(PAGE_CHANNELS, 'history:query', { q: 'x', limit: 50, offset: 0 })).toBe(true)
  })
  it('recusa canais desconhecidos e formatos errados', () => {
    expect(validate(UI_CHANNELS, 'exec', {})).toBe(false)
    expect(validate(UI_CHANNELS, '__proto__', {})).toBe(false)
    expect(validate(UI_CHANNELS, 'tabs:activate', { id: '3' })).toBe(false)
    expect(validate(UI_CHANNELS, 'tabs:activate', { id: -1 })).toBe(false)
    expect(validate(UI_CHANNELS, 'tabs:activate', null)).toBe(false)
    expect(validate(UI_CHANNELS, 'nav:go', { input: 'x'.repeat(9000) })).toBe(false)
    expect(validate(UI_CHANNELS, 'ui:hover', { name: 'outro', inside: true })).toBe(false)
  })
  it('separa canais de interface e de páginas internas', () => {
    expect(validate(PAGE_CHANNELS, 'win:close', undefined)).toBe(false)
    expect(validate(UI_CHANNELS, 'settings:set', { path: 'a', value: 1 })).toBe(false)
  })
  it('aceita horários em milissegundos e ids de downloads anônimos (negativos)', () => {
    expect(validate(PAGE_CHANNELS, 'history:clear', { sinceMs: Date.now() - 86400_000 })).toBe(true)
    expect(validate(PAGE_CHANNELS, 'history:clear', { sinceMs: -5 })).toBe(false)
    expect(validate(PAGE_CHANNELS, 'history:clear', { sinceMs: 1.5 })).toBe(false)
    expect(validate(PAGE_CHANNELS, 'downloads:pause', { id: -3 })).toBe(true)
    expect(validate(PAGE_CHANNELS, 'downloads:remove', { id: 'x' })).toBe(false)
    expect(validate(PAGE_CHANNELS, 'history:delete', { id: -3 })).toBe(false)
  })
})
