import { app } from 'electron'
import path from 'node:path'

const here = import.meta.dirname

/** Pasta com a interface compilada (out/renderer). */
export const rendererDir = path.join(here, '../renderer')
export const preloadDir = path.join(here, '../preload')
export const resourcesDir = app.isPackaged ? process.resourcesPath : path.join(here, '../../resources')

/** URL do servidor do Vite em desenvolvimento, se houver. */
export const devServerUrl = !app.isPackaged ? process.env.ELECTRON_RENDERER_URL : undefined

export const UI_PRELOAD = path.join(preloadDir, 'ui.cjs')
export const TAB_PRELOAD = path.join(preloadDir, 'tab.cjs')
