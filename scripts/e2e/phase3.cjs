// Roteiro de aceite da Fase 3: downloads, aba anônima, permissões, histórico, favoritos, popups.
const fs = require('node:fs')
const path = require('node:path')
const { app } = require('electron')
const { wait, waitFor, shot, log } = require('./util.cjs')
const { start } = require('./server.cjs')

exports.run = async ({ browser, features }) => {
  const { tabs, db } = browser
  browser.settings.set('onboardingDone', true)
  const { srv, base } = await start(Number(process.env.ORBITA_PORT || 0))
  const results = {}
  const check = (name, ok, extra) => {
    results[name] = !!ok
    log({ teste: name, ok: !!ok, ...(extra || {}) })
  }
  const step = process.env.ORBITA_STEP || 'a'
  const wc = () => tabs.active.wc
  const goto = async (url) => {
    browser.go(url)
    await waitFor(() => tabs.active.url.startsWith(url.split('#')[0]) && !tabs.active.loading, 15000)
    await wait(300)
  }

  if (step === 'b') {
    // Segunda abertura: a negativa da câmera continua valendo, sem perguntar.
    const camUrl = fs.readFileSync(path.join(app.getPath('userData'), 'cam-url.txt'), 'utf8')
    browser.go(camUrl)
    await waitFor(() => tabs.active.title.startsWith('cam:'), 10000)
    check('negativa da câmera persiste depois de reabrir', tabs.active.title === 'cam:NotAllowedError' && !browser.overlay.has('prompt'), {
      titulo: tabs.active.title,
      salvo: db.listPermissions()
    })
    srv.close()
    return finish(results)
  }

  // 1) Download
  await goto(`${base}/download`)
  await wc().executeJavaScript("document.getElementById('d').click()", true)
  await waitFor(() => features.downloads.list().some((d) => d.state === 'completed'), 15000)
  const dl = features.downloads.list()[0]
  check('download concluído', dl && dl.state === 'completed' && fs.existsSync(dl.path), { arquivo: dl && dl.filename, tamanho: dl && dl.total })
  browser.openInternal('downloads')
  await wait(1500)
  const inList = await wc().executeJavaScript("document.body.innerText.includes('relatorio-orbita.bin')")
  check('download aparece na lista', inList)
  shot('phase3-downloads')

  // 2) Histórico e busca
  await goto(`${base}/?n=historico-unico`)
  await wait(300)
  const found = db.queryHistory('historico-unico', 10, 0)
  browser.openInternal('history')
  await wait(1200)
  await wc().executeJavaScript(`(() => { const i = document.querySelector('.t08-busca input'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, 'historico-unico'); i.dispatchEvent(new Event('input', { bubbles: true })) })()`)
  await wait(800)
  const rows = await wc().executeJavaScript("document.querySelectorAll('.t08-linha').length")
  check('histórico com busca', found.length === 1 && rows === 1, { linhas: rows })
  shot('phase3-historico')

  // 3) Favoritos com pastas
  await goto(`${base}/?n=fav`)
  browser.run({ type: 'bookmark' })
  const bm = db.findBookmark(tabs.active.url)
  const folder = db.addBookmark('Trabalho', null, null)
  db.updateBookmark(bm.id, { parentId: folder })
  check('favoritar (Ctrl+D) e mover para pasta', bm && db.findBookmark(tabs.active.url).parentId === folder)
  browser.openInternal('bookmarks')
  await wait(1200)
  shot('phase3-favoritos')

  // 4) Aba anônima não deixa nada no histórico nem nos cookies
  browser.run({ type: 'incognito' })
  await wait(800)
  await goto(`${base}/cookie?v=anonimo`)
  await goto(`${base}/?n=segredo-anonimo`)
  const incogCookies = await browser.incognitoSession.cookies.get({ name: 'marca' })
  const mainCookies = await browser.mainSession.cookies.get({ name: 'marca' })
  const histAnon = db.queryHistory('anonimo', 10, 0).length + db.queryHistory('segredo', 10, 0).length
  shot('phase3-anonima')
  browser.run({ type: 'closeTab' })
  await wait(1500)
  const incogAfter = await browser.incognitoSession.cookies.get({})
  check('aba anônima: nada no histórico nem nos cookies normais', histAnon === 0 && mainCookies.length === 0 && incogCookies.length === 1, {
    historico: histAnon,
    cookiesNormais: mainCookies.length,
    cookiesAnonimos: incogCookies.length
  })
  check('fechar a última aba anônima apaga os dados dela', incogAfter.length === 0, { restantes: incogAfter.length })

  // 5) Permissão de câmera negada e guardada
  const camUrl = `${base}/cam`
  fs.writeFileSync(path.join(app.getPath('userData'), 'cam-url.txt'), camUrl)
  browser.go(camUrl)
  await waitFor(() => browser.overlay.has('prompt'), 8000)
  await wait(400)
  shot('phase3-permissao')
  const promptShown = browser.overlay.has('prompt')
  const head = features.permissions.queue[0]
  features.permissions.answer(head.prompt.id, false, true)
  await waitFor(() => tabs.active.title.startsWith('cam:'), 5000)
  check('pedido de câmera aparece e a negativa chega ao site', promptShown && tabs.active.title === 'cam:NotAllowedError', { titulo: tabs.active.title })

  // 6) Bloqueio de popup sem clique
  await goto(`${base}/popup-auto`)
  const before = tabs.tabs.length
  await wait(3500)
  check('popup sem clique é bloqueado', tabs.tabs.length === before, { abas: tabs.tabs.length })

  // 7) Limpar cookies
  await goto(`${base}/cookie?v=normal`)
  const c1 = (await browser.mainSession.cookies.get({ name: 'marca' })).length
  await browser.mainSession.clearStorageData()
  const c2 = (await browser.mainSession.cookies.get({ name: 'marca' })).length
  check('limpar cookies', c1 === 1 && c2 === 0)

  // 8) Configurações abrem e mudam
  browser.openInternal('settings')
  await wait(1500)
  const ok = await wc().executeJavaScript("window.orbita.invoke('settings:set', { path: 'searchEngine', value: 'brave' }).then(s => s.searchEngine)")
  const denied = await wc().executeJavaScript("window.orbita.invoke('settings:set', { path: 'theme.accent', value: 'red; x' }).then(() => 'aceitou', () => 'recusou')")
  shot('phase3-configuracoes')
  check('configurações: muda o motor e recusa valor inválido', ok === 'brave' && denied === 'recusou')
  browser.settings.set('searchEngine', 'duckduckgo')

  // 9) Um site comum não acessa a ponte interna
  await goto(`${base}/?n=site`)
  const bridge = await wc().executeJavaScript('typeof window.orbita')
  check('site comum não vê a ponte do navegador', bridge === 'undefined')

  browser.saveNow()
  srv.close()
  finish(results)
}

function finish(results) {
  const failed = Object.entries(results).filter(([, ok]) => !ok)
  log({ resumo: `${Object.keys(results).length - failed.length}/${Object.keys(results).length} ok`, falhas: failed.map(([n]) => n) })
  if (failed.length) throw new Error('falhas na Fase 3')
}
