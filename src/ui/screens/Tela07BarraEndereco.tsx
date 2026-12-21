// Tela 07 — Barra de endereço em foco, com sugestões agrupadas sobre o site desfocado.
// `PainelEndereco` é a peça usada no app (campo de verdade + lista); `Tela07BarraEndereco` monta a tela da ficha.
// Busca padrão: DuckDuckGo. Sugestões só de dados locais (histórico, favoritos, abas abertas).
import { useRef, type KeyboardEvent, type ReactNode, type RefObject } from 'react'
import { motion } from 'framer-motion'
import { ArrowRightLeft, Clock, Copy, CornerDownLeft, Globe, PanelTop, Search, Star } from 'lucide-react'
import { Favicon, IndicadorDock } from './common'
import { ASSETS } from './assets'
import { EASE, tokenS } from './motion'
import './tela07.css'

export type TipoSugestao = 'pesquisa' | 'url' | 'historico' | 'favorito' | 'aba'

export interface ItemSugestao {
  tipo: TipoSugestao
  titulo: string
  /** Endereço como deve aparecer (sem https://). */
  url: string
  /** Texto após o travessão nas pesquisas ("Pesquisar no DuckDuckGo"). */
  detalhe?: string
  quando?: string
  favicon?: string
  /** Página do próprio Orbita (usa o símbolo do asset). */
  orbita?: boolean
}

const GRUPOS: { tipos: TipoSugestao[]; rotulo: string; Icone: typeof Search }[] = [
  { tipos: ['pesquisa', 'url'], rotulo: 'Pesquisar', Icone: Search },
  { tipos: ['historico'], rotulo: 'Histórico', Icone: Clock },
  { tipos: ['favorito'], rotulo: 'Favoritos', Icone: Star },
  { tipos: ['aba'], rotulo: 'Abas abertas', Icone: Copy }
]

/** Ordem em que os itens aparecem (e em que as setas andam). */
export function ordenarSugestoes(itens: ItemSugestao[]): ItemSugestao[] {
  return GRUPOS.flatMap((g) => itens.filter((i) => g.tipos.includes(i.tipo)))
}

function IconePagina({ p }: { p: ItemSugestao }) {
  if (p.orbita) return <img className="t07-fav" src={ASSETS.logoSimbolo} alt="" />
  return <Favicon src={p.favicon} url={/^https?:/.test(p.url) ? p.url : `https://${p.url}`} title={p.titulo} className="t07-fav" />
}

export interface PainelEnderecoProps {
  valor: string
  onValor?: (v: string) => void
  onTecla?: (e: KeyboardEvent<HTMLInputElement>) => void
  inputRef?: RefObject<HTMLInputElement | null>
  /** Já na ordem de `ordenarSugestoes`. */
  itens: ItemSugestao[]
  selecionada?: number
  onPassar?: (i: number) => void
  onEscolher?: (i: number, novaAba: boolean) => void
  anonima?: boolean
}

export function PainelEndereco({ valor, onValor, onTecla, inputRef, itens, selecionada = 0, onPassar, onEscolher, anonima = false }: PainelEnderecoProps) {
  const proprio = useRef<HTMLInputElement>(null)
  const ref = inputRef ?? proprio
  return (
    <motion.div
      className={`t07-painel ${anonima ? 'anonima' : ''}`}
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: tokenS('--a-barra-topo', 180), ease: EASE }}
    >
      <label className="t07-campo">
        <Search />
        <input
          ref={ref}
          className="t07-consulta"
          value={valor}
          spellCheck={false}
          autoComplete="off"
          placeholder="Pesquisar ou digitar endereço"
          aria-label="Endereço ou pesquisa"
          onChange={(e) => onValor?.(e.target.value)}
          onKeyDown={onTecla}
        />
        <kbd className="t07-esc">Esc</kbd>
      </label>
      {itens.length > 0 && (
        <div className="t07-lista" role="listbox">
          {GRUPOS.map((g) => {
            const doGrupo = itens.map((it, i) => ({ it, i })).filter(({ it }) => g.tipos.includes(it.tipo))
            if (!doGrupo.length) return null
            return (
              <div key={g.rotulo} className="t07-grupo">
                <div className="t07-rotulo">
                  <g.Icone />
                  {g.rotulo}
                </div>
                {doGrupo.map(({ it, i }) => {
                  const sel = i === selecionada ? 'sel' : ''
                  const comum = {
                    role: 'option',
                    'aria-selected': i === selecionada,
                    onMouseEnter: () => onPassar?.(i),
                    onMouseDown: (e: React.MouseEvent) => e.preventDefault(),
                    onClick: (e: React.MouseEvent) => onEscolher?.(i, e.altKey)
                  }
                  if (it.tipo === 'pesquisa' || it.tipo === 'url') {
                    return (
                      <div key={i} className={`t07-linha t07-pesquisa ${sel}`} {...comum}>
                        {it.tipo === 'url' ? <Globe /> : <Search />}
                        <span className="t07-titulo">
                          {it.titulo}
                          {it.detalhe && <span className="t07-detalhe"> — {it.detalhe}</span>}
                        </span>
                        {sel && <CornerDownLeft className="t07-enter" />}
                      </div>
                    )
                  }
                  return (
                    <div key={i} className={`t07-linha t07-pagina ${it.tipo === 'historico' ? 't07-hist' : ''} ${sel}`} {...comum}>
                      {it.tipo === 'aba' ? <PanelTop className="t07-fav" /> : <IconePagina p={it} />}
                      <div className="t07-textos">
                        <span className="t07-titulo">{it.titulo}</span>
                        <span className="t07-url">{it.url}</span>
                      </div>
                      {it.tipo === 'historico' && it.quando && <span className="t07-quando">{it.quando}</span>}
                      {it.tipo === 'favorito' && <Star className="t07-estrela" />}
                      {it.tipo === 'aba' && (
                        <span className="t07-trocar">
                          <ArrowRightLeft />
                          Trocar para esta aba
                        </span>
                      )}
                    </div>
                  )
                })}
              </div>
            )
          })}
        </div>
      )}
    </motion.div>
  )
}

export interface Tela07Props {
  fundo: ReactNode
  consulta: string
  itens: ItemSugestao[]
  selecionada?: number
}

export function Tela07BarraEndereco({ fundo, consulta, itens, selecionada = 0 }: Tela07Props) {
  return (
    <div className="orb-tela">
      {fundo}
      <div className="t07-overlay" />
      <IndicadorDock />
      <PainelEndereco valor={consulta} itens={ordenarSugestoes(itens)} selecionada={selecionada} />
    </div>
  )
}
