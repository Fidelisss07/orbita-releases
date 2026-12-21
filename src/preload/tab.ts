import { contextBridge, ipcRenderer } from 'electron'

// Preload das abas. Só expõe algo nas páginas internas orbita://; sites comuns não recebem
// nada. O processo principal confere de novo quem enviou (quadro principal, orbita://).
if (location.protocol === 'orbita:') {
  contextBridge.exposeInMainWorld('orbita', {
    invoke(channel: string, payload?: unknown): Promise<unknown> {
      if (typeof channel !== 'string' || channel.length > 64) return Promise.reject(new Error('canal inválido'))
      return ipcRenderer.invoke('orbita:page', channel, payload)
    },
    on(event: string, cb: (data: unknown) => void): () => void {
      const listener = (_e: unknown, name: string, data: unknown): void => {
        if (name === event) cb(data)
      }
      ipcRenderer.on('orbita:event', listener)
      return () => ipcRenderer.removeListener('orbita:event', listener)
    }
  })
}
