// Roteiro de aceite da Fase 4: adblock, modo descanso, autoplay, tela de uso.
const { app } = require('electron')
const { wait, waitFor, shot, log } = require('./util.cjs')
const { start } = require('./server.cjs')

/** CPU (%) de um processo, medida por `ms` milissegundos. */
async function cpuOf(pid, ms = 3000) {
  app.getAppMetrics()
  await wait(ms)
  const m = app.getAppMetrics().find((p) => p.pid === pid)
  return m ? m.cpu.percentCPUUsage : -1
}
async function totalCpu(ms = 5000) {
  app.getAppMetrics()
  await wait(ms)
  return app.getAppMetrics().reduce((s, p) => s + p.cpu.percentCPUUsage, 0)
}

exports.run = async ({ browser, features }) => {
  const { tabs, settings, win } = browser
  const { rest, adblock } = features
  settings.set('onboardingDone', true)
  const { srv, base } = await start()
  const results = {}
  const check = (name, ok, extra) => {
    results[name] = !!ok
    log({ teste: name, ok: !!ok, ...(extra || {}) })
  }
  const goto = async (url) => {
    browser.go(url)
    await waitFor(() => tabs.active.url.startsWith(url) && !tabs.active.loading, 15000)
    await wait(500)
  }
  const js = (code, t = tabs.active) => t.wc.executeJavaScript(code, true)
  const newTab = async (url) => {
    browser.go(url, true)
    await waitFor(() => tabs.active.url.startsWith(url) && !tabs.active.loading, 15000)
    await wait(500)
    return tabs.active
  }

  // 1) Adblock na rede e cosmético
  await waitFor(() => adblock.stats().ready, 10000)
  await goto(`${base}/ads`)
  await wait(500)
  const ad1 = await js('window.adLoaded === true')
  const banner = await js("getComputedStyle(document.querySelector('.banner-anuncio')).display")
  check('adblock bloqueia script e rastreador na rede', !ad1 && tabs.active.blocked >= 2, { bloqueados: tabs.active.blocked })
  check('adblock esconde elemento de anúncio (filtro cosmético)', banner === 'none', { display: banner })
  browser.showTopbar()
  await wait(700)
  shot('phase4-topbar-bloqueados')
  browser.hideOverlay('topbar')
  const before = browser.stats.blockedToday()

  browser.callUi('adblock:toggleSite')
  await wait(300)
  await waitFor(() => !tabs.active.loading, 8000)
  await wait(800)
  const ad2 = await js('window.adLoaded === true')
  check('desligar o bloqueio no site', ad2 && tabs.active.blocked === 0 && settings.get().adblock.disabledSites.includes('127.0.0.1'))
  browser.callUi('adblock:toggleSite')
  await wait(300)
  await waitFor(() => !tabs.active.loading, 8000)
  await wait(800)
  check('religar o bloqueio no site', !(await js('window.adLoaded === true')) && browser.stats.blockedToday() > before)

  // 2) Autoplay bloqueado
  await newTab(`${base}/autoplay`)
  await waitFor(() => tabs.active.title !== 'autoplay:esperando', 5000)
  const autoplay = tabs.active.title.replace('autoplay:', '')
  check('som não toca sem interação (autoplay)', autoplay === 'NotAllowedError', { resultado: autoplay })

  // 3) Congelar corta a CPU (medido com a aba visível, onde o Chromium não reduz os timers)
  const busy = await newTab(`${base}/busy`)
  await wait(1000)
  const pid = busy.wc.getOSProcessId()
  const cpuAwake = await cpuOf(pid)
  check('aba de teste usa CPU acordada', cpuAwake > 20, { cpu: Math.round(cpuAwake) })
  rest.stop() // sem o relógio do descanso: ele acordaria a aba ativa no meio da medição
  await rest.freeze(busy)
  await wait(500)
  const cpuFrozen = await cpuOf(pid)
  check('congelar corta a CPU da aba', busy.life === 'frozen' && cpuFrozen < 3, { cpu: Math.round(cpuFrozen * 10) / 10 })
  await rest.wake(busy)
  rest.start()
  await newTab(`${base}/?n=frente`)
  await rest.freeze(busy)
  const t0 = Date.now()
  tabs.activate(busy.id)
  const c1 = await js('window.count')
  const wakeMs = Date.now() - t0
  await wait(500)
  const c2 = await js('window.count')
  check('aba escolhida acorda rápido (< 300 ms) e volta a rodar', busy.life === 'live' && wakeMs < 300 && c2 > c1, { ms: wakeMs })

  // 4) Regras de tempo, com prazos curtos para o teste
  settings.set('rest.bgFreezeMin', 2 / 60)
  settings.set('rest.bgDiscardMin', 5 / 60)
  settings.set('rest.neverSleep', ['web.whatsapp.com', 'localhost'])
  const bgA = await newTab(`${base}/?n=fundo`)
  const pinned = await newTab(`${base}/?n=fixada`)
  tabs.pin(pinned.id, true)
  const never = await newTab(`${base.replace('127.0.0.1', 'localhost')}/?n=nunca`)
  await newTab(`${base}/?n=atual`)
  await wait(2500)
  rest.tick()
  await wait(400)
  check('segundo plano congela no prazo', bgA.life === 'frozen', { estado: bgA.life })
  await wait(3000)
  rest.tick()
  await wait(400)
  check('segundo plano é descartado no prazo', bgA.life === 'discarded', { estado: bgA.life })
  check('fixada e "nunca dormir" continuam acordadas', pinned.life === 'live' && never.life === 'live', { fixada: pinned.life, nunca: never.life })
  shot('phase4-dock-descanso')

  // 5) Janela oculta: congela tudo e CPU vai a ~0
  settings.set('rest.bgFreezeMin', 2)
  settings.set('rest.bgDiscardMin', 15)
  settings.set('rest.hiddenFreezeSec', 2)
  tabs.activate(busy.id) // aba ativa ocupada, pior caso
  await wait(800)
  win.hide()
  await wait(2500)
  rest.tick()
  await wait(600)
  const allFrozen = tabs.tabs.filter((t) => t.life === 'live').map((t) => t.title)
  const cpuHidden = await totalCpu(5000)
  check('janela oculta: abas congelam (menos as exceções)', allFrozen.every((t) => /fixada|nunca/.test(t)), { acordadas: allFrozen })
  check('janela oculta: CPU total perto de zero', cpuHidden < 5, { cpuTotal: Math.round(cpuHidden * 10) / 10 })
  const t1 = Date.now()
  win.show()
  await js('1')
  const backMs = Date.now() - t1
  check('ao voltar, a aba ativa responde em menos de 300 ms', busy.life === 'live' && backMs < 300, { ms: backMs })

  // 6) Tela de uso
  settings.set('rest.hiddenFreezeSec', 30)
  browser.openInternal('uso')
  await wait(2500)
  const ram = await js("document.querySelector('[data-testid=ram]')?.textContent || ''")
  check('orbita://uso mostra memória e processos', /MB|GB/.test(ram), { ram })
  shot('phase4-uso')

  srv.close()
  const failed = Object.entries(results).filter(([, ok]) => !ok)
  log({ resumo: `${Object.keys(results).length - failed.length}/${Object.keys(results).length} ok`, falhas: failed.map(([n]) => n) })
  if (failed.length) throw new Error('falhas na Fase 4')
}
