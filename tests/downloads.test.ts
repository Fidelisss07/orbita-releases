import path from 'node:path'
import { describe, expect, it, vi } from 'vitest'

vi.mock('electron', () => ({ app: {}, shell: {} }))
const { uniquePath } = await import('../src/main/downloads')

describe('nome do download', () => {
  it('não sobrescreve arquivo existente', () => {
    const taken = new Set([path.join('/d', 'a.pdf'), path.join('/d', 'a (1).pdf')])
    expect(uniquePath('/d', 'a.pdf', (p) => taken.has(p))).toBe(path.join('/d', 'a (2).pdf'))
    expect(uniquePath('/d', 'b.zip', () => false)).toBe(path.join('/d', 'b.zip'))
  })
  it('limpa caracteres proibidos no Windows', () => {
    expect(uniquePath('/d', 'a<b>:c?.txt', () => false)).toBe(path.join('/d', 'a_b__c_.txt'))
    expect(uniquePath('/d', '..\\..\\x.exe', () => false)).toBe(path.join('/d', '__.._x.exe'))
  })
})
