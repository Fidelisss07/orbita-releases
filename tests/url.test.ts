import { describe, expect, it } from 'vitest'
import { classifyUrl, displayUrl, hostMatches, parseInput } from '../src/shared/url'

describe('parseInput', () => {
  it('reconhece domínios sem esquema', () => {
    expect(parseInput('example.com')).toEqual({ kind: 'url', url: 'https://example.com/' })
    expect(parseInput('github.com/foo/bar?x=1')).toEqual({ kind: 'url', url: 'https://github.com/foo/bar?x=1' })
    expect(parseInput('sub.dominio.com.br')).toMatchObject({ kind: 'url', url: 'https://sub.dominio.com.br/' })
  })
  it('usa http para localhost e IPs', () => {
    expect(parseInput('localhost:3000')).toEqual({ kind: 'url', url: 'http://localhost:3000/' })
    expect(parseInput('192.168.0.1')).toEqual({ kind: 'url', url: 'http://192.168.0.1/' })
  })
  it('mantém URLs completas', () => {
    expect(parseInput('http://example.com/a')).toEqual({ kind: 'url', url: 'http://example.com/a' })
    expect(parseInput('orbita://newtab')).toMatchObject({ kind: 'url' })
  })
  it('vira busca quando não parece endereço', () => {
    expect(parseInput('como funciona congelar abas')).toMatchObject({ kind: 'search', url: 'https://duckduckgo.com/?q=como%20funciona%20congelar%20abas' })
    expect(parseInput('electron')).toMatchObject({ kind: 'search' })
    expect(parseInput('arquivo.exe1')).toMatchObject({ kind: 'search' })
    expect(parseInput('1.5')).toMatchObject({ kind: 'search' })
  })
  it('respeita o motor de busca escolhido', () => {
    expect(parseInput('gatos', 'google')).toMatchObject({ url: 'https://www.google.com/search?q=gatos' })
  })
  it('bloqueia esquemas perigosos', () => {
    expect(parseInput('javascript:alert(1)').kind).toBe('blocked')
    expect(parseInput('JavaScript:alert(1)').kind).toBe('blocked')
    expect(parseInput('file:///C:/Windows').kind).toBe('blocked')
    expect(parseInput('data:text/html,oi').kind).toBe('blocked')
    expect(parseInput('ftp://x.com').kind).toBe('blocked')
  })
  it('trata mailto e tel como externos', () => {
    expect(parseInput('mailto:a@b.com').kind).toBe('external')
    expect(parseInput('tel:+5511999999999').kind).toBe('external')
  })
  it('ignora texto vazio', () => {
    expect(parseInput('   ').kind).toBe('empty')
  })
})

describe('classifyUrl', () => {
  it('classifica esquemas', () => {
    expect(classifyUrl('https://a.com')).toBe('allowed')
    expect(classifyUrl('orbita://history')).toBe('allowed')
    expect(classifyUrl('mailto:a@b.com')).toBe('external')
    expect(classifyUrl('file:///etc/passwd')).toBe('blocked')
    expect(classifyUrl('javascript:void(0)')).toBe('blocked')
    expect(classifyUrl('nada')).toBe('blocked')
  })
})

describe('displayUrl e hostMatches', () => {
  it('encurta para exibir', () => {
    expect(displayUrl('https://www.orbita.dev/')).toBe('orbita.dev')
    expect(displayUrl('https://orbita.dev/blog/leveza')).toBe('orbita.dev/blog/leveza')
    expect(displayUrl('orbita://newtab/')).toBe('')
    expect(displayUrl('https://pt.wikipedia.org/wiki/S%C3%A3o_Paulo')).toBe('pt.wikipedia.org/wiki/São_Paulo')
    expect(displayUrl('https://x.com/a%2Fb?q=um%20dois')).toBe('x.com/a%2Fb?q=um dois')
    expect(displayUrl('https://x.com/%E2%80%AEtxt')).toBe('x.com/%E2%80%AEtxt')
    expect(displayUrl('https://x.com/%E0%A4%A')).toBe('x.com/%E0%A4%A')
  })
  it('compara hosts com subdomínios', () => {
    expect(hostMatches('web.whatsapp.com', 'web.whatsapp.com')).toBe(true)
    expect(hostMatches('web.whatsapp.com', 'whatsapp.com')).toBe(true)
    expect(hostMatches('evilwhatsapp.com', 'whatsapp.com')).toBe(false)
    expect(hostMatches('meet.google.com', 'https://meet.google.com/')).toBe(true)
  })
})
