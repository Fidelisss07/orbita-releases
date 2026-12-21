// Mesma medição no Chromium sem extensões (o desta máquina): uma janela com as 10 abas.
// Uso: xvfb-run node scripts/measure/chromium.cjs
const { spawn, execFileSync } = require('node:child_process')
const os = require('node:os')
const fs = require('node:fs')
const path = require('node:path')
const sites = require('./sites.cjs')
const { pssMB, cpuPercent } = require('./mem.cjs')

const WAIT_OPEN = Number(process.env.MEASURE_OPEN_MS || 120000)
const WAIT_HIDDEN = Number(process.env.MEASURE_HIDDEN_MS || 330000)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const log = (o) => console.log('[medida] ' + JSON.stringify(o))

function evaluate(wsUrl, expression) {
  return new Promise((resolve) => {
    const ws = new WebSocket(wsUrl)
    const t = setTimeout(() => (ws.close(), resolve('?')), 5000)
    ws.onopen = () => ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression, returnByValue: true } }))
    ws.onmessage = (m) => {
      const r = JSON.parse(m.data)
      if (r.id !== 1) return
      clearTimeout(t)
      ws.close()
      resolve(r.result?.result?.value ?? '?')
    }
    ws.onerror = () => (clearTimeout(t), resolve('?'))
  })
}

;(async () => {
  const exe = process.env.CHROMIUM || '/opt/pw-browsers/chromium'
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'chromium-medida-'))
  const proc = spawn(
    exe,
    ['--no-sandbox', '--no-first-run', '--no-default-browser-check', '--disable-extensions', `--user-data-dir=${profile}`, '--remote-debugging-port=9333', '--window-size=1440,900', ...sites],
    { stdio: 'ignore' }
  )
  const pid = proc.pid
  await wait(20000) // tempo para as abas carregarem, como no Orbita
  // CDP cru, só para ler a visibilidade (o Playwright emula foco e deixaria todas as abas "visíveis").
  const version = (await (await fetch('http://127.0.0.1:9333/json/version')).json()).Browser
  const vis = async () => {
    const targets = (await (await fetch('http://127.0.0.1:9333/json')).json()).filter((t) => t.type === 'page')
    return Promise.all(targets.map((t) => evaluate(t.webSocketDebuggerUrl, 'document.visibilityState')))
  }
  log({ navegador: version, visibilidade: await vis() })
  await wait(WAIT_OPEN)
  log({ fase: 'aberto 2 min', memMB: pssMB(pid), cpu: await cpuPercent(pid, 10000) })
  // "Minimizar": sem gerenciador de janelas no Xvfb, a janela é tirada da tela (unmap), como o hide() do Orbita.
  const wins = execFileSync('xdotool', ['search', '--onlyvisible', '--class', 'chromium']).toString().trim().split('\n')
  for (const w of wins) execFileSync('xdotool', ['windowunmap', w])
  await wait(3000)
  log({ visibilidadeOculto: await vis() })
  await wait(WAIT_HIDDEN - 3000)
  log({ fase: 'oculto 5 min', memMB: pssMB(pid), cpu: await cpuPercent(pid, 30000) })
  proc.kill()
  process.exit(0)
})()
