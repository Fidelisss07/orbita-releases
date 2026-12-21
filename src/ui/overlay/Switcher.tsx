// Ctrl+Tab do app: a grade da tela 04 com as abas reais (ordem de uso recente) e miniaturas capturadas.
import { invoke, thumbUrl } from '../shared/api'
import { GradeCtrlTab, PreviaImagem, type AbaCtrlTab } from '../screens/Tela04CtrlTab'
import { useStore } from './store'

export function Switcher() {
  const state = useStore((s) => s.state)
  const { order, index } = useStore((s) => s.switcher)
  if (!state) return null
  const tabs = order.map((id) => state.tabs.find((t) => t.id === id)).filter((t) => !!t)
  const abas: AbaCtrlTab[] = tabs.map((t) => ({
    id: t.id,
    titulo: t.title || t.url,
    url: t.url.startsWith('orbita://') ? undefined : t.url,
    favicon: t.favicon || undefined,
    descartada: t.life === 'discarded',
    anonima: t.incognito,
    previa: <PreviaImagem src={thumbUrl(t.id, t.thumb) || undefined} />
  }))
  return (
    <div className="t04 switcher-layer" role="dialog" aria-label="Alternar abas" onMouseDown={(e) => e.target === e.currentTarget && invoke('ui:close', { name: 'switcher' })}>
      <GradeCtrlTab abas={abas} selecionada={index} onEscolher={(i) => void invoke('switcher:pick', { id: tabs[i].id })} />
    </div>
  )
}
