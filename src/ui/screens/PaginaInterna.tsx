// Moldura das páginas internas (Histórico, Favoritos, Downloads, Configurações, Uso):
// fundo bg-paginas-internas, marca, menu lateral único e cabeçalho opcional.
// O conteúdo rola; a marca e o menu ficam parados.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ChevronDown, Clock, Download, EllipsisVertical, Settings, Star, X, type LucideIcon } from 'lucide-react'
import { Marca } from './common'
import { ASSETS } from './assets'
import './interna.css'

export type PaginaId = 'historico' | 'favoritos' | 'downloads' | 'configuracoes'

/** Menu lateral único (sem "Extensões"). */
export const MENU_INTERNO: { id: PaginaId; titulo: string; icone: LucideIcon }[] = [
  { id: 'historico', titulo: 'Histórico', icone: Clock },
  { id: 'favoritos', titulo: 'Favoritos', icone: Star },
  { id: 'downloads', titulo: 'Downloads', icone: Download },
  { id: 'configuracoes', titulo: 'Configurações', icone: Settings }
]

export interface CabecalhoInterno {
  icone: LucideIcon
  titulo: string
  subtitulo: string
  acao?: { icone: LucideIcon; texto: string; onClick?: () => void }
}

export function PaginaInterna({
  ativa,
  cabecalho,
  className = '',
  children,
  sobreposicao
}: {
  /** Página marcada no menu (orbita://uso não aparece no menu). */
  ativa?: PaginaId
  cabecalho?: CabecalhoInterno
  className?: string
  children: ReactNode
  /** Diálogos e menus que ficam por cima de tudo. */
  sobreposicao?: ReactNode
}) {
  return (
    <div className={`orb-tela orb-int ${className}`} style={{ backgroundImage: `url(${ASSETS.bgPaginasInternas})` }}>
      <div className="orb-int-rolagem">
        {cabecalho && (
          <header className="orb-int-cab">
            <span className="orb-int-cab-ico">
              <cabecalho.icone />
            </span>
            <div>
              <h1>{cabecalho.titulo}</h1>
              <p>{cabecalho.subtitulo}</p>
            </div>
            {cabecalho.acao && (
              <button className="orb-int-acao" onClick={cabecalho.acao.onClick}>
                <cabecalho.acao.icone />
                {cabecalho.acao.texto}
              </button>
            )}
          </header>
        )}
        {children}
      </div>
      <Marca className="orb-int-marca" />
      <nav className="orb-int-lateral" aria-label="Páginas do Orbita">
        {MENU_INTERNO.map((m) => (
          <a key={m.id} href={`orbita://${m.id}/`} className={`orb-int-item ${m.id === ativa ? 'ativo' : ''}`} aria-current={m.id === ativa ? 'page' : undefined}>
            <m.icone />
            {m.titulo}
          </a>
        ))}
      </nav>
      {sobreposicao}
    </div>
  )
}

/** Título de seção com filete ciano à esquerda: "Hoje (4 itens)". */
export function TituloSecao({ titulo, extra, className = '' }: { titulo: string; extra?: string; className?: string }) {
  return (
    <h2 className={`orb-int-secao ${className}`}>
      {titulo}
      {extra && <small>{extra}</small>}
    </h2>
  )
}

/** Interruptor (ligado/desligado). */
export function Toggle({ ligado, rotulo, onChange }: { ligado: boolean; rotulo: string; onChange?: (v: boolean) => void }) {
  return <button role="switch" aria-checked={ligado} aria-label={rotulo} className={`orb-toggle ${ligado ? 'on' : ''}`} onClick={() => onChange?.(!ligado)} />
}

/** Caixa de escolha no visual da ficha 06 (por baixo, um <select> de verdade). */
export function Seletor<T extends string | number>({
  valor,
  opcoes,
  rotulo,
  onChange,
  className = ''
}: {
  valor: T
  opcoes: { valor: T; texto: string }[]
  rotulo: string
  onChange?: (v: T) => void
  className?: string
}) {
  return (
    <span className={`orb-seletor ${className}`}>
      <select
        aria-label={rotulo}
        value={String(valor)}
        onChange={(e) => {
          const o = opcoes.find((x) => String(x.valor) === e.target.value)
          if (o) onChange?.(o.valor)
        }}
      >
        {opcoes.map((o) => (
          <option key={String(o.valor)} value={String(o.valor)}>
            {o.texto}
          </option>
        ))}
      </select>
      <ChevronDown />
    </span>
  )
}

/** Botão de três pontos com um menu pequeno. */
export function MenuOpcoes({ itens, className = '' }: { itens: [string, () => void][]; className?: string }) {
  const [aberto, setAberto] = useState(false)
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (!aberto) return
    const fechar = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setAberto(false)
    }
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && setAberto(false)
    window.addEventListener('mousedown', fechar)
    window.addEventListener('keydown', tecla)
    return () => {
      window.removeEventListener('mousedown', fechar)
      window.removeEventListener('keydown', tecla)
    }
  }, [aberto])
  return (
    <span className="orb-menu" ref={ref}>
      <button className={className} aria-label="Mais opções" aria-expanded={aberto} onClick={() => setAberto((a) => !a)}>
        <EllipsisVertical />
      </button>
      {aberto && (
        <span className="orb-menu-lista" role="menu">
          {itens.map(([rotulo, fn]) => (
            <button
              key={rotulo}
              role="menuitem"
              onClick={() => {
                setAberto(false)
                fn()
              }}
            >
              {rotulo}
            </button>
          ))}
        </span>
      )}
    </span>
  )
}

/** Diálogo no centro da página, com fundo escurecido. Esc fecha. */
export function Dialogo({ titulo, onFechar, children, acoes }: { titulo: string; onFechar: () => void; children: ReactNode; acoes: ReactNode }) {
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && onFechar()
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [onFechar])
  return (
    <div className="orb-dialogo-fundo" onMouseDown={(e) => e.target === e.currentTarget && onFechar()}>
      <div className="orb-dialogo" role="dialog" aria-modal="true" aria-label={titulo}>
        <header>
          <h2>{titulo}</h2>
          <button className="orb-dialogo-x" aria-label="Fechar" onClick={onFechar}>
            <X />
          </button>
        </header>
        <div className="orb-dialogo-corpo">{children}</div>
        <footer>{acoes}</footer>
      </div>
    </div>
  )
}

/** Botão em pílula das páginas internas ("Abrir", "Cancelar"). */
export function BotaoPilula({
  icone: I,
  children,
  onClick,
  forte,
  perigo,
  disabled
}: {
  icone?: LucideIcon
  children: ReactNode
  onClick?: () => void
  forte?: boolean
  perigo?: boolean
  disabled?: boolean
}) {
  return (
    <button className={`orb-pilula ${forte ? 'forte' : ''} ${perigo ? 'perigo' : ''}`} onClick={onClick} disabled={disabled}>
      {I && <I />}
      {children}
    </button>
  )
}

/** Aviso curto que some sozinho ("Listas atualizadas"). */
export function useAviso(): [string, (t: string) => void] {
  const [texto, setTexto] = useState('')
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const mostrar = (t: string) => {
    setTexto(t)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setTexto(''), 3000)
  }
  return [texto, mostrar]
}

export function Aviso({ texto }: { texto: string }) {
  return texto ? (
    <div className="orb-aviso" role="status">
      {texto}
    </div>
  ) : null
}
