// Roteiro de aceite da Fase B: páginas orbita:// em português com dados reais
// (histórico, favoritos, downloads e configurações), sugestões locais e segurança dos canais.
// Passo "a" faz tudo; passo "b" (mesma pasta de dados) confere que as configurações ficaram salvas.
const electron = require('electron')
const { wait, waitFor, shot, log } = require('./util.cjs')
const { start } = require('./server.cjs')

exports.run = async ({ browser, features }) => {
  const { tabs, db, settings } = browser
  settings.set('onboardingDone', true)
  browser.hideOverlay('onboarding')
  const results = {}
  const check = (name, ok, extra) => {
    results[name] = !!ok
    log({ teste: name, ok: !!ok, ...(extra || {}) })
  }
  const wc = () => tabs.active.wc
  const js = (code) => wc().executeJavaScript(code, true)
  const goto = async (url) => {
    browser.go(url)
    await waitFor(() => tabs.active.url.startsWith(url.split('#')[0]) && !tabs.active.loading, 15000)
    await wait(900)
  }
  const click = (sel) => js(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.click(); return true })()`)
  const clickText = (sel, text) =>
    js(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find(x => x.textContent.trim() === ${JSON.stringify(text)}); if (!e) return false; e.click(); return true })()`)
  const type = (sel, value) =>
    js(`(() => { const i = document.querySelector(${JSON.stringify(sel)}); if (!i) return false; const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, ${JSON.stringify(value)}); i.dispatchEvent(new Event('input', { bubbles: true })); return true })()`)
  const choose = (label, value) =>
    js(`(() => { const s = document.querySelector('select[aria-label=${JSON.stringify(label)}]'); if (!s) return false; const set = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set; set.call(s, ${JSON.stringify(String(value))}); s.dispatchEvent(new Event('change', { bubbles: true })); return true })()`)
  const count = (sel) => js(`document.querySelectorAll(${JSON.stringify(sel)}).length`)

  if ((process.env.ORBITA_STEP || 'a') === 'b') {
    const s = settings.get()
    check('configurações continuam salvas depois de reabrir', s.rest.enabled === false && s.searchEngine === 'brave' && s.theme.accent === '#7b3cff' && s.rest.neverSleep.includes('meet.google.com'), {
      descanso: s.rest.enabled,
      busca: s.searchEngine,
      cor: s.theme.accent,
      nuncaDormir: s.rest.neverSleep
    })
    await goto('orbita://configuracoes/')
    const motor = await js(`document.querySelector('select[aria-label="Motor de busca"]').value`)
    const cor = await js(`document.querySelector('.t06-cor.ativa')?.getAttribute('aria-label')`)
    check('a página de configurações mostra os valores salvos', motor === 'brave' && cor === 'roxo', { motor, cor })
    return finish(results)
  }

  const { srv, base } = await start(0)

  // 1) Endereços em português (e os antigos continuam abrindo)
  const paginas = [
    ['orbita://historico/', 'Histórico'],
    ['orbita://favoritos/', 'Favoritos'],
    ['orbita://downloads/', 'Downloads'],
    ['orbita://configuracoes/', 'Configurações']
  ]
  const abertas = []
  for (const [url, nome] of paginas) {
    await goto(url)
    abertas.push((await js(`document.querySelector('.orb-int-item.ativo')?.textContent.trim()`)) === nome)
  }
  await goto('orbita://history/')
  const antigo = (await js(`document.querySelector('.orb-int-item.ativo')?.textContent.trim()`)) === 'Histórico'
  check('orbita://historico, favoritos, downloads e configuracoes abrem a tela certa', abertas.every(Boolean) && antigo, { abertas, antigo })
  await goto('orbita://newtab/')
  browser.openInternal('history')
  await wait(500)
  check('atalho do histórico abre orbita://historico', tabs.active.url === 'orbita://historico/', { url: tabs.active.url })

  // 2) Histórico: lista do banco, busca, remover e limpar
  const now = Date.now()
  const visitas = [
    ['https://www.youtube.com/', 'YouTube'],
    ['https://github.com/electron/electron', 'GitHub - electron/electron'],
    ['https://pt.wikipedia.org/wiki/Orbita', 'Órbita – Wikipédia'],
    ['https://www.figma.com/', 'Figma']
  ]
  visitas.forEach(([u, t], i) => db.addVisit(u, t, now - (i + 1) * 60_000))
  await goto(`${base}/?n=historico-unico`)
  await goto('orbita://historico/')
  const linhas = await count('.t08-linha')
  await type('.t08-busca input', 'historico-unico')
  await wait(700)
  const filtradas = await count('.t08-linha')
  check('histórico mostra as visitas do banco e a busca filtra', linhas >= 5 && filtradas === 1, { linhas, filtradas })
  shot('B-historico-busca')
  await type('.t08-busca input', '')
  await wait(700)
  const antes = db.countHistory()
  await click('.t08-linha .orb-menu button')
  await wait(200)
  await clickText('.orb-menu-lista button', 'Remover do histórico')
  await wait(600)
  check('remover uma visita apaga do banco', db.countHistory() === antes - 1 && (await count('.t08-linha')) === linhas - 1, { antes, depois: db.countHistory() })
  shot('B-historico')
  await click('.orb-int-acao')
  await wait(400)
  const dialogo = await count('.orb-dialogo')
  shot('B-historico-limpar')
  await clickText('.orb-dialogo .orb-pilula', 'Limpar agora')
  await wait(800)
  check('limpar dados de navegação (últimas 24 horas) apaga o histórico', dialogo === 1 && db.countHistory() === 0 && (await count('.t08-linha')) === 0, {
    restantes: db.countHistory()
  })

  // 3) Favoritos: estrela, nova pasta, mover, entrar na pasta, excluir; endereço inválido recusado
  await goto(`${base}/?n=fav`)
  const favUrl = tabs.active.url
  browser.run({ type: 'bookmark' })
  db.addBookmark('DuckDuckGo', 'https://duckduckgo.com/', null)
  await goto('orbita://favoritos/')
  const favLinhas = await count('.tfav-linha')
  await click('.orb-int-acao')
  await wait(300)
  await type('.orb-dialogo input', 'Trabalho')
  await wait(100)
  await clickText('.orb-dialogo .orb-pilula', 'Criar')
  await wait(700)
  const pasta = db.listBookmarks().find((b) => b.url === null && b.title === 'Trabalho')
  check('favoritos: lista do banco e cria pasta', favLinhas === 2 && !!pasta, { linhas: favLinhas, pasta: !!pasta })
  const fav = db.findBookmark(favUrl)
  await js(`[...document.querySelectorAll('.tfav-linha')].find(l => l.querySelector('.t08-url').title === ${JSON.stringify(favUrl)})?.querySelector('[aria-label=Editar]').click()`)
  await wait(300)
  await choose('Pasta', pasta.id)
  await wait(100)
  shot('B-favoritos-editar')
  await clickText('.tfav-editor .orb-pilula', 'Salvar')
  await wait(600)
  const movido = db.findBookmark(favUrl)
  await js(`[...document.querySelectorAll('.tfav-linha')].find(l => l.textContent.includes('Trabalho'))?.querySelector('.t08-titulo').click()`)
  await wait(400)
  const dentro = await js(`[...document.querySelectorAll('.tfav-linha .t08-url')].map(e => e.title)`)
  check('favoritos: editar move para a pasta e a pasta abre', movido && movido.parentId === pasta.id && dentro.length === 1 && dentro[0] === favUrl, { pai: movido && movido.parentId, dentro })
  shot('B-favoritos-pasta')
  await click('.tfav-linha [aria-label=Excluir]')
  await wait(600)
  const invalido = await js(`window.orbita.invoke('bookmarks:update', { id: ${fav.id}, url: 'javascript:alert(1)' }).then(() => 'aceitou', () => 'recusou')`)
  check('favoritos: excluir apaga do banco e endereço javascript: é recusado', !db.findBookmark(favUrl) && invalido === 'recusou', { invalido })
  await click('.tfav-caminho button')
  await wait(400)
  shot('B-favoritos')

  // 4) Downloads: pausar, continuar, cancelar; abrir e mostrar na pasta
  const chamadas = []
  try {
    electron.shell.showItemInFolder = (p) => chamadas.push(['pasta', p])
    electron.shell.openPath = async (p) => (chamadas.push(['abrir', p]), '')
  } catch (e) {
    log('não deu para observar o shell: ' + e.message)
  }
  await goto(`${base}/download`)
  await js("document.getElementById('d').click()")
  await waitFor(() => features.downloads.list().some((d) => d.state === 'completed'), 15000)
  wc().downloadURL(`${base}/lento.zip`)
  await waitFor(() => features.downloads.list().some((d) => d.filename.startsWith('projeto-orbita') && d.received > 0), 10000)
  await goto('orbita://downloads/')
  await wait(800)
  const lento = () => features.downloads.list().find((d) => d.filename.startsWith('projeto-orbita'))
  shot('B-downloads')
  await click('.t09-ativo [aria-label=Pausar]')
  await waitFor(() => lento().state === 'paused', 4000)
  const pausado = lento().state
  await wait(500)
  const botaoContinuar = await count('.t09-ativo [aria-label=Continuar]')
  shot('B-downloads-pausado')
  await click('.t09-ativo [aria-label=Continuar]')
  await waitFor(() => lento().state === 'progressing', 4000)
  const retomado = lento().state
  check('downloads: pausar e continuar', pausado === 'paused' && botaoContinuar === 1 && retomado === 'progressing', { pausado, retomado })
  await click('.t09-ativo [aria-label=Cancelar]')
  await waitFor(() => lento().state === 'cancelled', 4000)
  await wait(700)
  const falhos = await js(`document.body.innerText.includes('Cancelados ou com erro (1)')`)
  check('downloads: cancelar move para "Cancelados ou com erro"', lento().state === 'cancelled' && falhos, { estado: lento().state })
  await clickText('.t09-linha .t09-pill', 'Abrir')
  await clickText('.t09-linha .t09-pill', 'Mostrar na pasta')
  await wait(500)
  check('downloads: Abrir e Mostrar na pasta chamam o sistema com o arquivo', chamadas.some((c) => c[0] === 'abrir' && c[1].endsWith('relatorio-orbita.bin')) && chamadas.some((c) => c[0] === 'pasta' && c[1].endsWith('relatorio-orbita.bin')), { chamadas })
  shot('B-downloads-fim')

  // 5) Configurações: mudar na tela salva no banco
  await goto('orbita://configuracoes/')
  const indicadores = await count('.t06-indicadores')
  check('indicadores sem medição ficam escondidos', indicadores === 0 || browser.stats.blockedToday() > 0 || browser.stats.freedTodayKb() > 0, { indicadores, bloqueados: browser.stats.blockedToday() })
  await click('[role=switch][aria-label="Modo descanso"]')
  await choose('Motor de busca', 'brave')
  await choose('Congelar abas após', 60)
  await click('.t06-cor-roxo')
  await click('.t06-chip-mais')
  await wait(200)
  await type('.t06-chip-campo', 'https://Meet.google.com/abc')
  await js(`document.querySelector('.t06-chip-campo').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))`)
  await wait(700)
  const salvo = db.get('settings')
  const acento = await js(`getComputedStyle(document.documentElement).getPropertyValue('--c-acento').trim()`)
  check(
    'configurações: interruptor, seletores, cor e "nunca dormir" salvam no banco',
    salvo.rest.enabled === false && salvo.searchEngine === 'brave' && salvo.rest.hiddenFreezeSec === 60 && salvo.theme.accent === '#7b3cff' && salvo.rest.neverSleep.includes('meet.google.com') && acento === '#7b3cff',
    { descanso: salvo.rest.enabled, busca: salvo.searchEngine, congelar: salvo.rest.hiddenFreezeSec, cor: salvo.theme.accent, acento, nunca: salvo.rest.neverSleep }
  )
  shot('B-configuracoes')
  await goto('orbita://configuracoes/#privacidade')
  await wait(400)
  const rolou = await js(`document.querySelector('.orb-int-rolagem').scrollTop`)
  check('orbita://configuracoes/#privacidade rola até a seção', rolou > 200, { rolou })
  shot('B-configuracoes-privacidade')

  // 6) Sugestões só do histórico, favoritos e abas (nada de servidor de busca)
  db.addVisit('https://orbita-exemplo.dev/docs', 'Documentação Orbita', Date.now())
  db.addBookmark('Orbita no GitHub', 'https://github.com/orbita', null)
  const sug = browser.suggest('orbita')
  const tipos = [...new Set(sug.map((s) => s.type))]
  check('sugestões da barra vêm do histórico e dos favoritos', tipos.includes('history') && tipos.includes('bookmark') && tipos.every((t) => ['url', 'search', 'history', 'bookmark', 'tab'].includes(t)), { tipos })

  // 7) Segurança: cada página só usa os canais dela
  await goto('orbita://historico/')
  const negado = await js(`window.orbita.invoke('settings:set', { path: 'searchEngine', value: 'google' }).then(() => 'aceitou', () => 'recusou')`)
  await goto('orbita://favoritos/')
  const negado2 = await js(`window.orbita.invoke('data:clear', { cookies: true, cache: true, history: true, downloads: true }).then(() => 'aceitou', () => 'recusou')`)
  const formato = await js(`window.orbita.invoke('history:delete', { id: 'x' }).then(() => 'aceitou', () => 'recusou')`)
  check('canais com lista fixa: página sem acesso e formato errado são recusados', negado === 'recusou' && negado2 === 'recusou' && formato === 'recusou', { negado, negado2, formato })

  browser.saveNow()
  srv.close()
  finish(results)
}

function finish(results) {
  const failed = Object.entries(results).filter(([, ok]) => !ok)
  log({ resumo: `${Object.keys(results).length - failed.length}/${Object.keys(results).length} ok`, falhas: failed.map(([n]) => n) })
  if (failed.length) throw new Error('falhas na Fase B')
}
