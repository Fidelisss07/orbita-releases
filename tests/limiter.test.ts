import { describe, expect, it } from 'vitest'
import { pickToDiscard, type LimiterTab } from '../src/shared/limiter'
import { panelWidth } from '../src/shared/panels'
import { DEFAULT_SETTINGS } from '../src/shared/settings'

const rest = DEFAULT_SETTINGS.rest
const tab = (id: number, over: Partial<LimiterTab> = {}): LimiterTab => ({
  id,
  active: false,
  life: 'live',
  pinned: false,
  audible: false,
  usesMedia: false,
  downloading: false,
  loading: false,
  host: 'exemplo.com',
  backgroundSince: 1,
  lastActiveAt: id,
  ...over
})

describe('limite de RAM', () => {
  const on = { enabled: true, ramGb: 2 }
  it('não faz nada desligado ou abaixo do teto', () => {
    expect(pickToDiscard([tab(1), tab(2)], 9000, { enabled: false, ramGb: 2 }, rest)).toEqual([])
    expect(pickToDiscard([tab(1), tab(2)], 2000, on, rest)).toEqual([])
  })
  it('acima do teto descarta as usadas há mais tempo, no máximo 2 por vez', () => {
    expect(pickToDiscard([tab(3), tab(1), tab(2), tab(4)], 3000, on, rest)).toEqual([1, 2])
  })
  it('nunca a ativa, fixadas, com áudio ou já descartadas', () => {
    const tabs = [tab(1, { active: true }), tab(2, { pinned: true }), tab(3, { audible: true }), tab(4, { life: 'discarded' }), tab(5)]
    expect(pickToDiscard(tabs, 3000, on, rest)).toEqual([5])
  })
  it('respeita a lista "nunca dormir"', () => {
    expect(pickToDiscard([tab(1, { host: 'web.whatsapp.com' }), tab(2)], 3000, on, rest)).toEqual([2])
  })
})

describe('largura do painel lateral', () => {
  it('fica entre 320 e 720 e deixa 480 px para a página', () => {
    expect(panelWidth(420, 1600)).toBe(420)
    expect(panelWidth(100, 1600)).toBe(320)
    expect(panelWidth(2000, 1600)).toBe(720)
    expect(panelWidth(420, 800)).toBe(320)
    expect(panelWidth(420, 600)).toBe(120)
  })
})
