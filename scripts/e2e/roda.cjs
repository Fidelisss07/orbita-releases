// Roda e Ctrl+Tab com a barra fixa: proporção certa na janela real e troca de aba com transição.
const { execFileSync } = require('node:child_process')
const { wait, waitFor, shot, log } = require('./util.cjs')
const { start } = require('./server.cjs')
const xdo = (...a) => execFileSync('xdotool', a)

exports.run = async ({ browser }) => {
  const { tabs, settings } = browser
  settings.set('onboardingDone', true)
  browser.hideOverlay('onboarding')
  const ok = (cond, name) => log((cond ? 'ok ' : 'FALHOU ') + name)
  const { srv, base } = await start(0)
  const names = ['Orbita Tech', 'Projetos', 'Tutoriais', 'Desenvolvimento', 'Sobre', 'Artigos', 'GitHub', 'YouTube']
  browser.go(`${base}/site?t=${encodeURIComponent(names[0])}`)
  for (const n of names.slice(1)) tabs.create({ url: `${base}/site?t=${encodeURIComponent(n)}` })
  tabs.create({ url: 'orbita://downloads/' })
  await waitFor(() => tabs.tabs.every((t) => !t.loading), 20000)
  for (const t of [...tabs.tabs]) { tabs.activate(t.id); await wait(350) }
  tabs.activate(tabs.tabs[3].id)
  await wait(1000)

  const tamanhos = [[1280, 800], [1600, 900], [960, 640]]
  for (const [w, h] of tamanhos) {
    browser.win.setContentSize(w, h)
    await wait(700)
    await browser.openDock()
    await wait(900)
    const r = await browser.overlay.wc.executeJavaScript(`(() => {
      const cs = [...document.querySelectorAll('.t03-cartao')].map(e => e.getBoundingClientRect())
      return { n: cs.length, fora: cs.filter(b => b.left < -2 || b.right > innerWidth + 2 || b.bottom > innerHeight + 2).length, topoMin: Math.min(...cs.map(b => b.top)) }
    })()`)
    ok(r.n > 0 && r.fora === 0 && r.topoMin > 86, `${w}x${h}: roda inteira na tela, abaixo da barra (${JSON.stringify(r)})`)
    shot(`r-roda-${w}`)
    browser.hideOverlay('dock')
    await wait(300)
    browser.win.focus()
    tabs.active.wc.focus()
    xdo('keydown', 'ctrl'); await wait(60); xdo('key', 'Tab'); await wait(700)
    const g = await browser.overlay.wc.executeJavaScript(`(() => {
      const cs = [...document.querySelectorAll('.t04-cartao')].map(e => e.getBoundingClientRect())
      const t = document.querySelector('.t04-topo p').getBoundingClientRect()
      const ws = new Set(cs.slice(0, 8).filter((_, i) => !document.querySelectorAll('.t04-cartao')[i].classList.contains('sel')).map(b => Math.round(b.width)))
      return { n: cs.length, sobrepoe: cs.some(b => b.top < t.bottom), larguras: [...ws] }
    })()`)
    ok(!g.sobrepoe, `${w}x${h}: Ctrl+Tab sem sobrepor o título (${JSON.stringify(g)})`)
    shot(`r-ctrltab-${w}`)
    xdo('key', 'Escape'); xdo('keyup', 'ctrl')
    await wait(400)
  }
  browser.win.setContentSize(1280, 800)
  await wait(600)

  // troca de aba pela roda: a camada se apaga mostrando a aba nova
  await browser.openDock()
  await wait(900)
  const alvo = tabs.tabs[6].id
  browser.overlay.wc.executeJavaScript(`[...document.querySelectorAll('.t03-face')][6].click()`)
  await wait(90)
  shot('r-transicao-meio')
  await wait(400)
  ok(tabs.active.id === alvo && !browser.overlay.has('dock'), 'clique na roda troca de aba e a roda some com transição')
  shot('r-depois')

  // Ctrl+E abre, Esc fecha; clique fora (na área da página) fecha
  browser.win.focus()
  tabs.active.wc.focus()
  xdo('key', 'ctrl+e')
  await wait(500)
  const abriu = browser.overlay.has('dock')
  xdo('key', 'Escape')
  await wait(400)
  ok(abriu && !browser.overlay.has('dock'), 'Ctrl+E abre e Esc fecha (barra fixa)')
  xdo('key', 'ctrl+e')
  await wait(500)
  const wb = browser.win.getContentBounds()
  xdo('mousemove', String(wb.x + 300), String(wb.y + 220))
  xdo('click', '1')
  await wait(500)
  ok(!browser.overlay.has('dock') && browser.overlay.has('topbar'), 'clique fora fecha a roda e a barra continua')
  srv.close()
  log('fim')
}
