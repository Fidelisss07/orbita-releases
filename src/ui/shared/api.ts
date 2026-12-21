// Ponte tipada para o processo principal (exposta pelo preload).

interface OrbitaBridge {
  invoke(channel: string, payload?: unknown): Promise<unknown>
  on(event: string, cb: (data: unknown) => void): () => void
}

declare global {
  interface Window {
    orbita?: OrbitaBridge
  }
}

export function invoke<T = unknown>(channel: string, payload?: unknown): Promise<T> {
  if (!window.orbita) return Promise.reject(new Error('ponte indisponível'))
  return window.orbita.invoke(channel, payload) as Promise<T>
}

export function on<T = unknown>(event: string, cb: (data: T) => void): () => void {
  return window.orbita ? window.orbita.on(event, cb as (d: unknown) => void) : () => undefined
}

export function hexToRgb(hex: string): string {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex)
  if (!m) return '34, 229, 255'
  return `${parseInt(m[1], 16)}, ${parseInt(m[2], 16)}, ${parseInt(m[3], 16)}`
}

export function applyAccent(hex: string): void {
  document.documentElement.style.setProperty('--accent', hex)
  document.documentElement.style.setProperty('--accent-rgb', hexToRgb(hex))
  // telas novas (src/styles/tokens.css)
  document.documentElement.style.setProperty('--c-acento', hex)
  document.documentElement.style.setProperty('--c-acento-rgb', hexToRgb(hex))
}

export function thumbUrl(id: number, version: number): string {
  return version ? `orbita://thumb/${id}?v=${version}` : ''
}

export function formatBytes(n: number): string {
  if (!n) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  let i = 0
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024
    i++
  }
  return `${n.toLocaleString('pt-BR', { maximumFractionDigits: i ? 1 : 0 })} ${units[i]}`
}
