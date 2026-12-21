// Tela 01 — Repouso: só o site em tela cheia e a linha da dock recolhida.
import type { ReactNode } from 'react'
import { IndicadorDock } from './common'

export function Tela01Repouso({ site }: { site: ReactNode }) {
  return (
    <div className="orb-tela">
      {site}
      <IndicadorDock />
    </div>
  )
}
