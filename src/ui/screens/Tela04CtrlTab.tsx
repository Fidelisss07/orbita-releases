// Tela 04 — Ctrl+Tab: grade 4 × 2 das abas sobre o site desfocado. Solta Ctrl abre a aba realçada.
import { useEffect, useRef, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Copy, FileText, MoonStar, Settings, type LucideIcon } from 'lucide-react'
import { ASSETS } from './assets'
import { Favicon } from './common'
import { EASE, tokenS } from './motion'
import './tela04.css'

export interface AbaCtrlTab {
  id: string | number
  titulo: string
  /** Ícone Lucide (páginas internas). */
  icone?: LucideIcon
  /** Ícone em roxo (cubo de Projetos, código de Desenvolvimento). */
  iconeRoxo?: boolean
  /** Favicon da página; sem ícone e sem favicon, usa o símbolo do Orbita. */
  favicon?: string
  url?: string
  descartada?: boolean
  anonima?: boolean
  previa: ReactNode
}

export interface GradeCtrlTabProps {
  abas: AbaCtrlTab[]
  selecionada: number
  onEscolher?: (i: number) => void
}

/** Título, grade das abas e dica das teclas. Ocupa a janela inteira. */
export function GradeCtrlTab({ abas, selecionada, onEscolher }: GradeCtrlTabProps) {
  const t = tokenS('--a-ctrl-tab', 120)
  const selRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    selRef.current?.scrollIntoView({ block: 'nearest' })
  }, [selecionada])
  return (
    <>
      <div className="t04-topo">
        <Copy className="t04-icone" />
        <h1>Alternar abas</h1>
        <p>{abas.length === 1 ? '1 aba aberta' : `${abas.length} abas abertas`}</p>
      </div>
      <motion.div className="t04-grade" initial={{ scale: 0.97 }} animate={{ scale: 1 }} transition={{ duration: t, ease: EASE }}>
        {abas.map((a, i) => (
          <button
            key={a.id}
            ref={i === selecionada ? selRef : undefined}
            className={`t04-cartao ${i === selecionada ? 'sel' : ''} ${a.descartada ? 'descartada' : ''} ${a.anonima ? 'anonima' : ''}`}
            aria-selected={i === selecionada}
            style={{ '--i': Math.min(i, 12) } as React.CSSProperties}
            onClick={() => onEscolher?.(i)}
          >
            <span className="t04-cab">
              <span className="t04-cab-ico">
                {a.descartada ? (
                  <MoonStar />
                ) : a.icone ? (
                  <a.icone className={a.iconeRoxo ? 'roxo' : ''} />
                ) : a.favicon || a.url ? (
                  <Favicon src={a.favicon} url={a.url} title={a.titulo} className="t04-fav" />
                ) : (
                  <img src={ASSETS.logoSimbolo} alt="" />
                )}
              </span>
              <span className="t04-titulo">{a.titulo}</span>
            </span>
            <span className="t04-previa">{a.previa}</span>
          </button>
        ))}
      </motion.div>
      <div className="t04-dica">
        <kbd>Ctrl</kbd>
        <span className="t04-mais">+</span>
        <kbd>Tab</kbd>
        <span>Solte Ctrl para abrir · Tab avança · Esc cancela</span>
      </div>
    </>
  )
}

export interface Tela04Props {
  site: ReactNode
  abas: AbaCtrlTab[]
  selecionada: number
  aberta?: boolean
}

export function Tela04CtrlTab({ site, abas, selecionada, aberta = true }: Tela04Props) {
  return (
    <div className="orb-tela">
      {site}
      <AnimatePresence>
        {aberta && (
          <motion.div
            key="ct"
            className="t04"
            role="dialog"
            aria-label="Alternar abas"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: tokenS('--a-ctrl-tab', 120), ease: EASE }}
          >
            <GradeCtrlTab abas={abas} selecionada={selecionada} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ---------- prévias das miniaturas (mesmos componentes servem para dados reais) */

export function PreviaImagem({ src }: { src?: string }) {
  return <span className="t04-pv-img" style={{ backgroundImage: `url(${src || ASSETS.miniaturaPadrao})` }} />
}

export function PreviaTexto({ etiqueta, titulo, texto, botao, imagem }: { etiqueta?: string; titulo: string; texto: string; botao?: string; imagem?: string }) {
  return (
    <div
      className="t04-pv-texto"
      style={{ backgroundImage: `var(--grad-previa-texto), url(${imagem ?? ASSETS.miniaturaPadrao})` }}
    >
      {etiqueta && <span className="t04-pv-etiqueta">{etiqueta}</span>}
      <strong>{titulo}</strong>
      <p>{texto}</p>
      {botao && <span className="t04-pv-botao">{botao} →</span>}
    </div>
  )
}

export function PreviaDownloads({ itens }: { itens: { nome: string; info: string }[] }) {
  return (
    <ul className="t04-pv-lista">
      {itens.map((d) => (
        <li key={d.nome}>
          <FileText />
          <div>
            <b>{d.nome}</b>
            <small>{d.info}</small>
          </div>
        </li>
      ))}
    </ul>
  )
}

export function PreviaConfig({ itens }: { itens: { titulo: string; sub: string; ligado: boolean }[] }) {
  return (
    <ul className="t04-pv-config">
      <Settings className="t04-pv-engrenagem" aria-hidden="true" />
      {itens.map((c) => (
        <li key={c.titulo}>
          <div>
            <b>{c.titulo}</b>
            <small>{c.sub}</small>
          </div>
          <span className={`t04-pv-toggle ${c.ligado ? 'on' : ''}`} />
        </li>
      ))}
    </ul>
  )
}
