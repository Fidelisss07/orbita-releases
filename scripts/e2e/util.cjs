// Utilitários dos roteiros e2e (rodam dentro do processo principal do Electron).
const { execFileSync } = require('node:child_process')
const path = require('node:path')

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

/** Captura a tela inteira do Xvfb (inclui todas as views empilhadas). */
function shot(name) {
  const dir = process.env.ORBITA_SHOT_DIR
  if (!dir) return
  try { execFileSync('import', ['-window', 'root', path.join(dir, name + '.png')]) } catch (e) { console.log('[e2e] screenshot falhou', e.message) }
}

async function waitFor(fn, ms = 20000) {
  const end = Date.now() + ms
  while (Date.now() < end) { if (await fn()) return true; await wait(200) }
  return false
}

function log(obj) { console.log('[e2e] ' + (typeof obj === 'string' ? obj : JSON.stringify(obj))) }

module.exports = { wait, shot, waitFor, log }
