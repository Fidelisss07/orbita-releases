// Lê os tempos de animação de tokens.css para o Framer Motion (que precisa de números).

const cache = new Map<string, number>()

/** Valor em segundos de uma variável de tempo (ex.: --a-roda-abre: 150ms → 0.15). */
export function tokenS(name: string, fallbackMs = 150): number {
  if (cache.has(name)) return cache.get(name)!
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  const ms = raw.endsWith('ms') ? parseFloat(raw) : raw.endsWith('s') ? parseFloat(raw) * 1000 : fallbackMs
  const s = (Number.isFinite(ms) ? ms : fallbackMs) / 1000
  cache.set(name, s)
  return s
}

/** Curva padrão (mesma de --a-ease). */
export const EASE: [number, number, number, number] = [0.2, 0.8, 0.2, 1]
