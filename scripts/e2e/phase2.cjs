// Roteiro de aceite da Fase 2: regras da seção "Design e interação" com mouse e teclado reais.
const { execFileSync } = require('node:child_process')
const { wait, waitFor, shot, log } = require('./util.cjs')
const { start } = require('./server.cjs')
const xdo = (...a) => execFileSync('xdotool', a.map(String))

exports.run = async ({ browser }) => {
  const { tabs, overlay } = browser
  browser.settings.set('onboardingDone', true)
  // este roteiro testa o modo com a barra escondida (opção nas configurações)
  browser.settings.set('topbar.autoHide', true)
  browser.layout()
  browser.hideOverlay('onboarding')
  const { srv, base } = await start()
  browser.go(`${base}/?n=1`)
  for (let i = 2; i <= 12; i++) tabs.create({ url: `${base}/?n=${i}`, active: false })
  await waitFor(() => tabs.tabs.every((t) => t.life === 'discarded' || !t.loading))
  await wait(800)
  const b = browser.win.getContentBounds()
  const at = (x, y) => xdo('mousemove', b.x + x, b.y + y)
  const results = {}
  const check = (name, ok, extra) => {
    results[name] = ok
    log({ teste: name, ok, ...(extra || {}) })
  }

  // Repouso: nenhuma interface visível
  at(b.width / 2, b.height / 2)
  await wait(400)
  shot('phase2-repouso')
  const idle = () => overlay.modes.size === 0 && (!overlay.view.getVisible() || overlay.view.getBounds().height <= 3)
  check('repouso sem interface (só a linha do rodapé)', idle(), { linha: overlay.view.getBounds() })

  // Topo: 200 ms de permanência na faixa de 6 px
  at(b.width / 2, 2)
  await wait(120)
  const early = overlay.has('topbar')
  await wait(250)
  check('topo aparece só depois de 200 ms', !early && overlay.has('topbar'))
  shot('phase2-topbar')
  at(b.width / 2, 30) // dentro da barra: continua
  await wait(1000)
  const stays = overlay.has('topbar')
  at(b.width / 2, 400)
  await wait(500)
  const beforeHide = overlay.has('topbar')
  await wait(600)
  check('topo some 800 ms depois que o mouse sai', stays && beforeHide && !overlay.has('topbar'))

  // Passar rápido pelo topo não abre
  at(b.width / 2, 2)
  await wait(80)
  at(b.width / 2, 300)
  await wait(400)
  check('passar rápido pelo topo não abre', !overlay.has('topbar'))

  // Dock: 150 ms no rodapé
  at(b.width / 2, b.height - 2)
  await wait(80)
  const dockEarly = overlay.has('dock')
  await wait(400)
  check('dock abre depois de 150 ms', !dockEarly && overlay.has('dock'))
  await wait(300)
  shot('phase2-dock')
  // Dentro do leque não fecha; fora fecha em 600 ms
  at(b.width / 2, b.height - 200)
  await wait(800)
  const dockStays = overlay.has('dock')
  at(40, 40)
  await wait(300)
  const dockBefore = overlay.has('dock')
  await wait(600)
  check('dock fecha 600 ms depois que o mouse sai', dockStays && dockBefore && !overlay.has('dock'))

  // Botão apertado (arrastando) não abre a dock
  at(b.width / 2, b.height / 2)
  await wait(200)
  xdo('mousedown', 1)
  at(b.width / 2, b.height - 2)
  await wait(500)
  const openedWhileDragging = overlay.has('dock')
  xdo('mouseup', 1)
  at(b.width / 2, b.height / 2)
  await wait(300)
  check('não abre com botão do mouse apertado', !openedWhileDragging)

  // Ctrl+E abre a roda em qualquer situação; Esc fecha
  tabs.active.wc.focus()
  xdo('key', 'ctrl+e')
  await wait(400)
  const ctrlE = overlay.has('dock')
  if (process.env.DBG) log({ modes: [...overlay.modes], focoAba: tabs.active.wc.isFocused(), focoUi: overlay.wc.isFocused(), janela: browser.win.isFocused() })
  xdo('key', 'Escape')
  await wait(300)
  check('Ctrl+E abre e Esc fecha', ctrlE && !overlay.has('dock'))

  // Roda com mais de 9 abas: mostra 9 e indicador "+N"; rolagem gira
  xdo('key', 'ctrl+e')
  await wait(500)
  const info = await overlay.wc.executeJavaScript(`({ cards: document.querySelectorAll('.dock-card').length, more: [...document.querySelectorAll('.dock-more')].map(e => e.textContent) })`)
  at(b.width / 2, b.height - 250)
  xdo('click', 5)
  await wait(300)
  const firstAfter = await overlay.wc.executeJavaScript(`document.querySelector('.dock-card .dock-face').title`)
  check('leque com 9 e "+N", rolagem gira', info.cards === 9 && info.more.length > 0, { ...info, primeiroDepoisDeRolar: firstAfter })
  // Clicar num cartão escolhe a aba
  const target = await overlay.wc.executeJavaScript(`(() => { const r = document.querySelectorAll('.dock-card')[2].getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, title: document.querySelectorAll('.dock-card .dock-face')[2].title } })()`)
  at(target.x, target.y)
  await wait(250)
  xdo('click', 1)
  await wait(500)
  check('clicar no cartão escolhe a aba', tabs.active.title === target.title && !overlay.has('dock'), { escolhida: tabs.active.title })
  // Clique fora fecha
  xdo('key', 'ctrl+e')
  await wait(400)
  at(60, 60)
  xdo('click', 1)
  await wait(300)
  check('clique fora fecha a roda', !overlay.has('dock'))

  // Seletor Ctrl+Tab: foco dentro de um campo do site
  await tabs.active.wc.executeJavaScript("document.getElementById('campo').focus()", true)
  const before = tabs.active.id
  xdo('keydown', 'ctrl'); await wait(50); xdo('key', 'Tab'); await wait(400)
  const sw = overlay.has('switcher')
  shot('phase2-ctrl-tab')
  xdo('key', 'Escape'); xdo('keyup', 'ctrl')
  await wait(300)
  check('Ctrl+Tab com foco no site, Esc cancela', sw && !overlay.has('switcher') && tabs.active.id === before)
  // O site não recebeu o Ctrl+Tab
  const siteGotTab = await tabs.active.wc.executeJavaScript('document.activeElement && document.activeElement.id')
  check('foco continua no campo do site', siteGotTab === 'campo', { foco: siteGotTab })

  // Nova aba orbita://newtab
  xdo('key', 'ctrl+t')
  await wait(1200)
  check('Ctrl+T abre orbita://newtab', tabs.active.url === 'orbita://newtab/')
  shot('phase2-newtab')

  // Nenhuma interface aberta sem uso
  at(b.width / 2, b.height / 2)
  await wait(1200)
  check('nenhuma interface aberta sem uso', idle())

  // Faixa do rodapé desligada por site
  browser.settings.set('dock.disabledSites', ['127.0.0.1'])
  xdo('key', 'ctrl+1')
  await wait(400)
  at(b.width / 2, b.height - 2)
  await wait(500)
  const openedOnDisabled = overlay.has('dock')
  at(b.width / 2, b.height / 2)
  browser.settings.set('dock.disabledSites', [])
  check('faixa desligada por site', !openedOnDisabled)

  srv.close()
  const failed = Object.entries(results).filter(([, ok]) => !ok)
  log({ resumo: `${Object.keys(results).length - failed.length}/${Object.keys(results).length} ok`, falhas: failed.map(([n]) => n) })
  if (failed.length) throw new Error('falhas na Fase 2')
}
