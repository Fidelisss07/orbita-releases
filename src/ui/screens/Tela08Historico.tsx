// Tela 08 — Histórico: visitas agrupadas por dia, com busca e "Limpar dados de navegação".
import type { ReactNode } from 'react'
import { Clock, ExternalLink, Search, Trash2 } from 'lucide-react'
import { readableUrl } from '../../shared/url'
import { Favicon } from './common'
import { MenuOpcoes, PaginaInterna, TituloSecao } from './PaginaInterna'
import './tela08.css'

export interface VisitaHistorico {
  id?: number
  hora: string
  titulo: string
  url: string
}
export interface DiaHistorico {
  titulo: string
  /** Total do dia (pode ser maior que as linhas visíveis). */
  total: number
  visitas: VisitaHistorico[]
}

export interface Tela08Props {
  dias: DiaHistorico[]
  busca?: string
  onBusca?: (v: string) => void
  onAbrir?: (v: VisitaHistorico, novaAba: boolean) => void
  onRemover?: (v: VisitaHistorico) => void
  onLimpar?: () => void
  /** Texto quando não há nada para mostrar. */
  vazio?: string
  /** Abaixo da lista ("Carregar mais"). */
  rodape?: ReactNode
  /** Diálogo de limpar dados. */
  sobreposicao?: ReactNode
}

export function Tela08Historico({ dias, busca, onBusca, onAbrir, onRemover, onLimpar, vazio, rodape, sobreposicao }: Tela08Props) {
  return (
    <PaginaInterna
      ativa="historico"
      cabecalho={{
        icone: Clock,
        titulo: 'Histórico',
        subtitulo: 'Encontre e gerencie os sites que você visitou.',
        acao: { icone: Trash2, texto: 'Limpar dados de navegação', onClick: onLimpar }
      }}
      sobreposicao={sobreposicao}
    >
      <label className="t08-busca">
        <Search />
        <input
          placeholder="Pesquisar no histórico"
          aria-label="Pesquisar no histórico"
          value={busca}
          onChange={onBusca ? (e) => onBusca(e.target.value) : undefined}
          readOnly={!onBusca}
          autoFocus={!!onBusca}
        />
      </label>
      <div className="t08-dias">
        {dias.length === 0 && vazio && <div className="orb-int-vazio">{vazio}</div>}
        {dias.map((d) => (
          <section key={d.titulo} className="t08-dia">
            <TituloSecao className="t08-dia-titulo" titulo={d.titulo} extra={`(${d.total} ${d.total === 1 ? 'item' : 'itens'})`} />
            <div className="t08-tabela">
              {d.visitas.map((v) => (
                <div key={v.id ?? v.hora + v.url} className="t08-linha">
                  <span className="t08-hora">{v.hora}</span>
                  <Favicon url={v.url} title={v.titulo} className="t08-fav" />
                  <a
                    className="t08-titulo"
                    href={v.url}
                    title={v.titulo}
                    onClick={(e) => {
                      e.preventDefault()
                      onAbrir?.(v, e.ctrlKey || e.metaKey)
                    }}
                    onAuxClick={(e) => {
                      if (e.button !== 1) return
                      e.preventDefault()
                      onAbrir?.(v, true)
                    }}
                  >
                    {v.titulo}
                  </a>
                  <span className="t08-url" title={v.url}>
                    {readableUrl(v.url)}
                  </span>
                  <button className="t08-btn" aria-label="Abrir em nova aba" title="Abrir em nova aba" onClick={() => onAbrir?.(v, true)}>
                    <ExternalLink />
                  </button>
                  <MenuOpcoes
                    className="t08-btn"
                    itens={[
                      ['Abrir nesta aba', () => onAbrir?.(v, false)],
                      ['Abrir em nova aba', () => onAbrir?.(v, true)],
                      ['Remover do histórico', () => onRemover?.(v)]
                    ]}
                  />
                </div>
              ))}
            </div>
          </section>
        ))}
        {rodape}
        <div className="orb-int-fim" />
      </div>
    </PaginaInterna>
  )
}
