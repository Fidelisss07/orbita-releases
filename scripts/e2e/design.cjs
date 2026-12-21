// Capturas das telas que têm imagem de design (07–10) e das demais páginas internas.
const { execFileSync } = require('node:child_process')
const { wait, waitFor, shot, log } = require('./util.cjs')
const { start } = require('./server.cjs')
const xdo = (...a) => execFileSync('xdotool', a)

exports.run = async ({ browser }) => {
  const { tabs, settings, db } = browser
  settings.set('onboardingDone', true)
  browser.hideOverlay('onboarding')
  const { srv, base } = await start(0)
  const now = Date.now()
  const day = 86400000
  const visits = [
    ['https://www.youtube.com/', 'YouTube', 0.1],
    ['https://github.com/electron/electron', 'GitHub - electron/electron', 0.2],
    ['https://www.figma.com/', 'Figma', 0.4],
    ['https://www.notion.so/', 'Notion – Seu espaço de trabalho', 0.6],
    ['https://chat.openai.com/', 'ChatGPT', 1.1],
    ['https://www.google.com/search?q=orbita', 'orbita - Pesquisa', 1.3],
    ['https://pt.wikipedia.org/wiki/Electron_(software)', 'Electron (software) – Wikipédia', 1.6],
    ['https://www.netflix.com/browse', 'Netflix', 3.2]
  ]
  for (const [u, t, d] of visits) db.addVisit(u, t, now - d * day)
  db.addBookmark('GitHub', 'https://github.com/', null)

  // downloads: um concluído, um com erro, um em andamento
  browser.go(`${base}/download`)
  await waitFor(() => !tabs.active.loading, 10000)
  tabs.active.wc.downloadURL(`${base}/file.bin`)
  await wait(1500)
  tabs.active.wc.downloadURL(`${base}/lento.zip`)
  await wait(4000)

  const page = async (url, name) => {
    browser.go(url)
    await waitFor(() => tabs.active.url.startsWith(url) && !tabs.active.loading, 10000)
    await wait(1200)
    shot(name)
  }
  await page('orbita://historico/', 'd-historico')
  await page('orbita://downloads/', 'd-downloads')
  await page('orbita://favoritos/', 'd-favoritos')
  for (const s of ['geral', 'privacidade', 'desempenho', 'avancado', 'sobre']) await page(`orbita://configuracoes/#${s}`, `d-config-${s}`)
  await page('orbita://uso/', 'd-uso')
  await page('orbita://newtab/', 'd-novaaba')

  browser.openOmnibox()
  await wait(400)
  xdo('type', '--delay', '30', 'git')
  await wait(900)
  shot('d-omnibox')
  if (process.env.DBG) log(await browser.overlay.wc.executeJavaScript(`[...document.querySelectorAll('.t07-fav, .t07-rotulo')].map(e => e.tagName + ' ' + e.className + ' ' + JSON.stringify(e.getBoundingClientRect()) + ' ' + (e.src||'').slice(0,80))`))
  browser.hideOverlay('omnibox')

  browser.run({ type: 'incognito' })
  await wait(1800)
  shot('d-anonima')
  srv.close()
  log('ok')
}
