import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, mergeSettings, setPath } from '../src/shared/settings'

describe('settings', () => {
  it('usa padrões quando não há nada salvo', () => {
    expect(mergeSettings(undefined)).toEqual(DEFAULT_SETTINGS)
  })
  it('mantém valores válidos e descarta inválidos', () => {
    const s = mergeSettings({ searchEngine: 'google', restoreSession: 'sim', rest: { hiddenFreezeSec: 10, extra: 1 } })
    expect(s.searchEngine).toBe('google')
    expect(s.restoreSession).toBe(true)
    expect(s.rest.hiddenFreezeSec).toBe(10)
    expect((s.rest as unknown as Record<string, unknown>).extra).toBeUndefined()
  })
  it('altera por caminho', () => {
    const s = setPath(DEFAULT_SETTINGS, 'rest.bgFreezeMin', 5)
    expect(s.rest.bgFreezeMin).toBe(5)
    expect(DEFAULT_SETTINGS.rest.bgFreezeMin).toBe(2)
    expect(() => setPath(DEFAULT_SETTINGS, 'nao.existe', 1)).toThrow()
    expect(setPath(DEFAULT_SETTINGS, 'rest.bgFreezeMin', 'x').rest.bgFreezeMin).toBe(2)
  })
})
