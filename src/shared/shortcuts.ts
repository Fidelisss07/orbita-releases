// Tabela de atalhos do navegador. Lógica pura: recebe a tecla, devolve a ação.

export interface KeyInput {
  type: string // 'keyDown' | 'keyUp' | ...
  key: string
  code: string
  control: boolean
  shift: boolean
  alt: boolean
  meta: boolean
}

export type Action =
  | { type: 'newTab' }
  | { type: 'closeTab' }
  | { type: 'reopenTab' }
  | { type: 'omnibox' }
  | { type: 'find' }
  | { type: 'dock' }
  | { type: 'history' }
  | { type: 'downloads' }
  | { type: 'bookmark' }
  | { type: 'incognito' }
  | { type: 'goToTab'; index: number } // -1 = última
  | { type: 'zoom'; delta: 1 | -1 | 0 }
  | { type: 'fullscreen' }
  | { type: 'devtools' }
  | { type: 'reload'; hard: boolean }
  | { type: 'back' }
  | { type: 'forward' }
  | { type: 'nextTab'; delta: 1 | -1 }
  | { type: 'switcher'; shift: boolean }
  | { type: 'switcherRelease' }
  | { type: 'escape' }
  | { type: 'print' }
  | { type: 'settings' }

function letter(input: KeyInput): string {
  if (/^Key[A-Z]$/.test(input.code)) return input.code.slice(3).toLowerCase()
  return input.key.length === 1 ? input.key.toLowerCase() : input.key
}

export function matchShortcut(input: KeyInput): Action | null {
  if (input.type === 'keyUp') {
    if (input.key === 'Control' || input.code === 'ControlLeft' || input.code === 'ControlRight') return { type: 'switcherRelease' }
    return null
  }
  if (input.type !== 'keyDown' && input.type !== 'rawKeyDown') return null

  const ctrl = input.control || input.meta
  const { shift, alt } = input
  const k = letter(input)

  if (ctrl && input.key === 'Tab') return { type: 'switcher', shift }
  if (input.key === 'F11' && !ctrl && !alt) return { type: 'fullscreen' }
  if (input.key === 'F12' || (ctrl && shift && k === 'i')) return { type: 'devtools' }
  if (input.key === 'F5') return { type: 'reload', hard: ctrl || shift }
  if (input.key === 'Escape' && !alt && !shift) return { type: 'escape' }
  if (alt && !ctrl && input.key === 'ArrowLeft') return { type: 'back' }
  if (alt && !ctrl && input.key === 'ArrowRight') return { type: 'forward' }
  if (input.key === 'BrowserBack') return { type: 'back' }
  if (input.key === 'BrowserForward') return { type: 'forward' }

  if (!ctrl || alt) return null

  if (input.key === 'PageDown') return { type: 'nextTab', delta: 1 }
  if (input.key === 'PageUp') return { type: 'nextTab', delta: -1 }

  // Zoom: Ctrl + "+"/"=", Ctrl + "-", Ctrl + 0 (inclui teclado numérico).
  if (input.key === '+' || input.key === '=' || input.code === 'NumpadAdd' || input.code === 'Equal') return { type: 'zoom', delta: 1 }
  if (input.key === '-' || input.key === '_' || input.code === 'NumpadSubtract' || input.code === 'Minus') return { type: 'zoom', delta: -1 }
  if (!shift && (input.code === 'Digit0' || input.code === 'Numpad0')) return { type: 'zoom', delta: 0 }

  const digit = /^(?:Digit|Numpad)([1-9])$/.exec(input.code)
  if (digit && !shift) {
    const n = Number(digit[1])
    return { type: 'goToTab', index: n === 9 ? -1 : n - 1 }
  }

  if (shift) {
    if (k === 't') return { type: 'reopenTab' }
    if (k === 'n') return { type: 'incognito' }
    if (k === 'r') return { type: 'reload', hard: true }
    return null
  }

  switch (k) {
    case 't':
      return { type: 'newTab' }
    case 'w':
    case 'F4':
      return { type: 'closeTab' }
    case 'l':
      return { type: 'omnibox' }
    case 'f':
      return { type: 'find' }
    case 'e':
      return { type: 'dock' }
    case 'h':
      return { type: 'history' }
    case 'j':
      return { type: 'downloads' }
    case 'd':
      return { type: 'bookmark' }
    case 'r':
      return { type: 'reload', hard: false }
    case 'p':
      return { type: 'print' }
    case ',':
      return { type: 'settings' }
  }
  return null
}
