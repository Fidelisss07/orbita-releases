// Roda de abas do app: o leque da tela 03 com as abas reais e as miniaturas capturadas.
import { useEffect, useRef, useState } from 'react'
import { invoke, thumbUrl } from '../shared/api'
import { RodaAbas, type AbaRoda } from '../screens/Tela03RodaAbas'
import { MAX_RODA, offsetInicial } from '../screens/leque'
import { useStore } from './store'

function tempoFecha(): number {
  const v = getComputedStyle(document.documentElement).getPropertyValue('--a-roda-fecha').trim()
  const ms = parseFloat(v)
  return Number.isFinite(ms) ? (v.endsWith('ms') ? ms : ms * 1000) : 600
}

export function Dock() {
  const state = useStore((s) => s.state)
  const tabs = state?.tabs ?? []
  const activeIndex = tabs.findIndex((t) => t.id === state?.activeId)
  const [offset, setOffset] = useState(() => offsetInicial(tabs.length, activeIndex))
  const leaveTimer = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (leaveTimer.current) clearTimeout(leaveTimer.current)
    },
    []
  )

  const maxOffset = Math.max(0, tabs.length - MAX_RODA)
  const off = Math.min(offset, maxOffset)
  const visible = tabs.slice(off, off + MAX_RODA)
  const close = () => void invoke('ui:close', { name: 'dock' })

  // Fecha ~600 ms (token --a-roda-fecha) depois que o mouse sai da região do leque.
  const onMove = (e: React.MouseEvent) => {
    const inside = e.clientY > window.innerHeight * 0.48
    if (inside) {
      if (leaveTimer.current) clearTimeout(leaveTimer.current)
      leaveTimer.current = null
    } else if (!leaveTimer.current) {
      leaveTimer.current = window.setTimeout(close, tempoFecha())
    }
  }

  const onWheel = (e: React.WheelEvent) => {
    if (maxOffset === 0) return
    setOffset((o) => Math.max(0, Math.min(maxOffset, Math.min(o, maxOffset) + (e.deltaY > 0 ? 1 : -1))))
  }

  const abas: AbaRoda[] = visible.map((t) => ({
    id: t.id,
    titulo: t.title || t.url,
    url: t.url,
    favicon: t.favicon || undefined,
    orbita: t.url.startsWith('orbita://') && !t.favicon,
    miniatura: thumbUrl(t.id, t.thumb) || undefined,
    fixada: t.pinned,
    descartada: t.life === 'discarded',
    audivel: t.audible,
    mudo: t.muted,
    anonima: t.incognito
  }))

  return (
    <div
      className="t03 dock-layer"
      onMouseMove={onMove}
      onWheel={onWheel}
      onMouseDown={(e) => {
        const alvo = e.target as HTMLElement
        if (alvo === e.currentTarget || alvo.classList.contains('t03-escurece') || alvo.classList.contains('t03-faixa') || alvo.classList.contains('t03-base')) close()
      }}
    >
      <RodaAbas
        abas={abas}
        destaque={state?.activeId}
        antes={off}
        depois={Math.max(0, tabs.length - off - visible.length)}
        onAtivar={(id) => void invoke('tabs:activate', { id })}
        onFechar={(id) => void invoke('tabs:close', { id })}
        onFixar={(id, pinned) => void invoke('tabs:pin', { id, pinned })}
        onSom={(id, muted) => void invoke('tabs:mute', { id, muted })}
        onNova={() => void invoke('tabs:new', {})}
        onMaisAntes={() => setOffset((o) => Math.max(0, o - MAX_RODA))}
        onMaisDepois={() => setOffset((o) => Math.min(maxOffset, o + MAX_RODA))}
      />
    </div>
  )
}
