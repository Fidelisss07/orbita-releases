// Medição do Orbita com as 10 abas (roda dentro do app pelo gancho de teste).
const sites = require('./sites.cjs')
const { pssMB, cpuPercent } = require('./mem.cjs')
const { wait, waitFor, log } = require('../e2e/util.cjs')

const WAIT_OPEN = Number(process.env.MEASURE_OPEN_MS || 120000)
const WAIT_HIDDEN = Number(process.env.MEASURE_HIDDEN_MS || 330000)

exports.run = async ({ browser, features }) => {
  const { tabs, settings, win } = browser
  settings.set('onboardingDone', true)
  await waitFor(() => features.adblock.stats().ready, 120000)
  log({ adblock: features.adblock.stats() })
  browser.go(sites[0])
  for (const s of sites.slice(1)) {
    browser.go(s, true)
    await wait(1500)
  }
  await waitFor(() => tabs.tabs.every((t) => !t.loading), 60000)
  log({ abas: tabs.tabs.map((t) => ({ t: t.title.slice(0, 40), bloqueados: t.blocked })) })
  await wait(WAIT_OPEN)
  const open = { memMB: pssMB(process.pid), cpu: await cpuPercent(process.pid, 10000), tabs: features.metrics.snapshot().tabs }
  log({ fase: 'aberto 2 min', ...open, bloqueadosHoje: browser.stats.blockedToday() })

  win.hide() // equivale a minimizar (sob Xvfb sem gerenciador de janelas não há minimizar)
  await wait(WAIT_HIDDEN)
  const hidden = { memMB: pssMB(process.pid), cpu: await cpuPercent(process.pid, 30000), tabs: features.metrics.snapshot().tabs }
  log({ fase: 'oculto 5 min', ...hidden })

  const t0 = Date.now()
  win.show()
  await tabs.active.wc.executeJavaScript('1')
  log({ fase: 'volta', abaAtivaRespondeuEmMs: Date.now() - t0 })
}
