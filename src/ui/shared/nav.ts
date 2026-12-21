import { invoke } from './api'

/** Abre um endereço ou pesquisa (o processo principal valida antes de navegar). */
export function open(url: string, newTab = false): void {
  void invoke('nav:go', { input: url, newTab })
}
