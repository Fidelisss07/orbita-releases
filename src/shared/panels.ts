// Painéis laterais: sites que abrem numa coluna ao lado da página (como os mensageiros do Opera GX).

export interface PanelDef {
  id: string
  title: string
  url: string
}

/** Catálogo fixo: só estes endereços podem virar painel. */
export const PANELS: PanelDef[] = [
  { id: 'whatsapp', title: 'WhatsApp', url: 'https://web.whatsapp.com/' },
  { id: 'telegram', title: 'Telegram', url: 'https://web.telegram.org/a/' },
  { id: 'discord', title: 'Discord', url: 'https://discord.com/app' },
  { id: 'spotify', title: 'Spotify', url: 'https://open.spotify.com/' },
  { id: 'instagram', title: 'Instagram', url: 'https://www.instagram.com/direct/inbox/' },
  { id: 'messenger', title: 'Messenger', url: 'https://www.messenger.com/' },
  { id: 'x', title: 'X', url: 'https://x.com/messages' },
  { id: 'chatgpt', title: 'ChatGPT', url: 'https://chatgpt.com/' }
]

export const PANEL_MIN_W = 320
export const PANEL_MAX_W = 720

export function panelById(id: string): PanelDef | undefined {
  return PANELS.find((p) => p.id === id)
}

/** Largura do painel aberta na janela: respeita os limites e deixa ao menos 480 px para a página. */
export function panelWidth(wanted: number, windowWidth: number): number {
  const w = Math.max(PANEL_MIN_W, Math.min(PANEL_MAX_W, Math.round(wanted) || 420))
  return Math.max(0, Math.min(w, windowWidth - 480))
}
