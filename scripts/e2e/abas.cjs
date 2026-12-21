// Fileira de abas: arrastar para reordenar e menu do clique direito.
const { execFileSync } = require('node:child_process')
const { wait, waitFor, shot, log } = require('./util.cjs')
const { start } = require('./server.cjs')
const xdo = (...a) => execFileSync('xdotool', a.map(String))

exports.run = async ({ browser }) => {
  const { tabs, settings, overlay } = browser
  settings.set('onboardingDone', true)
  browser.hideOverlay('onboarding')
  const res = []
  const ok = (c, n, x) => { res.push(!!c); log({ teste: n, ok: !!c, ...x }) }
  const { srv, base } = await start(0)
  const nomes = ['A', 'B', 'C', 'D']
  browser.go(`${base}/site?t=${nomes[0]}`)
  for (const n of nomes.slice(1)) tabs.create({ url: `${base}/site?t=${n}` })
  await waitFor(() => tabs.tabs.every((t) => !t.loading && t.title), 20000)
  await wait(800)
  const titulos = () => tabs.tabs.map((t) => t.title).join('')
  const wb = browser.win.getContentBounds()
  const caixa = (i) => overlay.wc.executeJavaScript(`JSON.parse(JSON.stringify(document.querySelectorAll('.nb-aba')[${i}].getBoundingClientRect()))`)

  // arrasta a aba A para depois da C
  const a = await caixa(0)
  const c = await caixa(2)
  const y = Math.round(wb.y + a.y + a.height / 2)
  xdo('mousemove', Math.round(wb.x + a.x + 40), y)
  await wait(100)
  xdo('mousedown', 1)
  for (let x = a.x + 40; x <= c.x + c.width / 2 + 30; x += 15) {
    xdo('mousemove', Math.round(wb.x + x), y)
    await wait(16)
  }
  await wait(500)
  shot('t1-arrastando')
  const durante = await overlay.wc.executeJavaScript(`[...document.querySelectorAll('.nb-aba')].map(e => { const r = e.getBoundingClientRect(); return e.textContent.trim()[0] + ':' + Math.round(r.x) + ':' + Math.round(r.width) + ':' + getComputedStyle(e).opacity }).join(' ')`)
  log({ durante })
  xdo('mouseup', 1)
  await wait(600)
  const ordem = titulos()
  ok(ordem !== 'ABCD' && ordem.indexOf('A') >= 2, 'arrastar a aba muda a ordem de verdade', { ordem })
  const dom = await overlay.wc.executeJavaScript(`[...document.querySelectorAll('.nb-aba-titulo')].map(e => e.textContent).join('')`)
  ok(dom === ordem, 'a fileira mostra a mesma ordem do navegador', { dom })

  // clique simples ainda ativa (não vira arrasto)
  const d = await caixa(3)
  xdo('mousemove', Math.round(wb.x + d.x + 40), y)
  xdo('click', 1)
  await wait(400)
  ok(tabs.active.title === ordem[3] && titulos() === ordem, 'clique simples só ativa a aba', { ativa: tabs.active.title })

  // menu do clique direito → Duplicar
  const n0 = tabs.tabs.length
  xdo('click', 3)
  await wait(700)
  shot('t2-menu')
  xdo('key', 'Down'); xdo('key', 'Down'); xdo('key', 'Down')
  xdo('key', 'Return')
  await wait(1200)
  ok(tabs.tabs.length === n0 + 1 && tabs.tabs[4].url.includes('t=' + ordem[3]), 'clique direito → Duplicar', { abas: tabs.tabs.length })
  // fixadas não se misturam com as outras
  tabs.pin(tabs.tabs[0].id, true)
  tabs.move(tabs.tabs[0].id, 3)
  ok(tabs.tabs[0].pinned, 'aba fixada não sai do grupo das fixadas')
  srv.close()
  log({ resumo: `${res.filter(Boolean).length}/${res.length} ok` })
}
