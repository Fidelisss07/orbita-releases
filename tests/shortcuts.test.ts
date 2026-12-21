import { describe, expect, it } from 'vitest'
import { matchShortcut, type KeyInput } from '../src/shared/shortcuts'

const k = (key: string, code: string, mods: Partial<KeyInput> = {}, type = 'keyDown'): KeyInput => ({
  type, key, code, control: false, shift: false, alt: false, meta: false, ...mods
})

describe('atalhos', () => {
  it('cobre a tabela do plano', () => {
    expect(matchShortcut(k('t', 'KeyT', { control: true }))).toEqual({ type: 'newTab' })
    expect(matchShortcut(k('w', 'KeyW', { control: true }))).toEqual({ type: 'closeTab' })
    expect(matchShortcut(k('T', 'KeyT', { control: true, shift: true }))).toEqual({ type: 'reopenTab' })
    expect(matchShortcut(k('l', 'KeyL', { control: true }))).toEqual({ type: 'omnibox' })
    expect(matchShortcut(k('f', 'KeyF', { control: true }))).toEqual({ type: 'find' })
    expect(matchShortcut(k('e', 'KeyE', { control: true }))).toEqual({ type: 'dock' })
    expect(matchShortcut(k('h', 'KeyH', { control: true }))).toEqual({ type: 'history' })
    expect(matchShortcut(k('j', 'KeyJ', { control: true }))).toEqual({ type: 'downloads' })
    expect(matchShortcut(k('d', 'KeyD', { control: true }))).toEqual({ type: 'bookmark' })
    expect(matchShortcut(k('N', 'KeyN', { control: true, shift: true }))).toEqual({ type: 'incognito' })
    expect(matchShortcut(k('1', 'Digit1', { control: true }))).toEqual({ type: 'goToTab', index: 0 })
    expect(matchShortcut(k('8', 'Digit8', { control: true }))).toEqual({ type: 'goToTab', index: 7 })
    expect(matchShortcut(k('9', 'Digit9', { control: true }))).toEqual({ type: 'goToTab', index: -1 })
    expect(matchShortcut(k('=', 'Equal', { control: true }))).toEqual({ type: 'zoom', delta: 1 })
    expect(matchShortcut(k('+', 'NumpadAdd', { control: true }))).toEqual({ type: 'zoom', delta: 1 })
    expect(matchShortcut(k('-', 'Minus', { control: true }))).toEqual({ type: 'zoom', delta: -1 })
    expect(matchShortcut(k('0', 'Digit0', { control: true }))).toEqual({ type: 'zoom', delta: 0 })
    expect(matchShortcut(k('F11', 'F11'))).toEqual({ type: 'fullscreen' })
    expect(matchShortcut(k('F12', 'F12'))).toEqual({ type: 'devtools' })
  })
  it('Ctrl+Tab e soltura do Ctrl', () => {
    expect(matchShortcut(k('Tab', 'Tab', { control: true }))).toEqual({ type: 'switcher', shift: false })
    expect(matchShortcut(k('Tab', 'Tab', { control: true, shift: true }))).toEqual({ type: 'switcher', shift: true })
    expect(matchShortcut(k('Control', 'ControlLeft', {}, 'keyUp'))).toEqual({ type: 'switcherRelease' })
  })
  it('não captura teclas comuns', () => {
    expect(matchShortcut(k('t', 'KeyT'))).toBeNull()
    expect(matchShortcut(k('Tab', 'Tab'))).toBeNull()
    expect(matchShortcut(k('a', 'KeyA', { control: true }))).toBeNull()
    expect(matchShortcut(k('c', 'KeyC', { control: true }))).toBeNull()
    expect(matchShortcut(k('t', 'KeyT', { control: true, alt: true }))).toBeNull()
  })
  it('funciona em layout diferente pelo código físico', () => {
    expect(matchShortcut(k('ŧ', 'KeyT', { control: true }))).toEqual({ type: 'newTab' })
  })
})
