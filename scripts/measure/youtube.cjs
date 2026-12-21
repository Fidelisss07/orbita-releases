// Teste real de anúncios do YouTube (as listas mudam; resultado só vale para o dia do teste).
const { wait, waitFor, log } = require('../e2e/util.cjs')

const VIDEOS = ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'https://www.youtube.com/watch?v=kJQP7kiw5Fk', 'https://www.youtube.com/watch?v=9bZkp7q19f0']

exports.run = async ({ browser, features }) => {
  const { tabs, settings } = browser
  settings.set('onboardingDone', true)
  await waitFor(() => features.adblock.stats().ready, 120000)
  for (const v of VIDEOS) {
    browser.go(v)
    await waitFor(() => tabs.active.url.startsWith(v) && !tabs.active.loading, 30000)
    await wait(8000)
    const r = await tabs.active.wc.executeJavaScript(`(() => {
      const p = window.ytInitialPlayerResponse || {}
      const player = document.querySelector('#movie_player')
      return {
        titulo: document.title,
        adPlacementsNaResposta: Array.isArray(p.adPlacements) ? p.adPlacements.length : 0,
        playerAds: Array.isArray(p.playerAds) ? p.playerAds.length : 0,
        anuncioTocando: !!(player && player.classList.contains('ad-showing')),
        consentimento: location.host.includes('consent')
      }
    })()`)
    log({ video: v, bloqueadosNaAba: tabs.active.blocked, ...r })
  }
}
