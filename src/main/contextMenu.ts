import { clipboard, Menu, type MenuItemConstructorOptions, type WebContents } from 'electron'
import { classifyUrl } from '../shared/url'

export interface MenuActions {
  openInNewTab(url: string, incognito?: boolean): void
  search(text: string): void
  saveAs(url: string): void
  inspect(wc: WebContents, x: number, y: number): void
}

/** Abre o vídeo em picture-in-picture (o do ponto clicado ou o maior da página). */
export function pipScript(x = -1, y = -1): string {
  return `(async () => {
    if (document.pictureInPictureElement) { await document.exitPictureInPicture(); return 'saiu' }
    let v = ${x} >= 0 ? document.elementFromPoint(${x}, ${y}) : null
    if (!(v instanceof HTMLVideoElement)) v = [...document.querySelectorAll('video')].sort((a, b) => b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight)[0]
    if (!v) return 'sem vídeo'
    v.disablePictureInPicture = false
    await v.requestPictureInPicture()
    return 'pip'
  })()`
}

/** Menu de clique direito das páginas. */
export function attachContextMenu(wc: WebContents, actions: MenuActions): void {
  wc.on('context-menu', (_e, p) => {
    const items: MenuItemConstructorOptions[] = []
    const link = p.linkURL && classifyUrl(p.linkURL) === 'allowed' ? p.linkURL : ''
    if (link) {
      items.push(
        { label: 'Abrir link em nova aba', click: () => actions.openInNewTab(link) },
        { label: 'Abrir link em aba anônima', click: () => actions.openInNewTab(link, true) },
        { label: 'Copiar endereço do link', click: () => clipboard.writeText(link) },
        { type: 'separator' }
      )
    }
    if (p.mediaType === 'image' && p.srcURL) {
      items.push(
        { label: 'Abrir imagem em nova aba', click: () => actions.openInNewTab(p.srcURL) },
        { label: 'Salvar imagem como…', click: () => actions.saveAs(p.srcURL) },
        { label: 'Copiar imagem', click: () => wc.copyImageAt(p.x, p.y) },
        { label: 'Copiar endereço da imagem', click: () => clipboard.writeText(p.srcURL) },
        { type: 'separator' }
      )
    }
    if (p.mediaType === 'video') {
      items.push(
        { label: 'Picture-in-picture', click: () => void wc.executeJavaScript(pipScript(p.x, p.y), true).catch(() => undefined) },
        { label: p.mediaFlags.isPaused ? 'Tocar' : 'Pausar', click: () => wc.executeJavaScript(`(() => { const v = document.elementFromPoint(${p.x}, ${p.y}); if (v instanceof HTMLVideoElement) v.paused ? v.play() : v.pause() })()`, true) },
        { label: p.mediaFlags.isMuted ? 'Ativar som' : 'Silenciar', click: () => wc.executeJavaScript(`(() => { const v = document.elementFromPoint(${p.x}, ${p.y}); if (v instanceof HTMLVideoElement) v.muted = !v.muted })()`) },
        { type: 'separator' }
      )
    }
    if (p.isEditable) {
      for (const s of p.dictionarySuggestions.slice(0, 4)) items.push({ label: s, click: () => wc.replaceMisspelling(s) })
      if (p.dictionarySuggestions.length) items.push({ type: 'separator' })
      items.push(
        { label: 'Desfazer', role: 'undo', enabled: p.editFlags.canUndo },
        { label: 'Refazer', role: 'redo', enabled: p.editFlags.canRedo },
        { type: 'separator' },
        { label: 'Recortar', role: 'cut', enabled: p.editFlags.canCut },
        { label: 'Copiar', role: 'copy', enabled: p.editFlags.canCopy },
        { label: 'Colar', role: 'paste', enabled: p.editFlags.canPaste },
        { label: 'Selecionar tudo', role: 'selectAll' },
        { type: 'separator' }
      )
    } else if (p.selectionText.trim()) {
      const text = p.selectionText.trim()
      items.push(
        { label: 'Copiar', role: 'copy' },
        { label: `Pesquisar “${text.length > 30 ? text.slice(0, 30) + '…' : text}”`, click: () => actions.search(text) },
        { type: 'separator' }
      )
    }
    if (!link && !p.isEditable && !p.selectionText.trim() && p.mediaType === 'none') {
      items.push(
        { label: 'Voltar', enabled: wc.navigationHistory.canGoBack(), click: () => wc.navigationHistory.goBack() },
        { label: 'Avançar', enabled: wc.navigationHistory.canGoForward(), click: () => wc.navigationHistory.goForward() },
        { label: 'Recarregar', click: () => wc.reload() },
        { type: 'separator' },
        { label: 'Imprimir…', click: () => wc.print() },
        { type: 'separator' }
      )
    }
    items.push({ label: 'Inspecionar', click: () => actions.inspect(wc, p.x, p.y) })
    Menu.buildFromTemplate(items).popup()
  })
}
