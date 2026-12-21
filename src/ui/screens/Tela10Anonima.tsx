// Tela 10 — Aba anônima: aviso de privacidade e busca com identidade magenta.
import { Search } from 'lucide-react'
import { IndicadorDock } from './common'
import { ASSETS } from './assets'
import './tela10.css'

export function Tela10Anonima({ onBuscar, nota, focar }: { onBuscar?: (texto: string) => void; nota?: string; focar?: boolean }) {
  return (
    <div className="orb-tela t10" style={{ backgroundImage: `url(${ASSETS.bgAnonima})` }}>
      <img className="t10-ilustracao" src={ASSETS.iconeAnonimo} alt="" />
      <h1 className="t10-titulo">Você está navegando de forma anônima</h1>
      <p className="t10-texto">Seu histórico de navegação, cookies e dados de sites não são salvos neste dispositivo.</p>
      <form
        className="t10-busca"
        onSubmit={(e) => {
          e.preventDefault()
          const v = new FormData(e.currentTarget).get('q')
          if (typeof v === 'string' && v.trim()) onBuscar?.(v.trim())
        }}
      >
        <Search />
        <input name="q" autoFocus={focar} spellCheck={false} autoComplete="off" placeholder="Pesquisar ou digitar endereço" aria-label="Pesquisar ou digitar endereço" />
      </form>
      {nota && <p className="t10-nota">{nota}</p>}
      <IndicadorDock anonimo />
    </div>
  )
}
