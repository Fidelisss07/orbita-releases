// Roteiro de aceite da Fase 1.
const { BrowserWindow } = require('electron')
const { shot, wait, waitFor, log } = require('./util.cjs')
const { start } = require('./server.cjs')

const { execFileSync } = require('node:child_process')
// Teclas de verdade pelo X (xdotool), como um teclado físico.
const xdo = (...a) => execFileSync('xdotool', a)
const press = (combo) => xdo('key', combo)

exports.run = async ({ browser }) => {
  const { tabs } = browser
  browser.overlay.hide('onboarding')
  const { srv, base } = await start()
  const phase = process.env.ORBITA_PHASE1_STEP || 'a'

  if (phase === 'b') {
    // Segunda abertura: as abas da sessão anterior voltaram?
    await wait(1500)
    const urls = tabs.tabs.map((t) => t.url)
    log({ passo: 'restaurar', abas: urls.length, ativaCarregada: tabs.active.life, descartadas: tabs.tabs.filter((t) => t.life === 'discarded').length })
    shot('phase1-restaurado')
    if (urls.length !== 10) throw new Error('esperava 10 abas restauradas, veio ' + urls.length)
    srv.close()
    return
  }

  // 1) abrir 10 abas
  browser.go(`${base}/?n=1`)
  for (let i = 2; i <= 10; i++) {
    browser.run({ type: 'newTab' })
    browser.go(`${base}/?n=${i}`)
  }
  await waitFor(() => tabs.tabs.every((t) => !t.loading && t.title.startsWith('Teste')), 15000)
  log({ passo: 'abrir', abas: tabs.tabs.length, titulos: tabs.tabs.map((t) => t.title) })
  if (tabs.tabs.length !== 10) throw new Error('não abriu 10 abas')

  // 2) trocar por atalhos de verdade (teclas enviadas para o site com foco nele)
  const wcActive = () => tabs.active.wc
  browser.win.focus()
  wcActive().focus()
  press('ctrl+1')
  await wait(200)
  const t1 = tabs.active.title
  press('ctrl+9')
  await wait(200)
  const t9 = tabs.active.title
  press('ctrl+3')
  await wait(200)
  const t3 = tabs.active.title
  log({ passo: 'Ctrl+1/9/3', t1, t9, t3 })
  if (t1 !== 'Teste 1' || t9 !== 'Teste 10' || t3 !== 'Teste 3') throw new Error('Ctrl+número falhou')

  // 3) Ctrl+Tab rápido (soltar antes de 200 ms) volta para a aba anterior (Teste 10)
  // Foco dentro do site (num campo de texto) para provar que o site não consome o atalho.
  await wcActive().executeJavaScript("document.getElementById('campo').focus()", true)
  xdo('keydown', 'ctrl'); await wait(60); xdo('key', 'Tab'); await wait(60); xdo('keyup', 'ctrl')
  await wait(300)
  const quick = tabs.active.title
  // Ctrl+Tab segurando: mostra o seletor e avança
  xdo('keydown', 'ctrl'); await wait(60); xdo('key', 'Tab'); await wait(350)
  const shown = browser.overlay.has('switcher')
  xdo('key', 'Tab'); await wait(300)
  shot('phase1-ctrl-tab')
  xdo('keyup', 'ctrl'); await wait(300)
  const afterSwitch = tabs.active.title
  log({ passo: 'Ctrl+Tab', rapido: quick, seletorApareceu: shown, escolhida: afterSwitch, seletorFechou: !browser.overlay.has('switcher') })
  if (quick !== 'Teste 10' || !shown || afterSwitch !== 'Teste 1') throw new Error('Ctrl+Tab falhou')

  // 4) fechar uma aba com Ctrl+W e reabrir com Ctrl+Shift+T
  press('ctrl+5')
  await wait(200)
  press('ctrl+w')
  await wait(300)
  const afterClose = tabs.tabs.length
  press('ctrl+shift+t')
  await waitFor(() => tabs.tabs.length === 10 && tabs.active.title === 'Teste 5', 5000)
  log({ passo: 'fechar/reabrir', depoisDeFechar: afterClose, depoisDeReabrir: tabs.tabs.length, ativa: tabs.active.title, posicao: tabs.tabs.indexOf(tabs.active) })
  if (afterClose !== 9 || tabs.tabs.length !== 10) throw new Error('reabrir falhou')

  // 6) zoom e localizar
  press('ctrl+equal')
  await wait(150)
  const zoom = tabs.active.zoom
  press('ctrl+0')
  press('ctrl+f')
  await wait(300)
  const findOpen = browser.overlay.has('find')
  browser.hideOverlay('find')
  log({ passo: 'zoom/localizar', zoom, findOpen })
  if (zoom !== 1 || !findOpen) throw new Error('zoom ou localizar falhou')

  // 7) link target=_blank vira aba nova
  const before = tabs.tabs.length
  await wcActive().executeJavaScript("document.getElementById('blank').click()", true)
  await waitFor(() => tabs.tabs.length === before + 1, 5000)
  log({ passo: 'target=_blank', abas: tabs.tabs.length, ativa: tabs.active.url })
  if (tabs.tabs.length !== before + 1) throw new Error('target=_blank não abriu aba')
  browser.run({ type: 'closeTab' })

  // 8) popup de login (window.open com tamanho) mantém o opener
  browser.go(`${base}/login`)
  await waitFor(() => tabs.active.title === 'Site com login')
  await wcActive().executeJavaScript("document.getElementById('b').click()", true)
  const popupOpened = await waitFor(() => BrowserWindow.getAllWindows().length > 1, 5000)
  const logged = await waitFor(() => tabs.active.title === 'logado:token123', 8000)
  log({ passo: 'popup OAuth', popupAbriu: popupOpened, opener: logged, janelas: BrowserWindow.getAllWindows().length })
  if (!popupOpened || !logged) throw new Error('popup de login falhou')
  browser.go(`${base}/?n=10b`)
  await wait(500)

  // 9) bloqueio de URL perigosa digitada
  const urlBefore = tabs.active.url
  browser.go('javascript:alert(1)')
  browser.go('file:///etc/passwd')
  await wait(300)
  log({ passo: 'bloqueio de esquema', manteve: tabs.active.url === urlBefore })

  browser.saveNow()
  log({ passo: 'sessao salva', abas: tabs.serialize().tabs.length })
  shot('phase1-final')
  srv.close()
}
