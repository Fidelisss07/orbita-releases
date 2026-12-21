import { describe, expect, it } from 'vitest'
import { decide, exemption, type RestTab } from '../src/shared/rest'
import { DEFAULT_SETTINGS } from '../src/shared/settings'

const s = DEFAULT_SETTINGS.rest
const T0 = 1_000_000_000
const tab = (o: Partial<RestTab> = {}): RestTab => ({
  active: false,
  life: 'live',
  pinned: false,
  audible: false,
  usesMedia: false,
  downloading: false,
  loading: false,
  host: 'exemplo.com',
  backgroundSince: T0,
  ...o
})
const inUse = (now: number) => ({ now, away: false, awaySince: 0, settings: s })
const away = (now: number, since = T0) => ({ now, away: true, awaySince: since, settings: s })
const sec = 1000
const min = 60_000

describe('modo descanso, janela em uso', () => {
  it('aba em segundo plano congela depois de 2 min e é descartada depois de 15', () => {
    expect(decide(tab(), inUse(T0 + 1 * min))).toBe(null)
    expect(decide(tab(), inUse(T0 + 2 * min))).toBe('freeze')
    expect(decide(tab({ life: 'frozen' }), inUse(T0 + 10 * min))).toBe(null)
    expect(decide(tab({ life: 'frozen' }), inUse(T0 + 15 * min))).toBe('discard')
  })
  it('a aba ativa nunca dorme e acorda se estava congelada', () => {
    expect(decide(tab({ active: true, backgroundSince: 0 }), inUse(T0 + 60 * min))).toBe(null)
    expect(decide(tab({ active: true, life: 'frozen' }), inUse(T0))).toBe('wake')
  })
  it('descartada não muda sozinha', () => {
    expect(decide(tab({ life: 'discarded', active: true }), inUse(T0))).toBe(null)
  })
})

describe('modo descanso, janela fora de uso', () => {
  it('congela todas depois de 30 s, inclusive a ativa', () => {
    expect(decide(tab({ active: true }), away(T0 + 29 * sec))).toBe(null)
    expect(decide(tab({ active: true }), away(T0 + 30 * sec))).toBe('freeze')
    expect(decide(tab(), away(T0 + 30 * sec))).toBe('freeze')
  })
  it('descarta as de segundo plano depois de 5 min, mas não a ativa', () => {
    expect(decide(tab({ life: 'frozen' }), away(T0 + 5 * min))).toBe('discard')
    expect(decide(tab({ active: true, life: 'frozen' }), away(T0 + 60 * min))).toBe(null)
  })
  it('aba que acabou de ir para segundo plano espera o próprio tempo', () => {
    const t = tab({ life: 'frozen', backgroundSince: T0 + 4 * min })
    expect(decide(t, away(T0 + 5 * min))).toBe(null)
    expect(decide(t, away(T0 + 9 * min))).toBe('discard')
  })
})

describe('exceções', () => {
  const cases: [string, Partial<RestTab>][] = [
    ['tocando áudio', { audible: true }],
    ['usando câmera ou microfone', { usesMedia: true }],
    ['baixando arquivo', { downloading: true }],
    ['carregando', { loading: true }],
    ['fixada', { pinned: true }],
    ['na lista "nunca dormir"', { host: 'web.whatsapp.com' }]
  ]
  for (const [why, o] of cases) {
    it(`nunca dorme: ${why}`, () => {
      expect(exemption(tab(o), s)).toBe(why)
      expect(decide(tab(o), away(T0 + 60 * min))).toBe(null)
      expect(decide(tab(o), inUse(T0 + 60 * min))).toBe(null)
      expect(decide(tab({ ...o, life: 'frozen' }), inUse(T0))).toBe('wake')
    })
  }
  it('fixada dorme se a opção estiver desligada', () => {
    const ctx = { ...away(T0 + 60 * min), settings: { ...s, pinnedExempt: false } }
    expect(decide(tab({ pinned: true }), ctx)).toBe('discard')
  })
  it('subdomínio da lista também vale', () => {
    const ctx = { ...inUse(T0 + 60 * min), settings: { ...s, neverSleep: ['google.com'] } }
    expect(decide(tab({ host: 'meet.google.com' }), ctx)).toBe(null)
  })
  it('modo descanso desligado: nada dorme e congeladas acordam', () => {
    const ctx = { ...away(T0 + 60 * min), settings: { ...s, enabled: false } }
    expect(decide(tab(), ctx)).toBe(null)
    expect(decide(tab({ life: 'frozen' }), ctx)).toBe('wake')
  })
})
