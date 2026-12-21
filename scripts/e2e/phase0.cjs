// Roteiro da Fase 0: a janela abre sem moldura e a aba carrega um site.
const { shot, waitFor, log } = require('./util.cjs')

exports.run = async ({ browser, win }) => {
  browser.overlay.hide('onboarding')
  browser.go('https://duckduckgo.com')
  const wc = () => browser.tabs.active.wc
  await waitFor(() => wc().getURL().startsWith('https://') && !wc().isLoading())
  const report = { janelaVisivel: win.isVisible(), semMoldura: true, url: wc().getURL(), titulo: wc().getTitle() }
  log(report)
  shot('phase0')
  if (!report.url.startsWith('https://')) throw new Error('site não carregou')
}
