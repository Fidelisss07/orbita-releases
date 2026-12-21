// Peças das configurações detalhadas (abaixo da primeira tela da ficha 06):
// grupos com título, linhas com rótulo e controle, e listas de sites.
import { useState, type ReactNode } from 'react'
import { X, type LucideIcon } from 'lucide-react'
import { Favicon } from './common'
import { BotaoPilula } from './PaginaInterna'
import { paraHost } from './Tela06Configuracoes'

export function GrupoConfig({ id, icone: I, titulo, children }: { id: string; icone: LucideIcon; titulo: string; children: ReactNode }) {
  return (
    <section id={id} className="t06-grupo">
      <h2>
        <span className="t06-cab-ico">
          <I />
        </span>
        {titulo}
      </h2>
      {children}
    </section>
  )
}

export function ItemConfig({ titulo, dica, children, bloco }: { titulo: string; dica?: ReactNode; children?: ReactNode; bloco?: boolean }) {
  return (
    <div className={`t06-item ${bloco ? 'bloco' : ''}`}>
      <div className="t06-item-texto">
        <b>{titulo}</b>
        {dica && <small>{dica}</small>}
      </div>
      {children}
    </div>
  )
}

/** Lista de sites (hosts) com remover e um campo para adicionar. */
export function ListaSites({ itens, onChange, exemplo }: { itens: string[]; onChange: (v: string[]) => void; exemplo: string }) {
  const [v, setV] = useState('')
  const adicionar = () => {
    const h = paraHost(v)
    if (h && /^[a-z0-9.-]+$/.test(h) && !itens.includes(h)) onChange([...itens, h])
    setV('')
  }
  return (
    <div className="t06-sites">
      {itens.length > 0 && (
        <div className="t06-chips">
          {itens.map((h) => (
            <span key={h} className="t06-chip">
              <Favicon url={`https://${h}`} title={h} className="t06-chip-fav" />
              {h}
              <button aria-label={`Remover ${h}`} title="Remover" onClick={() => onChange(itens.filter((x) => x !== h))}>
                <X />
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="t06-sites-novo">
        <input className="orb-campo mono" placeholder={exemplo} value={v} aria-label="Adicionar site" onChange={(e) => setV(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && adicionar()} />
        <BotaoPilula onClick={adicionar} disabled={!v.trim()}>
          Adicionar
        </BotaoPilula>
      </div>
    </div>
  )
}

/** Campo de número com unidade ("30 s"); só salva valores dentro do limite. */
export function CampoNumero({ valor, onChange, unidade, min, max, rotulo }: { valor: number; onChange: (v: number) => void; unidade: string; min: number; max: number; rotulo: string }) {
  const [v, setV] = useState(String(valor))
  const [ultimo, setUltimo] = useState(valor)
  if (valor !== ultimo) {
    setUltimo(valor)
    setV(String(valor))
  }
  const salvar = () => {
    const n = Math.round(Number(v))
    if (Number.isFinite(n) && n >= min && n <= max) onChange(n)
    else setV(String(valor))
  }
  return (
    <span className="t06-numero">
      <input
        className="orb-campo"
        type="number"
        aria-label={rotulo}
        value={v}
        min={min}
        max={max}
        onChange={(e) => setV(e.target.value)}
        onBlur={salvar}
        onKeyDown={(e) => e.key === 'Enter' && salvar()}
      />
      <span>{unidade}</span>
    </span>
  )
}
