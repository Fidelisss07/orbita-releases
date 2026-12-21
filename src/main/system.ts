import fs from 'node:fs'
import path from 'node:path'
import { app, net, shell } from 'electron'
import { addProfile, parseProfiles, profileDir, type ProfilesFile } from '../shared/profiles'
import { newerVersion } from '../shared/version'
import type { Browser } from './browser'

// ---------------------------------------------------------------- perfis

/** Pasta raiz de dados (o perfil padrão mora nela; os outros em profiles/<nome>). */
let baseDir = ''

function profilesPath(): string {
  return path.join(baseDir, 'profiles.json')
}

export function readProfiles(): ProfilesFile {
  try {
    return parseProfiles(JSON.parse(fs.readFileSync(profilesPath(), 'utf8')))
  } catch {
    return parseProfiles(null)
  }
}

function writeProfiles(f: ProfilesFile): void {
  fs.mkdirSync(baseDir, { recursive: true })
  fs.writeFileSync(profilesPath(), JSON.stringify(f, null, 2))
}

/**
 * Escolhe a pasta de dados do perfil atual. Precisa rodar antes do app ficar pronto.
 * `--perfil=Nome` na linha de comando abre outro perfil sem trocar o padrão.
 */
export function selectProfile(): string {
  baseDir = app.getPath('userData')
  const f = readProfiles()
  const arg = process.argv.find((a) => a.startsWith('--perfil='))?.slice(9)
  const current = arg && f.list.includes(arg) ? arg : f.current
  const dir = profileDir(current)
  if (dir) {
    const full = path.join(baseDir, 'profiles', dir)
    fs.mkdirSync(full, { recursive: true })
    app.setPath('userData', full)
  }
  return current
}

// ---------------------------------------------------------------- versões

async function latestElectron(): Promise<string> {
  const r = await net.fetch('https://registry.npmjs.org/electron/latest', { headers: { accept: 'application/json' } })
  if (!r.ok) throw new Error('HTTP ' + r.status)
  const j = (await r.json()) as { version?: string }
  if (!j.version) throw new Error('resposta sem versão')
  return j.version
}

// ---------------------------------------------------------------- liga tudo

export function setupSystem(browser: Browser, profile: string): void {
  const { db } = browser

  browser.onPage('profiles:list', () => ({ ...readProfiles(), current: profile }))
  browser.onPage('profiles:create', (p: { name: string }) => {
    const f = addProfile(readProfiles(), p.name)
    writeProfiles(f)
    return { ...f, current: profile }
  })
  browser.onPage('profiles:switch', (p: { name: string }) => {
    const f = readProfiles()
    if (!f.list.includes(p.name)) throw new Error('perfil não existe')
    if (p.name === profile) return
    writeProfiles({ ...f, current: p.name })
    browser.saveNow()
    app.relaunch({ args: process.argv.slice(1).filter((a) => !a.startsWith('--perfil=')) })
    app.exit(0)
  })

  // Navegador padrão: o Windows não deixa um app se definir sozinho. O instalador registra o Orbita
  // como navegador (build/installer.nsh) e aqui abrimos a tela de apps padrão do Windows.
  browser.onPage('app:setDefault', async () => {
    if (process.platform !== 'win32') {
      app.setAsDefaultProtocolClient('http')
      app.setAsDefaultProtocolClient('https')
      return 'Pedido enviado ao sistema'
    }
    if (!app.isPackaged) return 'Disponível no app instalado'
    await shell.openExternal('ms-settings:defaultapps?registeredAppUser=Orbita')
    return 'Escolha o Orbita nas configurações do Windows'
  })

  // Atualização automática (electron-updater, releases do GitHub). Só no app instalado.
  let updateStatus = ''
  let baixada = '' // versão já baixada: não baixa nem avisa de novo até fechar
  const checkUpdate = async (): Promise<string> => {
    if (!app.isPackaged) return 'Atualização automática só funciona no app instalado'
    if (baixada) return updateStatus
    try {
      const { autoUpdater } = await import('electron-updater')
      autoUpdater.autoDownload = true
      autoUpdater.autoInstallOnAppQuit = true
      autoUpdater.removeAllListeners('update-downloaded')
      autoUpdater.on('update-downloaded', (info) => {
        if (baixada === info.version) return
        baixada = info.version
        updateStatus = `Orbita ${info.version} pronto: a atualização entra quando você fechar o navegador`
        browser.toast(updateStatus)
      })
      const r = await autoUpdater.checkForUpdates()
      if (r && r.isUpdateAvailable) return (updateStatus = `Baixando a versão ${r.updateInfo.version}…`)
      return (updateStatus = 'Você já está na versão mais recente')
    } catch (e) {
      return (updateStatus = 'Não foi possível procurar atualização: ' + (e instanceof Error ? e.message : String(e)))
    }
  }
  browser.onPage('app:checkUpdate', () => checkUpdate())

  // Aviso de Electron novo (o Chromium dele recebe correções de segurança). Confere uma vez por dia.
  const checkElectron = async (notify: boolean): Promise<{ current: string; latest: string; newer: boolean }> => {
    const current = process.versions.electron
    const latest = await latestElectron()
    const newer = newerVersion(latest, current)
    db.set('electronCheck', { at: Date.now(), latest })
    if (newer && notify && db.get<string>('electronWarned') !== latest) {
      db.set('electronWarned', latest)
      browser.toast(`Electron ${latest} disponível (o Orbita usa ${current}). Atualize para receber correções de segurança.`)
    }
    return { current, latest, newer }
  }
  browser.onPage('electron:checkVersion', () => checkElectron(false))

  const daily = () => {
    const last = db.get<{ at: number }>('electronCheck')?.at ?? 0
    if (Date.now() - last > 24 * 3600 * 1000) void checkElectron(true).catch(() => undefined)
  }
  if (!process.env.ORBITA_TEST_SCRIPT) setTimeout(daily, 15_000).unref()
  setInterval(daily, 6 * 3600 * 1000).unref()

  // Atualização: confere ao abrir e a cada hora (é só uma consulta pequena ao GitHub). Achando versão
  // nova, baixa em segundo plano e instala sozinha quando o navegador for fechado.
  if (app.isPackaged && !process.env.ORBITA_TEST_SCRIPT) {
    setTimeout(() => void checkUpdate(), 20_000).unref()
    setInterval(() => void checkUpdate(), 3600 * 1000).unref()
  }
}
