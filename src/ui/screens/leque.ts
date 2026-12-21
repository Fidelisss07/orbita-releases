// Geometria do leque da roda de abas (ficha 03), separada para poder testar.

export const MAX_RODA = 9

/**
 * Posição de cada cartão no leque, em % da janela, e rotação em graus. Com 7 cartões bate com a
 * ficha 03 (centros x 9…90%, y 80…70%, rotação −17…+17°); com menos, o leque fecha; com 9, aperta.
 */
export function posicaoLeque(i: number, n: number): { x: number; y: number; r: number } {
  if (n <= 1) return { x: 50, y: 70, r: 0 }
  const u = (i / (n - 1)) * 2 - 1
  const k = Math.min(1, (n - 1) / 6)
  const v = u * k
  return { x: 50 + 41 * v, y: 70 + 10 * v * v, r: 17 * v }
}

/** Primeiro índice visível para manter a aba atual no leque. */
export function offsetInicial(total: number, indiceAtual: number): number {
  if (total <= MAX_RODA) return 0
  return Math.max(0, Math.min(total - MAX_RODA, indiceAtual - Math.floor(MAX_RODA / 2)))
}
