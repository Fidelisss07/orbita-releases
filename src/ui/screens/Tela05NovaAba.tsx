// Tela 05 — Nova aba: marca, relógio, busca, 8 atalhos e indicadores no rodapé.
import type { ComponentType } from 'react'
import { Search, Shield, Cpu, type LucideProps } from 'lucide-react'
import { ASSETS } from './assets'
import { Favicon, Marca } from './common'
import './tela05.css'

export interface Atalho {
  titulo: string
  url: string
  /** Ícone Lucide; sem ele, usa o favicon do site. */
  icone?: ComponentType<LucideProps>
  favicon?: string
}

export interface NovaAbaProps {
  hora: string
  data: string
  atalhos: Atalho[]
  selecionado?: number
  /** Textos dos indicadores já formatados; cada um só aparece se houver valor medido. */
  bloqueadosHoje?: string
  ramEconomizada?: string
  onBuscar?: (q: string) => void
  onAtalho?: (url: string) => void
}

export function Tela05NovaAba({ hora, data, atalhos, selecionado = -1, bloqueadosHoje, ramEconomizada, onBuscar, onAtalho }: NovaAbaProps) {
  return (
    <div className="orb-tela t05" style={{ backgroundImage: `url(${ASSETS.bgNovaAba})` }}>
      <Marca className="t05-marca" />
      <div className="t05-relogio">{hora}</div>
      <div className="t05-data">
        <i />
        <span>{data}</span>
        <i />
      </div>
      <form
        className="t05-busca"
        onSubmit={(e) => {
          e.preventDefault()
          const q = new FormData(e.currentTarget).get('q')
          if (q) onBuscar?.(String(q))
        }}
      >
        <Search />
        <span className="t05-sep" />
        <input name="q" autoFocus placeholder="Pesquisar ou digitar endereço" spellCheck={false} autoComplete="off" />
      </form>
      <div className="t05-atalhos">
        {atalhos.slice(0, 8).map((a, i) => (
          <a
            key={a.url + a.titulo}
            href={a.url}
            className={`t05-atalho ${i === selecionado ? 'sel' : ''}`}
            onClick={(e) => {
              if (!onAtalho) return
              e.preventDefault()
              onAtalho(a.url)
            }}
          >
            {a.icone ? <a.icone strokeWidth={1.5} /> : <Favicon src={a.favicon} url={a.url} title={a.titulo} className="t05-fav" />}
            <span>{a.titulo}</span>
          </a>
        ))}
      </div>
      <div className="t05-indicadores">
        {bloqueadosHoje && (
          <div className="t05-ind">
            <Shield /> {bloqueadosHoje}
          </div>
        )}
        {ramEconomizada && (
          <div className="t05-ind">
            <Cpu /> {ramEconomizada}
          </div>
        )}
      </div>
    </div>
  )
}
