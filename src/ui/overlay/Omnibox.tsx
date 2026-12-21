// Barra de endereço do app (Ctrl+L): o painel da tela 07 com sugestões reais.
// As sugestões vêm só de dados locais (histórico, favoritos, abas abertas) — ver omnibox:suggest.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Bookmark, Clock, Globe, Layers, Search } from 'lucide-react'
import type { Suggestion } from '../../shared/types'
import { displayUrl } from '../../shared/url'
import { invoke } from '../shared/api'
import { ordenarSugestoes, PainelEndereco, type ItemSugestao, type TipoSugestao } from '../screens/Tela07BarraEndereco'
import { useStore } from './store'

const TIPO: Record<Suggestion['type'], TipoSugestao> = { search: 'pesquisa', url: 'url', history: 'historico', bookmark: 'favorito', tab: 'aba' }

export function ago(t?: number): string {
  if (!t) return ''
  const m = Math.round((Date.now() - t) / 60000)
  if (m < 60) return m < 1 ? 'agora' : `há ${m} min`
  const h = Math.round(m / 60)
  if (h < 24) return `há ${h} ${h === 1 ? 'hora' : 'horas'}`
  const d = Math.round(h / 24)
  return `há ${d} ${d === 1 ? 'dia' : 'dias'}`
}

function paraItem(s: Suggestion): ItemSugestao {
  const tipo = TIPO[s.type]
  if (tipo === 'pesquisa') return { tipo, titulo: s.title, url: '', detalhe: s.engine ? `Pesquisar no ${s.engine}` : undefined }
  if (tipo === 'url') return { tipo, titulo: displayUrl(s.url) || s.url, url: s.url, detalhe: 'Abrir endereço' }
  return {
    tipo,
    titulo: s.title || displayUrl(s.url),
    url: displayUrl(s.url) || s.url,
    favicon: s.favicon,
    orbita: s.url.startsWith('orbita://'),
    quando: tipo === 'historico' ? ago(s.at) : undefined
  }
}

