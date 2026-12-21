// Barra fixa estilo navegador comum: abas + endereço sempre à vista, página abaixo.
const { execFileSync } = require('node:child_process')
const { wait, waitFor, shot, log } = require('./util.cjs')
const { start } = require('./server.cjs')
const xdo = (...a) => execFileSync('xdotool', a)

exports.run = async ({ browser }) => {
  const { tabs, settings, db } = browser
  settings.set('onboardingDone', true)
  browser.hideOverlay('onboarding')
  const { srv, base } = await start(0)
  db.addVisit('https://github.com/electron/electron', 'GitHub - electron/electron', Date.now() - 3600e3)
  db.addBookmark('GitHub', 'https://github.com/', null)
  const ok = (cond, name) => log((cond ? 'ok ' : 'FALHOU ') + name)

  browser.go(`${base}/site?t=Orbita%20Tech`)
  await waitFor(() => !tabs.active.loading, 10000)
  for (const t of ['Documentação', 'Notícias do dia', 'Um título bem comprido para ver o corte com reticências']) {
    browser.run({ type: 'newTab' })
    await wait(300)
    browser.go(`${base}/site?t=${encodeURIComponent(t)}`)
    await waitFor(() => !tabs.active.loading, 10000)
  }
  await wait(1200)
  const st = browser.state()
  ok(st.fixedBar === true, 'barra fixa por padrão')
  ok(browser.overlay.has('topbar'), 'barra visível sem mexer o mouse')
  const b = tabs.active.view.getBounds()
  ok(b.y === 86, `página começa abaixo da barra (y=${b.y})`)
  const dom = await browser.overlay.wc.executeJavaScript(`({ abas: document.querySelectorAll('.nb-aba').length, endereco: !!document.querySelector('.nb-endereco'), h: document.querySelector('.nb')?.getBoundingClientRect().height })`)
  ok(dom.abas === 4 && dom.endereco, `abas na fileira (${dom.abas}) e campo de endereço`)
  log(dom)
  shot('b1-barra')

  // clicar numa aba troca de aba
  const first = tabs.tabs[0].id
  const r = await browser.overlay.wc.executeJavaScript(`JSON.parse(JSON.stringify(document.querySelectorAll('.nb-aba')[0].getBoundingClientRect()))`)
  const wb = browser.win.getContentBounds()
  xdo('mousemove', String(Math.round(wb.x + r.x + r.width / 2)), String(Math.round(wb.y + r.y + r.height / 2)))
  xdo('click', '1')
  await wait(600)
  ok(tabs.active.id === first, 'clique na aba troca de aba')

  // endereço dentro da barra
  browser.openOmnibox()
  await wait(400)
  xdo('key', 'ctrl+a')
  xdo('type', '--delay', '30', 'git')
  await wait(900)
  const om = await browser.overlay.wc.executeJavaScript(`({ campo: !!document.querySelector('.omni-inline-campo'), itens: document.querySelectorAll('.omni-inline-lista li').length, painel: !!document.querySelector('.t07-painel, .t07-overlay') })`)
  ok(om.campo && om.itens > 0 && !om.painel, `endereço dentro da barra com sugestões (${om.itens})`)
  shot('b2-endereco')
  xdo('key', 'Escape')
  await wait(400)
  ok(!browser.overlay.has('omnibox') && browser.overlay.has('topbar'), 'Esc fecha só o endereço, barra continua')

  // configurações
  browser.go('orbita://configuracoes/')
  await waitFor(() => tabs.active.url.startsWith('orbita://configuracoes') && !tabs.active.loading, 10000)
  await wait(1000)
  shot('b3-config')

  // opção de esconder
  settings.set('topbar.autoHide', true)
  browser.layout()
  await wait(500)
  ok(tabs.active.view.getBounds().y === 0 && !browser.overlay.has('topbar'), 'opção "esconder" devolve a tela cheia')
  shot('b4-escondida')
  settings.set('topbar.autoHide', false)
  browser.layout()
  await wait(500)
  ok(tabs.active.view.getBounds().y === 86 && browser.overlay.has('topbar'), 'desligar a opção traz a barra de volta')

  const pagina = async (url, nome) => {
    browser.go(url)
    await waitFor(() => tabs.active.url.startsWith(url) && !tabs.active.loading, 10000)
    await wait(900)
    shot(nome)
  }
  await pagina('orbita://historico/', 'b6-historico')
  await pagina('orbita://favoritos/', 'b7-favoritos')
  await pagina('orbita://downloads/', 'b8-downloads')
  await pagina('orbita://newtab/', 'b9-novaaba')
  await pagina('orbita://configuracoes/', 'b3-config')

  // janela pequena
  browser.win.setContentSize(900, 600)
  await wait(800)
  shot('b5-pequena')
  await pagina('orbita://historico/', 'b5-pequena-historico')
  browser.win.setContentSize(1280, 800)
  srv.close()
  log('fim')
}
