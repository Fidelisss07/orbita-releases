// Ordem de uso mais recente das abas (para o Ctrl+Tab).

/** Coloca o id no começo da lista (mais recente). */
export function touch(order: readonly number[], id: number): number[] {
  return [id, ...order.filter((x) => x !== id)]
}

export function removeId(order: readonly number[], id: number): number[] {
  return order.filter((x) => x !== id)
}

/** Garante que a lista tem exatamente os ids existentes, mantendo a ordem conhecida. */
export function reconcile(order: readonly number[], existing: readonly number[]): number[] {
  const set = new Set(existing)
  const kept = order.filter((x) => set.has(x))
  const missing = existing.filter((x) => !kept.includes(x))
  return [...kept, ...missing]
}

/** Avança a seleção do seletor, dando a volta. */
export function step(index: number, length: number, delta: number): number {
  if (length <= 0) return 0
  return (((index + delta) % length) + length) % length
}
