// Tela 02 — Barra do topo: aparece por cima do site quando o mouse encosta no topo.
import type { ReactNode } from 'react'
import { AnimatePresence } from 'framer-motion'
import { BarraTopo, IndicadorDock, type BarraTopoProps } from './common'

export function Tela02BarraTopo({ site, barra, aberta = true }: { site: ReactNode; barra: BarraTopoProps; aberta?: boolean }) {
  return (
    <div className="orb-tela">
      {site}
      <AnimatePresence>{aberta && <BarraTopo key="barra" {...barra} />}</AnimatePresence>
      <IndicadorDock />
    </div>
  )
}
