// Logo + menu Orbita, painéis laterais, medidor e limite de RAM, user-agent sem "Electron".
const { wait, waitFor, shot, log } = require('./util.cjs')
const { start } = require('./server.cjs')

exports.run = async ({ browser }) => {
  const { tabs, settings } = browser
  settings.set('onboardingDone', true)
  browser.hideOverlay('onboarding')
  const { base } = await start(0)
  process.env.ORBITA_PANEL_URL = `${base}/site?t=`
  let falhas = 0
  const ok = (cond, name, extra) => {
    if (!cond) falhas++
    log((cond ? 'ok ' : 'FALHOU ') + name + (extra !== undefined ? ' ' + JSON.stringify(extra) : ''))
  }
  const q = (js) => browser.overlay.wc.executeJavaScript(js)

  browser.go(`${base}/site?t=Primeira`)
  await waitFor(() => !tabs.active.loading, 10000)
  for (const t of ['Segunda', 'Terceira']) {
    browser.run({ type: 'newTab' })
    await wait(300)
    browser.go(`${base}/site?t=${t}`)
    await waitFor(() => !tabs.active.loading, 10000)
  }

  // user-agent igual ao do Chrome
  const ua = await tabs.active.wc.executeJavaScript('navigator.userAgent')
  ok(!/Electron|orbita/i.test(ua) && /Chrome\//.test(ua), 'user-agent sem Electron', ua)

  // medidor de RAM
  const mb = await browser.callPage('limiter:measure')
  await wait(500)
  const dom = await q(`({ marca: !!document.querySelector('.nb-marca img'), paineis: document.querySelectorAll('.nb-painel').length, ram: document.querySelector('.nb-ram-num')?.textContent || '' })`)
  ok(dom.marca, 'logo no canto da fileira')
  ok(dom.paineis === 4, 'quatro painéis na barra (padrão)', dom.paineis)
  ok(mb > 0 && /MB|GB/.test(dom.ram), 'medidor de RAM na barra', { mb, texto: dom.ram })
  shot('p1-barra')

  // abre o painel do WhatsApp
  const [w] = browser.win.getContentSize()
  browser.panels.toggle('whatsapp')
  await wait(1500)
  const tb = tabs.active.view.getBounds()
  ok(browser.panels.openId === 'whatsapp' && tb.x === 420 && tb.width === w - 420, 'painel aberto empurra a página', tb)
  const pv = await q(`({ aberto: !!document.querySelector('.nb-painel.aberto') })`)
  ok(pv.aberto, 'botão do painel marcado como aberto')
  shot('p2-painel')

  // link que abre janela vai para aba nova
  const antes = tabs.tabs.length
  const view = browser.panels['views'].get('whatsapp')
  await view.webContents.executeJavaScript(`window.open('${base}/site?t=Do%20painel')`, true)
  await waitFor(() => tabs.tabs.length === antes + 1, 5000)
  ok(tabs.tabs.length === antes + 1, 'window.open do painel abre aba')
  ok(browser.panels.openId === 'whatsapp', 'painel continua aberto')

  // fechar só esconde
  browser.panels.toggle('whatsapp')
  await wait(500)
  const st = browser.state()
  const p0 = st.panels.find((p) => p.id === 'whatsapp')
  ok(!browser.panels.openId && tabs.active.view.getBounds().x === 0 && p0.loaded && !p0.open, 'fechar esconde e mantém o site vivo', p0)
  browser.panels.unload('whatsapp')
  ok(!browser.state().panels.find((p) => p.id === 'whatsapp').loaded, 'descarregar libera o painel')

  // tirar da barra pelas configurações
  settings.set('panels.shown', ['telegram'])
  await wait(500)
  ok((await q(`document.querySelectorAll('.nb-painel').length`)) === 1, 'configuração escolhe os painéis')
  settings.set('panels.shown', ['whatsapp', 'telegram', 'discord', 'spotify'])

  // limite de RAM: teto minúsculo força o descanso das abas antigas (nunca a ativa)
  await waitFor(() => tabs.tabs.every((t) => !t.loading), 8000)
  const ativa = tabs.activeId
  settings.set('limiter.ramGb', 0.01)
  settings.set('limiter.enabled', true)
  await browser.callPage('limiter:measure')
  await wait(400)
  const descartadas = tabs.tabs.filter((t) => t.life === 'discarded').map((t) => t.id)
  ok(descartadas.length >= 1 && descartadas.length <= 2 && !descartadas.includes(ativa), 'limite descansa até 2 abas antigas por vez', descartadas)
  ok(browser.state().ramLimitMB > 0, 'estado traz o teto')
  shot('p3-limite')
  settings.set('limiter.enabled', false)

  // configurações têm as seções novas
  browser.go('orbita://configuracoes/#paineis')
  await waitFor(() => !tabs.active.loading, 10000)
  await wait(1200)
  const cfg = await tabs.active.wc.executeJavaScript(`({ paineis: !!document.getElementById('paineis'), limite: !!document.getElementById('limite') })`)
  ok(cfg.paineis && cfg.limite, 'configurações com painéis e limite de RAM', cfg)
  shot('p4-config')

  // menu Orbita
  browser.go(`${base}/site?t=Menu`)
  await waitFor(() => !tabs.active.loading, 10000)
  browser.appMenu()
  await wait(800)
  shot('p5-menu')
  require('node:child_process').execFileSync('xdotool', ['key', 'Escape'])
  await wait(300)

  log(falhas === 0 ? 'TUDO OK' : `${falhas} FALHA(S)`)
  return falhas === 0
}
