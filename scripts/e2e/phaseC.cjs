// Fase C — aba anônima: partição só na memória, visual da tela 10, nada gravado em disco.
const fs = require('node:fs')
const path = require('node:path')
const { app } = require('electron')
const { wait, waitFor, shot, log } = require('./util.cjs')
const { start } = require('./server.cjs')

const MARCA = 'zzanonimozz7731'

/** Procura a marca em todos os arquivos da pasta do perfil (bytes, inclusive bancos e caches). */
function achaNoDisco(dir, marca = MARCA) {
  const achados = []
  const anda = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name)
      if (e.isDirectory()) anda(p)
      else if (e.isFile()) {
        try {
          if (fs.readFileSync(p).includes(marca)) achados.push(path.relative(dir, p))
        } catch { /* arquivo travado */ }
      }
    }
  }
  anda(dir)
  return achados
}

exports.run = async ({ browser }) => {
  const { tabs, settings, db } = browser
  settings.set('onboardingDone', true)
  browser.hideOverlay('onboarding')
  const { srv, base } = await start(0)
  const res = []
  const check = (nome, ok, extra) => { res.push({ nome, ok }); log({ teste: nome, ok, ...extra }) }
  const goto = async (url) => {
    browser.go(url)
    await waitFor(() => tabs.active.url.startsWith(url) && !tabs.active.loading, 10000)
  }

  browser.go(`${base}/?n=normal`)
  await waitFor(() => !tabs.active.loading, 10000)

  // 1) abre a aba anônima com a tela 10
  browser.run({ type: 'incognito' })
  await waitFor(() => tabs.active.incognito && !tabs.active.loading, 10000)
  await wait(800)
  const tela = await tabs.active.wc.executeJavaScript(`({ t10: !!document.querySelector('.t10'), titulo: document.querySelector('.t10-titulo')?.textContent, foco: document.activeElement?.name })`)
  check('aba anônima abre com a tela 10', tela.t10 && /anônima/.test(tela.titulo), tela)
  check('busca da tela 10 já vem com o cursor', tela.foco === 'q', tela)
  shot('c-anonima')

  // 2) partição só na memória
  const ses = browser.incognitoSession
  check('partição anônima não tem pasta no disco', ses.storagePath === null && !ses.isPersistent(), { storagePath: ses.storagePath })
  check('partição anônima é outra que a normal', ses !== browser.mainSession)

  // 3) navegar pela busca da tela 10
  await tabs.active.wc.executeJavaScript(`(() => { const i = document.querySelector('.t10-busca input'); i.value = ${JSON.stringify(base + '/?n=' + MARCA + '-busca')}; i.form.requestSubmit() })()`)
  await waitFor(() => tabs.active.url.includes(MARCA + '-busca') && !tabs.active.loading, 10000)
  check('a busca da tela 10 navega na própria aba anônima', tabs.active.incognito && tabs.active.url.includes(MARCA))

  // 4) cookies, localStorage, histórico e download com a marca
  await goto(`${base}/cookie?v=${MARCA}`)
  await goto(`${base}/?n=${MARCA}`)
  await tabs.active.wc.executeJavaScript(`localStorage.setItem('k', '${MARCA}'); sessionStorage.setItem('s', '${MARCA}'); document.title = '${MARCA}'`)
  await wait(300)
  const antes = db.listDownloads().length
  tabs.active.wc.downloadURL(`${base}/file.bin?${MARCA}`)
  await wait(2500)
  check('download anônimo não entra no banco', db.listDownloads().length === antes)
  check('nada no histórico', db.queryHistory(MARCA, 10, 0).length === 0)
  const salvo = JSON.stringify(tabs.serialize())
  check('sessão salva não guarda a aba anônima', !salvo.includes(MARCA))

  // 5) força tudo que é gravável a ir para o disco e procura a marca
  await browser.mainSession.flushStorageData()
  ses.flushStorageData()
  await browser.mainSession.cookies.flushStore()
  await wait(1500)
  const ud = app.getPath('userData')
  const noDisco = achaNoDisco(ud)
  check('nada da aba anônima gravado na pasta do perfil', noDisco.length === 0, { arquivos: noDisco })
  const cookiesNormais = await browser.mainSession.cookies.get({ name: 'marca' })
  check('cookie anônimo não vaza para a sessão normal', cookiesNormais.length === 0)

  // 6) fechar a última aba anônima apaga tudo da memória
  browser.run({ type: 'closeTab' })
  await wait(1500)
  const restam = await ses.cookies.get({})
  check('fechar a última aba anônima apaga os cookies dela', restam.length === 0 && !tabs.hasIncognito(), { restam: restam.length })
  browser.run({ type: 'incognito' })
  await waitFor(() => tabs.active.incognito && !tabs.active.loading, 10000)
  await goto(`${base}/?n=volta`)
  const ls = await tabs.active.wc.executeJavaScript(`localStorage.getItem('k')`)
  check('nova aba anônima começa limpa', ls === null, { ls })
  browser.run({ type: 'closeTab' })
  await wait(500)

  // controle: numa aba normal a mesma busca acha a marca (prova que a procura funciona)
  const CONTROLE = 'zzcontrolezz4410'
  await goto(`${base}/cookie?v=${CONTROLE}`)
  await goto(`${base}/?n=${CONTROLE}`)
  await wait(600)
  await browser.mainSession.cookies.flushStore()
  await browser.mainSession.flushStorageData()
  await wait(1500)
  const ctrl = achaNoDisco(ud, CONTROLE)
  check('controle: dados de aba normal aparecem no disco (a procura funciona)', ctrl.length > 0, { arquivos: ctrl })

  srv.close()
  const falhas = res.filter((r) => !r.ok).map((r) => r.nome)
  log({ resumo: `${res.length - falhas.length}/${res.length} ok`, falhas })
  if (falhas.length) throw new Error('falhas na Fase C')
}
