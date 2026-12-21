import { contextBridge, ipcRenderer } from 'electron'

// API das views de interface. Só um canal IPC fixo para pedidos ('orbita:ui') e um para
// eventos ('orbita:event'); o processo principal valida cada canal lógico e cada mensagem.
// Este arquivo não importa nada do projeto: preload com sandbox precisa ser um arquivo só.
contextBridge.exposeInMainWorld('orbita', {
  invoke(channel: string, payload?: unknown): Promise<unknown> {
    if (typeof channel !== 'string' || channel.length > 64) return Promise.reject(new Error('canal inválido'))
    return ipcRenderer.invoke('orbita:ui', channel, payload)
  },
  on(event: string, cb: (data: unknown) => void): () => void {
    const listener = (_e: unknown, name: string, data: unknown): void => {
      if (name === event) cb(data)
    }
    ipcRenderer.on('orbita:event', listener)
    return () => ipcRenderer.removeListener('orbita:event', listener)
  }
})
