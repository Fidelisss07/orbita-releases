// orbita://favoritos — favoritos do banco, com pastas, busca, edição e exclusão.
import { useEffect, useState } from 'react'
import type { Bookmark } from '../../shared/types'
import { displayUrl } from '../../shared/url'
import { invoke } from '../shared/api'
import { open } from '../shared/nav'
import { mount } from '../shared/mount'
import { TelaFavoritos, type ItemFavorito } from '../screens/TelaFavoritos'
import { Aviso, BotaoPilula, Dialogo, Seletor, useAviso } from '../screens/PaginaInterna'

function Editor({ b, pastas, onFim, onErro }: { b: Bookmark; pastas: Bookmark[]; onFim: () => void; onErro: (t: string) => void }) {
  const [titulo, setTitulo] = useState(b.title)
  const [url, setUrl] = useState(b.url ?? '')
  const [pai, setPai] = useState<number>(b.parentId ?? 0)
  const salvar = async () => {
    try {
      await invoke('bookmarks:update', { id: b.id, title: titulo.trim() || b.title, url: b.url === null ? undefined : url.trim(), parentId: pai })
      onFim()
    } catch {
      onErro('Endereço inválido: use http:// ou https://')
    }
  }
  return (
    <>
      <input className="orb-campo" value={titulo} aria-label="Nome" placeholder="Nome" autoFocus onChange={(e) => setTitulo(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && void salvar()} />
      {b.url !== null && (
        <input className="orb-campo mono" value={url} aria-label="Endereço" placeholder="https://" onChange={(e) => setUrl(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && void salvar()} />
      )}
      <Seletor
        valor={pai}
        rotulo="Pasta"
        opcoes={[{ valor: 0, texto: 'Sem pasta' }, ...pastas.filter((f) => f.id !== b.id).map((f) => ({ valor: f.id, texto: f.title }))]}
        onChange={setPai}
      />
      <BotaoPilula onClick={onFim}>Cancelar</BotaoPilula>
      <BotaoPilula forte onClick={() => void salvar()}>
        Salvar
      </BotaoPilula>
    </>
  )
}

function Favoritos() {
  const [todos, setTodos] = useState<Bookmark[]>([])
  const [carregado, setCarregado] = useState(false)
  const [pasta, setPasta] = useState<number | null>(null)
  const [q, setQ] = useState('')
  const [editando, setEditando] = useState<Bookmark | null>(null)
  const [novaPasta, setNovaPasta] = useState<string | null>(null)
  const [excluir, setExcluir] = useState<Bookmark | null>(null)
  const [aviso, mostrarAviso] = useAviso()

  const recarregar = () =>
    invoke<Bookmark[]>('bookmarks:list').then((l) => {
      setTodos(l)
      setCarregado(true)
    })
  useEffect(() => {
    void recarregar()
  }, [])

  const pastas = todos.filter((b) => b.url === null)
  const caminho: Bookmark[] = []
  for (let f = pastas.find((x) => x.id === pasta); f; f = pastas.find((x) => x.id === f!.parentId)) caminho.unshift(f)
  const busca = q.trim().toLowerCase()
  const visiveis = busca
    ? todos.filter((b) => b.url && (b.title.toLowerCase().includes(busca) || b.url.toLowerCase().includes(busca)))
    : todos.filter((b) => b.parentId === pasta).sort((a, b) => Number(a.url !== null) - Number(b.url !== null) || a.position - b.position)

  const contar = (id: number) => todos.filter((x) => x.parentId === id).length
  const itens: ItemFavorito[] = visiveis.map((b) => ({
    id: b.id,
    titulo: b.title,
    url: b.url,
    detalhe: b.url ? displayUrl(b.url) || b.url : `${contar(b.id)} ${contar(b.id) === 1 ? 'item' : 'itens'}`
  }))
  const porId = (id: number) => todos.find((b) => b.id === id)

  const criarPasta = async () => {
    const nome = novaPasta?.trim()
    if (nome) {
      await invoke('bookmarks:add', { title: nome.slice(0, 80), parentId: pasta ?? undefined })
      void recarregar()
      mostrarAviso('Pasta criada')
    }
    setNovaPasta(null)
  }

  return (
    <TelaFavoritos
      itens={itens}
      caminho={caminho.map((c) => ({ id: c.id, titulo: c.title }))}
      busca={q}
      onBusca={setQ}
      onAbrir={(f, nova) => f.url && open(f.url, nova)}
      onPasta={(id) => {
        setPasta(id)
        setEditando(null)
      }}
      onEditar={(f) => setEditando(porId(f.id) ?? null)}
      onExcluir={(f) => {
        const b = porId(f.id)
        if (!b) return
        // Pasta com conteúdo pede confirmação (apaga tudo dentro).
        if (b.url === null && contar(b.id) > 0) setExcluir(b)
        else void invoke('bookmarks:delete', { id: b.id }).then(recarregar)
      }}
      onNovaPasta={() => setNovaPasta('')}
      editandoId={editando?.id}
      editor={
        editando && (
          <Editor
            key={editando.id}
            b={editando}
            pastas={pastas}
            onFim={() => {
              setEditando(null)
              void recarregar()
            }}
            onErro={mostrarAviso}
          />
        )
      }
      vazio={carregado ? (busca ? 'Nada encontrado.' : 'Nenhum favorito aqui. Use Ctrl+D ou a estrela da barra para favoritar a página atual.') : undefined}
      sobreposicao={
        <>
          {novaPasta !== null && (
            <Dialogo
              titulo="Nova pasta"
              onFechar={() => setNovaPasta(null)}
              acoes={
                <>
                  <BotaoPilula onClick={() => setNovaPasta(null)}>Cancelar</BotaoPilula>
                  <BotaoPilula forte disabled={!novaPasta.trim()} onClick={() => void criarPasta()}>
                    Criar
                  </BotaoPilula>
                </>
              }
            >
              <input
                className="orb-campo"
                autoFocus
                placeholder="Nome da pasta"
                maxLength={80}
                value={novaPasta}
                onChange={(e) => setNovaPasta(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && void criarPasta()}
              />
              {caminho.length > 0 && <small style={{ color: 'var(--c-texto-2)' }}>Dentro de “{caminho[caminho.length - 1].title}”</small>}
            </Dialogo>
          )}
          {excluir && (
            <Dialogo
              titulo={`Excluir a pasta “${excluir.title}”?`}
              onFechar={() => setExcluir(null)}
              acoes={
                <>
                  <BotaoPilula onClick={() => setExcluir(null)}>Cancelar</BotaoPilula>
                  <BotaoPilula
                    forte
                    onClick={() => {
                      const b = excluir
                      setExcluir(null)
                      void invoke('bookmarks:delete', { id: b.id }).then(recarregar)
                    }}
                  >
                    Excluir
                  </BotaoPilula>
                </>
              }
            >
              Tudo o que está dentro dela também será apagado.
            </Dialogo>
          )}
          <Aviso texto={aviso} />
        </>
      }
    />
  )
}

mount(<Favoritos />)