export function Omnibox() {
  const fixed = useStore((s) => s.state?.fixedBar ?? false)
  const initial = (useStore((s) => s.payload.omnibox) as { text?: string } | undefined)?.text ?? ''
  const incognito = useStore((s) => s.state?.tabs.find((t) => t.id === s.state?.activeId)?.incognito ?? false)
  const [text, setText] = useState(initial)
  const [items, setItems] = useState<Suggestion[]>([])
  const [sel, setSel] = useState(0)
  const [typed, setTyped] = useState(false)
  const ref = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setText(initial)
    setTyped(false)
    setItems([])
    requestAnimationFrame(() => {
      ref.current?.focus()
      ref.current?.select()
    })
  }, [initial])

  useEffect(() => {
    if (!typed) return
    let alive = true
    void invoke<Suggestion[]>('omnibox:suggest', { text }).then((r) => {
      if (alive) {
        setItems(r)
        setSel(0)
      }
    })
    return () => {
      alive = false
    }
  }, [text, typed])

  // Mesma ordem dos grupos na tela, para as setas seguirem o que aparece.
  const ordered = useMemo(() => {
    const pares = items.map((s) => ({ s, it: paraItem(s) }))
    const ordem = ordenarSugestoes(pares.map((p) => p.it))
    return ordem.map((it) => pares.find((p) => p.it === it)!.s)
  }, [items])
  const view = useMemo(() => ordered.map(paraItem), [ordered])

  const choose = (s: Suggestion | undefined, newTab = false) => {
    if (!s) {
      if (text.trim()) void invoke('nav:go', { input: text, newTab })
      return
    }
    if (s.type === 'tab' && s.tabId !== undefined) {
      void invoke('tabs:activate', { id: s.tabId })
      void invoke('ui:close', { name: 'omnibox' })
    } else if (s.type === 'search') void invoke('nav:go', { input: s.title.includes(' ') || !s.url ? s.title : s.url, newTab })
    else void invoke('nav:go', { input: s.url, newTab })
  }

  const onTecla = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSel((i) => Math.min(ordered.length - 1, i + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSel((i) => Math.max(0, i - 1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (!typed) void invoke('nav:go', { input: text, newTab: e.altKey })
      else choose(ordered[sel], e.altKey)
    }
  }
  const onValor = (v: string) => {
    setText(v)
    setTyped(true)
  }

  if (fixed)
    return (
      <EnderecoNaBarra
        valor={text}
        inputRef={ref}
        anonima={incognito}
        itens={typed ? view : []}
        selecionada={sel}
        onPassar={setSel}
        onEscolher={(i, alt) => choose(ordered[i], alt)}
        onValor={onValor}
        onTecla={onTecla}
      />
    )

  return (
    <div className="omni-layer" onMouseDown={(e) => e.target === e.currentTarget && invoke('ui:close', { name: 'omnibox' })}>
      <div className="t07-overlay" onMouseDown={() => void invoke('ui:close', { name: 'omnibox' })} />
      <PainelEndereco
        valor={text}
        inputRef={ref}
        anonima={incognito}
        itens={typed ? view : []}
        selecionada={sel}
        onPassar={setSel}
        onEscolher={(i, alt) => choose(ordered[i], alt)}
        onValor={onValor}
        onTecla={onTecla}
      />
    </div>
  )
}

const ICONE_TIPO: Record<TipoSugestao, typeof Search> = { pesquisa: Search, url: Globe, historico: Clock, favorito: Bookmark, aba: Layers }

interface EnderecoNaBarraProps {
  valor: string
  inputRef: React.RefObject<HTMLInputElement | null>
  anonima: boolean
  itens: ItemSugestao[]
  selecionada: number
  onPassar: (i: number) => void
  onEscolher: (i: number, novaAba: boolean) => void
  onValor: (v: string) => void
  onTecla: (e: React.KeyboardEvent<HTMLInputElement>) => void
}

/**
 * Barra fixa: o campo de digitar fica exatamente em cima do endereço da barra
 * (como num navegador comum) e as sugestões abrem logo abaixo, sem cobrir a tela.
 */
function EnderecoNaBarra(p: EnderecoNaBarraProps) {
  const [r, setR] = useState<DOMRect | null>(null)
  useLayoutEffect(() => {
    const medir = () => {
      const el = document.querySelector('.nb-endereco')
      if (el) setR(el.getBoundingClientRect())
    }
    medir()
    const id = requestAnimationFrame(medir)
    window.addEventListener('resize', medir)
    return () => {
      cancelAnimationFrame(id)
      window.removeEventListener('resize', medir)
    }
  }, [])
  const ordem = ordenarSugestoes(p.itens)
  const fechar = () => void invoke('ui:close', { name: 'omnibox' })
  if (!r) return null
  return (
    <div className="omni-inline" onMouseDown={(e) => e.target === e.currentTarget && fechar()}>
      <input
        ref={p.inputRef}
        className={`omni-inline-campo ${p.anonima ? 'anonima' : ''}`}
        style={{ left: r.left, top: r.top, width: r.width, height: r.height }}
        value={p.valor}
        spellCheck={false}
        autoComplete="off"
        placeholder="Pesquisar no DuckDuckGo ou digitar um endereço"
        aria-label="Endereço"
        onChange={(e) => p.onValor(e.target.value)}
        onKeyDown={p.onTecla}
      />
      {ordem.length > 0 && (
        <ul className="omni-inline-lista" role="listbox" style={{ left: r.left, top: r.bottom + 6, width: r.width }}>
          {ordem.map((it, i) => {
            const Icone = ICONE_TIPO[it.tipo]
            return (
              <li
                key={i}
                role="option"
                aria-selected={i === p.selecionada}
                className={i === p.selecionada ? 'sel' : ''}
                onMouseEnter={() => p.onPassar(i)}
                onMouseDown={(e) => {
                  e.preventDefault()
                  p.onEscolher(i, e.button === 1 || e.ctrlKey)
                }}
              >
                {it.favicon ? <img className="omni-inline-fav" src={it.favicon} alt="" /> : <Icone className="omni-inline-ic" />}
                <span className="omni-inline-titulo">{it.titulo}</span>
                {(it.url || it.detalhe) && <span className="omni-inline-url">— {it.detalhe ?? it.url}</span>}
                {it.quando && <span className="omni-inline-quando">{it.quando}</span>}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
