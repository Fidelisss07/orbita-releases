// As telas de tela cheia (roda, Ctrl+Tab, boas-vindas) foram desenhadas em 1920×1080.
// Na janela real elas são desenhadas nesse tamanho de referência e reduzidas por igual,
// então ficam na mesma proporção do desenho em qualquer tamanho de janela, sem cortar nada.
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'

const REF_W = 1920
const REF_H = 1080

export function escalaPara(w: number, h: number): number {
  if (w <= 0 || h <= 0) return 1
  return Math.max(0.4, Math.min(1, w / REF_W, h / REF_H))
}

function useJanela(): [number, number] {
  const [t, setT] = useState<[number, number]>(() => [window.innerWidth, window.innerHeight])
  useEffect(() => {
    const f = () => setT([window.innerWidth, window.innerHeight])
    window.addEventListener('resize', f)
    return () => window.removeEventListener('resize', f)
  }, [])
  return t
}

/** `topo`: altura reservada para a barra fixa (a tela cheia começa abaixo dela). */
export function Escala({ topo = 0, style: extra, children }: { topo?: number; style?: CSSProperties; children: ReactNode }) {
  const [w, h0] = useJanela()
  const h = Math.max(1, h0 - topo)
  const s = escalaPara(w, h)
  const style = {
    position: 'fixed',
    left: 0,
    top: topo,
    width: w / s,
    height: h / s,
    transform: `scale(${s})`,
    transformOrigin: '0 0',
    '--vh': `${h / s / 100}px`,
    '--vw': `${w / s / 100}px`,
    ...extra
  } as CSSProperties
  return (
    <div className="escala" style={style}>
      {children}
    </div>
  )
}
