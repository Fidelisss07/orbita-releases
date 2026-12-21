import { describe, expect, it } from 'vitest'
import { addProfile, parseProfiles, profileDir, validProfileName } from '../src/shared/profiles'

describe('perfis', () => {
  it('valida nomes', () => {
    expect(validProfileName('Trabalho')).toBe(true)
    expect(validProfileName('Faculdade 2')).toBe(true)
    expect(validProfileName('Ação')).toBe(true)
    expect(validProfileName('../x')).toBe(false)
    expect(validProfileName(' a')).toBe(false)
    expect(validProfileName('')).toBe(false)
    expect(validProfileName('a'.repeat(40))).toBe(false)
  })
  it('pasta do perfil', () => {
    expect(profileDir('Pessoal')).toBe(null)
    expect(profileDir('Ação Social')).toBe('acao-social')
  })
  it('lê arquivo quebrado com segurança', () => {
    expect(parseProfiles(null)).toEqual({ list: ['Pessoal'], current: 'Pessoal' })
    expect(parseProfiles({ list: ['Trabalho', '../x'], current: 'Outro' })).toEqual({ list: ['Pessoal', 'Trabalho'], current: 'Pessoal' })
  })
  it('não deixa repetir', () => {
    const f = addProfile(parseProfiles(null), 'Trabalho')
    expect(f.list).toEqual(['Pessoal', 'Trabalho'])
    expect(() => addProfile(f, 'trabalho')).toThrow()
    expect(() => addProfile(f, 'Trabalho!')).toThrow()
  })
})
