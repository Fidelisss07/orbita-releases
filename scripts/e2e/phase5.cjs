// Roteiro de aceite da Fase 5: PDF, picture-in-picture, perfis, atualização e aviso de Electron.
const fs = require('node:fs')
const path = require('node:path')
const { app } = require('electron')
const { wait, waitFor, shot, log } = require('./util.cjs')
const { start } = require('./server.cjs')

exports.run = async ({ browser, features }) => {
  const { tabs, settings, db } = browser
  settings.set('onboardingDone', true)
  const { srv, base } = await start(Number(process.env.ORBITA_PORT || 0))
  const results = {}
  const check = (name, ok, extra) => {
    results[name] = !!ok
    log({ teste: name, ok: !!ok, ...(extra || {}) })
  }
  const goto = async (url) => {
    browser.go(url)
    await waitFor(() => tabs.active.url.startsWith(url) && !tabs.active.loading, 15000)
    await wait(800)
  }
  const finish = () => {
    srv.close()
    const failed = Object.entries(results).filter(([, ok]) => !ok)
    log({ resumo: `${Object.keys(results).length - failed.length}/${Object.keys(results).length} ok`, falhas: failed.map(([n]) => n) })
    if (failed.length) throw new Error('falhas na Fase 5')
  }

  if (process.env.ORBITA_STEP === 'b') {
    const dir = app.getPath('userData')
    const cookies = await browser.mainSession.cookies.get({ name: 'marca' })
    const hist = db.queryHistory('perfil-pessoal', 10, 0).length
    const list = await browser.callPage('profiles:list')
    check('perfil Trabalho abre com pasta própria, sem cookies nem histórico do Pessoal', /profiles[\\/]trabalho$/.test(dir) && cookies.length === 0 && hist === 0, {
      pasta: dir.split(path.sep).slice(-2).join('/'),
      cookies: cookies.length,
      historico: hist,
      atual: list.current
    })
    return finish()
  }

  // 1) PDF no visualizador embutido do Chromium
  await goto(`${base}/doc.pdf`)
  await wait(1500)
  const frames = tabs.active.wc.mainFrame.framesInSubtree.map((f) => f.url)
  const viewer = frames.some((u) => u.startsWith('chrome-extension://'))
  check('PDF abre no visualizador embutido (sem baixar)', viewer && features.downloads.list().length === 0, { frames: frames.length })
  shot('phase5-pdf')

  // 2) Picture-in-picture
  await goto(`${base}/video`)
  await wait(1000)
  const pip = await tabs.active.wc.executeJavaScript(
    "document.getElementById('v').requestPictureInPicture().then(() => !!document.pictureInPictureElement, (e) => e.name)",
    true
  )
  await wait(800)
  shot('phase5-pip')
  check('picture-in-picture abre a janela flutuante do vídeo', pip === true, { resultado: pip })
  await tabs.active.wc.executeJavaScript('document.exitPictureInPicture().catch(() => 0)', true)

  // 3) Atualização e aviso de Electron
  const upd = await browser.callPage('app:checkUpdate')
  check('procurar atualização responde (fora do app instalado avisa)', typeof upd === 'string' && upd.length > 0, { resposta: upd })
  try {
    const ev = await browser.callPage('electron:checkVersion')
    check('aviso de versão nova do Electron consulta o npm', !!ev.latest, ev)
  } catch (e) {
    // O proxy desta máquina de teste troca o certificado do registry.npmjs.org; fora dela a consulta funciona.
    if (/ERR_CERT/.test(e.message)) log({ teste: 'aviso de versão nova do Electron', ok: 'não verificável aqui', erro: e.message })
    else check('aviso de versão nova do Electron consulta o npm', false, { erro: e.message })
  }

  // 4) Perfis: cria "Trabalho" e deixa marcas no perfil Pessoal
  await goto(`${base}/cookie?v=pessoal`)
  await goto(`${base}/?n=perfil-pessoal`)
  const created = await browser.callPage('profiles:create', { name: 'Trabalho' })
  let dup = 'aceitou'
  try {
    await browser.callPage('profiles:create', { name: 'trabalho' })
  } catch {
    dup = 'recusou'
  }
  check('criar perfil (e recusar nome repetido)', created.list.includes('Trabalho') && dup === 'recusou', created)
  // Troca sem reiniciar por aqui (o reinício de verdade é o passo b do roteiro).
  const file = path.join(app.getPath('userData'), 'profiles.json')
  fs.writeFileSync(file, JSON.stringify({ ...JSON.parse(fs.readFileSync(file, 'utf8')), current: 'Trabalho' }))
  browser.saveNow()
  finish()
}
