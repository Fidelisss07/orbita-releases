import { describe, expect, it } from 'vitest'
import { MAX_RODA, offsetInicial, posicaoLeque } from '../src/ui/screens/leque'

describe('geometria do leque (ficha 03)', () => {
  it('com 7 cartões bate com as posições da ficha', () => {
    const p = Array.from({ length: 7 }, (_, i) => posicaoLeque(i, 7))
    expect(p[0].x).toBeCloseTo(9)
    expect(p[3]).toEqual({ x: 50, y: 70, r: 0 })
    expect(p[6].x).toBeCloseTo(91)
    expect(p[0].y).toBeCloseTo(80)
    expect(p[0].r).toBeCloseTo(-17)
    expect(p[6].r).toBeCloseTo(17)
  })
  it('é simétrico e vai da esquerda para a direita', () => {
    const p = Array.from({ length: MAX_RODA }, (_, i) => posicaoLeque(i, MAX_RODA))
    for (let i = 1; i < p.length; i++) expect(p[i].x).toBeGreaterThan(p[i - 1].x)
    expect(p[0].x - 50).toBeCloseTo(-(p[8].x - 50))
  })
  it('com poucas abas o leque fecha', () => {
    expect(posicaoLeque(0, 1)).toEqual({ x: 50, y: 70, r: 0 })
    expect(posicaoLeque(0, 3).x).toBeGreaterThan(posicaoLeque(0, 7).x)
  })
  it('centra a aba atual quando há mais de 9', () => {
    expect(offsetInicial(5, 3)).toBe(0)
    expect(offsetInicial(20, 0)).toBe(0)
    expect(offsetInicial(20, 10)).toBe(6)
    expect(offsetInicial(20, 19)).toBe(11)
  })
})
