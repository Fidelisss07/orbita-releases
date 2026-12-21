// Animações: fotos no meio de cada transição e conferência de que as camadas somem no fim.
const { execFileSync } = require('node:child_process')
const { wait, waitFor, shot, log } = require('./util.cjs')
const { start } = require('./server.cjs')
const xdo = (...a) => execFileSync('xdotool', a)

exports.run = async ({ browser }) => {
  const { tabs, settings, overlay } = browser
  settings.set('onboardingDone', true)
  browser.hideOverlay('onboarding')
  const ok = (c, n, x) => log({ teste: n, ok: !!c, ...x })
  const { srv, base } = await start(0)
  const nomes = ['Orbita Tech', 'Projetos', 'Tutoriais', 'GitHub', 'YouTube']
  browser.go(`${base}/site?t=${encodeURIComponent(nomes[0])}`)
  for (const n of nomes.slice(1)) tabs.create({ url: `${base}/site?t=${encodeURIComponent(n)}` })
  await waitFor(() => tabs.tabs.every((t) => !t.loading), 20000)
  for (const t of [...tabs.tabs]) { tabs.activate(t.id); await wait(250) }
  await wait(600)
  const js = (c) => overlay.wc.executeJavaScript(c)

  // fileira: aba nova entra abrindo a largura
  // grava a largura da aba nova a cada quadro, a partir do momento em que ela aparece
  await js(`(() => { window.__larg = []; const lista = document.querySelector('.nb-lista'); const n0 = lista.querySelectorAll('.nb-aba').length
    const obs = new MutationObserver(() => { const abas = lista.querySelectorAll('.nb-aba'); if (abas.length > n0) { obs.disconnect(); const el = abas[abas.length - 1]; const t0 = performance.now()
      const f = () => { window.__larg.push(Math.round(el.getBoundingClientRect().width)); if (performance.now() - t0 < 400) requestAnimationFrame(f) }; f() } })
    obs.observe(lista, { childList: true }) })()`)
  tabs.create({ url: `${base}/site?t=Nova` })
  await wait(120)
  shot('a1-aba-entrando')
  await wait(500)
  const larg = await js('window.__larg')
  ok(larg.length > 3 && larg[0] < larg[larg.length - 1] - 20, 'aba nova entra abrindo a largura', { larguras: larg.filter((_, i) => i % 3 === 0) })

  // fileira: filete desliza para a aba clicada
  const alvo = tabs.tabs[1].id
  tabs.activate(alvo)
  await wait(60)
  const fil = await js(`(() => { const f = document.querySelector('.nb-filete'); const a = document.querySelectorAll('.nb-aba')[1]; return { f: Math.round(f.getBoundingClientRect().left), a: Math.round(a.getBoundingClientRect().left) } })()`)
  shot('a2-filete-deslizando')
  await wait(400)
  const fil2 = await js(`(() => { const f = document.querySelector('.nb-filete'); const a = document.querySelectorAll('.nb-aba')[1]; return { f: Math.round(f.getBoundingClientRect().left), a: Math.round(a.getBoundingClientRect().left) } })()`)
  ok(Math.abs(fil.f - fil.a - 12) > 4 && Math.abs(fil2.f - fil2.a - 12) <= 2, 'filete da aba ativa desliza até a aba nova', { durante: fil, depois: fil2 })

  // fileira: aba fechada sai encolhendo
  const n0 = await js(`document.querySelectorAll('.nb-aba').length`)
  tabs.close(tabs.tabs[tabs.tabs.length - 1].id)
  await wait(70)
  const n1 = await js(`document.querySelectorAll('.nb-aba').length`)
  shot('a3-aba-saindo')
  await wait(400)
  const n2 = await js(`document.querySelectorAll('.nb-aba').length`)
  ok(n1 === n0 && n2 === n0 - 1, 'aba fechada sai encolhendo (fica na tela durante a saída)', { antes: n0, durante: n1, depois: n2 })

  // roda: abre, troca de destaque com o mouse, fecha esmaecendo
  await browser.openDock()
  await wait(80)
  shot('a4-roda-abrindo')
  await wait(600)
  browser.hideOverlay('dock')
  await wait(50)
  const durante = overlay.has('dock')
  const op = await js(`getComputedStyle(document.querySelector('.escala')).opacity`)
  shot('a5-roda-fechando')
  await wait(300)
  ok(durante && Number(op) < 1 && !overlay.has('dock'), 'roda some esmaecendo e depois sai de vez', { opacidadeNoMeio: op })

  // Ctrl+Tab: realce passa com transição
  browser.win.focus()
  tabs.active.wc.focus()
  xdo('keydown', 'ctrl'); await wait(60); xdo('key', 'Tab'); await wait(700)
  xdo('key', 'Tab')
  await wait(50)
  shot('a6-ctrltab-realce')
  const tr = await js(`getComputedStyle(document.querySelector('.t04-cartao')).transitionProperty`)
  ok(/box-shadow/.test(tr), 'Ctrl+Tab: realce com transição', { tr })
  xdo('keyup', 'ctrl')
  await wait(80)
  const fadeCt = overlay.has('switcher')
  await wait(400)
  ok(fadeCt && !overlay.has('switcher'), 'Ctrl+Tab: ao soltar, a camada esmaece sobre a aba nova')

  // barra de endereço: fecha esmaecendo
  browser.openOmnibox()
  await wait(300)
  xdo('key', 'Escape')
  await wait(40)
  const omni = overlay.has('omnibox')
  await wait(300)
  ok(omni && !overlay.has('omnibox'), 'barra de endereço some esmaecendo')

  // página interna surge
  browser.go('orbita://historico/')
  await wait(120)
  shot('a7-pagina-entrando')
  srv.close()
  log('fim')
}
