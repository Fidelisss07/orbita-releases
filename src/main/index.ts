import { app, BrowserWindow, nativeTheme } from 'electron'
import path from 'node:path'
import { Browser } from './browser'
import { Database } from './db/Database'
import { registerSchemes } from './protocol'
import { SettingsStore } from './settings'
import { runTestHook } from './testHook'
import { setupFeatures } from './features'
import { selectProfile, setupSystem } from './system'

// Pasta de dados isolada para testes (só fora do app empacotado).
if (!app.isPackaged && process.env.ORBITA_USER_DATA) {
  app.setPath('userData', process.env.ORBITA_USER_DATA)
  app.setPath('downloads', path.join(process.env.ORBITA_USER_DATA, 'Downloads'))
}
// Interface do Chromium (PDF, picture-in-picture, mensagens) e idioma pedido aos sites em português.
app.commandLine.appendSwitch('lang', 'pt-BR')
// Nos testes automáticos: câmera e microfone falsos.
if (!app.isPackaged && process.env.ORBITA_TEST_SCRIPT) app.commandLine.appendSwitch('use-fake-device-for-media-stream')

// Sites como o WhatsApp Web recusam navegadores que se anunciam como "Electron": o user-agent fica igual
// ao do Chrome da mesma versão (sem os nomes Electron e orbita).
app.userAgentFallback = app.userAgentFallback.replace(/ (Electron|orbita)\/\S+/gi, '')

registerSchemes()

// Perfil: cada um tem a própria pasta de dados.
const profile = selectProfile()

// Banco e configurações abrem antes do app ficar pronto: algumas opções viram chaves de linha de comando.
const db = new Database(path.join(app.getPath('userData'), 'orbita.db'))
const settings = new SettingsStore(db)
// Vídeo e som só tocam depois de uma interação com a página (vale a partir da próxima abertura).
if (settings.get().blockAutoplay) app.commandLine.appendSwitch('autoplay-policy', 'document-user-activation-required')

// Uma instância só: links abertos de fora vão para a janela que já existe.
if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  let browser: Browser | null = null

  app.on('second-instance', (_e, argv) => {
    if (!browser) return
    const urls = argv.filter((a) => /^https?:\/\//i.test(a))
    if (urls.length) urls.forEach((u) => browser!.openUrl(u))
    else {
      if (browser.win.isMinimized()) browser.win.restore()
      browser.win.focus()
    }
  })

  app.whenReady().then(() => {
    // Menus nativos, caixas de diálogo e barras de rolagem escuros, combinando com o resto do app.
    nativeTheme.themeSource = 'dark'
    browser = new Browser(db, settings)
    const features = setupFeatures(browser)
    setupSystem(browser, profile)
    browser.start()
    runTestHook({ browser, win: browser.win, features })

    app.on('before-quit', () => {
      browser?.saveNow()
    })
    app.on('will-quit', () => db.close())
  })

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })

  app.on('web-contents-created', (_e, wc) => {
    // Nenhuma view pode ganhar webview nem abrir janelas sem passar pelo nosso tratador.
    wc.on('will-attach-webview', (e) => e.preventDefault())
  })

  void BrowserWindow
}
