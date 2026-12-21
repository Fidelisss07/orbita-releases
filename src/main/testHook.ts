import { app } from 'electron'
import { createRequire } from 'node:module'
import path from 'node:path'

/**
 * Gancho de testes de ponta a ponta. Só funciona fora do app empacotado e só
 * quando a variável ORBITA_TEST_SCRIPT aponta para um roteiro em scripts/e2e.
 */
export function runTestHook(ctx: Record<string, unknown>): void {
  const script = process.env.ORBITA_TEST_SCRIPT
  if (!script || app.isPackaged) return
  const req = createRequire(import.meta.url)
  const mod = req(path.resolve(script))
  Promise.resolve(mod.run({ app, ...ctx }))
    .then(() => app.exit(0))
    .catch((err: unknown) => {
      console.error('[e2e] FALHOU', err)
      app.exit(1)
    })
}
