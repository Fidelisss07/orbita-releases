// Favoritos: sem ficha própria no design; segue a ficha 08 (busca, tabela) e a moldura das páginas internas.
import type { ReactNode } from 'react'
import { ExternalLink, Folder, FolderPlus, Pencil, Search, Star, Trash2 } from 'lucide-react'
import { Favicon } from './common'
import { PaginaInterna, TituloSecao } from './PaginaInterna'
import './tela08.css'
import './telaFavoritos.css'

export interface ItemFavorito {
  id: number
  titulo: string
  /** null = pasta */
  url: string | null
  detalhe: string
}

export interface TelaFavoritosProps {
  itens: ItemFavorito[]
  /** Pastas do caminho atual, da raiz até a pasta aberta. */
  caminho: { id: number; titulo: string }[]
  busca: string
  onBusca: (v: string) => void
  onAbrir: (f: ItemFavorito, novaAba: boolean) => void
  onPasta: (id: number | null) => void
  onEditar: (f: ItemFavorito) => void
  onExcluir: (f: ItemFavorito) => void
  onNovaPasta: () => void
  /** Linha que está sendo editada e o formulário no lugar dela. */
  editandoId?: number
  editor?: ReactNode
  vazio?: string
  sobreposicao?: ReactNode
}

export function TelaFavoritos(p: TelaFavoritosProps) {
  const titulo = p.busca ? 'Resultados' : (p.caminho[p.caminho.length - 1]?.titulo ?? 'Todos os favoritos')
  return (
    <PaginaInterna
      ativa="favoritos"
      cabecalho={{
        icone: Star,
        titulo: 'Favoritos',
        subtitulo: 'Seus sites guardados, organizados em pastas.',
        acao: { icone: FolderPlus, texto: 'Nova pasta', onClick: p.onNovaPasta }
      }}
      sobreposicao={p.sobreposicao}
    >
      <label className="t08-busca">
        <Search />
        <input placeholder="Pesquisar nos favoritos" aria-label="Pesquisar nos favoritos" value={p.busca} onChange={(e) => p.onBusca(e.target.value)} autoFocus />
      </label>
      <div className="t08-dias">
        {!p.busca && p.caminho.length > 0 && (
          <nav className="tfav-caminho" aria-label="Pastas">
            <button onClick={() => p.onPasta(null)}>Todos</button>
            {p.caminho.map((c, i) => (
              <span key={c.id}>
                <span aria-hidden="true">/</span>
                <button className={i === p.caminho.length - 1 ? 'atual' : ''} onClick={() => p.onPasta(c.id)}>
                  {c.titulo}
                </button>
              </span>
            ))}
          </nav>
        )}
        <section className="t08-dia">
          <TituloSecao className="t08-dia-titulo" titulo={titulo} extra={`(${p.itens.length} ${p.itens.length === 1 ? 'item' : 'itens'})`} />
          {p.itens.length === 0 && p.vazio ? (
            <div className="orb-int-vazio tfav-vazio">{p.vazio}</div>
          ) : (
            <div className="t08-tabela">
              {p.itens.map((f) =>
                f.id === p.editandoId && p.editor ? (
                  <div key={f.id} className="tfav-editor">
                    {p.editor}
                  </div>
                ) : (
                  <div key={f.id} className="t08-linha tfav-linha">
                    {f.url === null ? (
                      <span className="tfav-pasta">
                        <Folder />
                      </span>
                    ) : (
                      <Favicon url={f.url} title={f.titulo} className="t08-fav" />
                    )}
                    <a
                      className="t08-titulo"
                      href={f.url ?? '#'}
                      title={f.titulo}
                      onClick={(e) => {
                        e.preventDefault()
                        if (f.url === null) p.onPasta(f.id)
                        else p.onAbrir(f, e.ctrlKey || e.metaKey)
                      }}
                      onAuxClick={(e) => {
                        if (e.button !== 1 || f.url === null) return
                        e.preventDefault()
                        p.onAbrir(f, true)
                      }}
                    >
                      {f.titulo}
                    </a>
                    <span className="t08-url" title={f.url ?? undefined}>
                      {f.detalhe}
                    </span>
                    {f.url !== null ? (
                      <button className="t08-btn" aria-label="Abrir em nova aba" title="Abrir em nova aba" onClick={() => p.onAbrir(f, true)}>
                        <ExternalLink />
                      </button>
                    ) : (
                      <span />
                    )}
                    <button className="t08-btn" aria-label="Editar" title="Editar" onClick={() => p.onEditar(f)}>
                      <Pencil />
                    </button>
                    <button className="t08-btn tfav-excluir" aria-label="Excluir" title="Excluir" onClick={() => p.onExcluir(f)}>
                      <Trash2 />
                    </button>
                  </div>
                )
              )}
            </div>
          )}
        </section>
        <div className="orb-int-fim" />
      </div>
    </PaginaInterna>
  )
}
