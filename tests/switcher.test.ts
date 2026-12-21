import { describe, expect, it } from 'vitest'
import { SwitcherMachine } from '../src/shared/switcherMachine'

describe('Ctrl+Tab', () => {
  it('troca rápida para a aba anterior sem mostrar o seletor', () => {
    const m = new SwitcherMachine()
    expect(m.tab([5, 3, 9], false)).toEqual({ type: 'schedule-show', delay: 200 })
    expect(m.release()).toEqual({ type: 'commit', id: 3, wasShown: false })
    expect(m.state).toBe('idle')
  })
  it('mostra depois de 200 ms e avança a cada Tab', () => {
    const m = new SwitcherMachine()
    m.tab([1, 2, 3, 4], false)
    expect(m.timeout()).toEqual({ type: 'show', order: [1, 2, 3, 4], index: 1 })
    expect(m.tab([], false)).toMatchObject({ type: 'update', index: 2 })
    expect(m.tab([], true)).toMatchObject({ type: 'update', index: 1 })
    expect(m.release()).toEqual({ type: 'commit', id: 2, wasShown: true })
  })
  it('segundo Tab rápido mostra na hora', () => {
    const m = new SwitcherMachine()
    m.tab([1, 2, 3], false)
    expect(m.tab([], false)).toEqual({ type: 'show', order: [1, 2, 3], index: 2 })
    expect(m.timeout()).toEqual({ type: 'none' })
  })
  it('Shift+Tab começa pela mais antiga', () => {
    const m = new SwitcherMachine()
    m.tab([1, 2, 3], true)
    expect(m.release()).toMatchObject({ id: 3 })
  })
  it('Esc cancela e clique escolhe', () => {
    const m = new SwitcherMachine()
    m.tab([1, 2], false)
    m.timeout()
    expect(m.cancel()).toEqual({ type: 'cancel', wasShown: true })
    m.tab([1, 2, 3], false)
    expect(m.pick(3)).toEqual({ type: 'commit', id: 3, wasShown: false })
  })
  it('ignora com uma aba só e trata aba fechada', () => {
    const m = new SwitcherMachine()
    expect(m.tab([1], false)).toEqual({ type: 'none' })
    m.tab([1, 2, 3], false)
    m.timeout()
    expect(m.removeTab(2)).toEqual({ type: 'update', order: [1, 3], index: 1 })
  })
})
