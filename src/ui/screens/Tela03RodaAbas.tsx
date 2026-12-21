// Tela 03 — Roda de abas: as abas abertas em leque sobre a dock, com a aba sob o cursor em destaque.
// Abre em ~150 ms (tempos em tokens.css). `RodaAbas` é a peça usada no app; `Tela03RodaAbas` monta a tela da ficha.
import { useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { MoonStar, Pin, Plus, Volume2, VolumeX, X, type LucideIcon } from 'lucide-react'
import { BarraTopo, Favicon, type BarraTopoProps } from './common'
import { ASSETS } from './assets'
import { EASE, tokenS } from './motion'
import { MAX_RODA, posicaoLeque } from './leque'
import './tela03.css'

export interface AbaRoda {
  id: string | number
  titulo: string
  url?: string
  /** Favicon informado pela página. */
  favicon?: string
  /** Ícone Lucide no lugar do favicon (páginas internas). */
  icone?: LucideIcon
  /** Usa o símbolo do Orbita (páginas orbita://). */
  orbita?: boolean
  miniatura?: string
  fixada?: boolean
  descartada?: boolean
  audivel?: boolean
  mudo?: boolean
  anonima?: boolean
}

export { MAX_RODA, posicaoLeque }

export interface RodaAbasProps {
  abas: AbaRoda[]
  /** Aba em destaque quando o mouse não está sobre nenhuma (normalmente a aba atual). */
  destaque?: AbaRoda['id']
  /** Abas escondidas antes e depois das visíveis ("+N"). */
  antes?: number
  depois?: number
  onAtivar?: (id: AbaRoda['id']) => void
  onFechar?: (id: AbaRoda['id']) => void
  onFixar?: (id: AbaRoda['id'], fixar: boolean) => void
  onSom?: (id: AbaRoda['id'], mudo: boolean) => void
  onNova?: () => void
  onMaisAntes?: () => void
  onMaisDepois?: () => void
}

/** O leque em si (base, cartões, botão +, contadores). Ocupa a janela inteira. */
export function RodaAbas({ abas, destaque, antes = 0, depois = 0, onAtivar, onFechar, onFixar, onSom, onNova, onMaisAntes, onMaisDepois }: RodaAbasProps) {
  const [hover, setHover] = useState<AbaRoda['id'] | null>(null)
  const visiveis = abas.slice(0, MAX_RODA)
  const abre = tokenS('--a-roda-abre', 150)
  const passo = tokenS('--a-roda-escalonamento', 18)
  const atual = hover ?? destaque
  const meio = (visiveis.length - 1) / 2
  return (
    <>
      <div className="t03-escurece" />
      <div className="t03-base" />
      <div className="t03-faixa" />
      {visiveis.map((aba, i) => {
        const p = posicaoLeque(i, visiveis.length)
        const emDestaque = aba.id === atual
        const Icone = aba.icone
        const nAcoes = (aba.audivel ? 1 : 0) + (emDestaque && onFixar ? 1 : 0) + (emDestaque || aba.fixada ? 1 : 0)
        return (
          <motion.div
            key={aba.id}
            className={`t03-cartao dock-card ${emDestaque ? 'atual' : ''} ${aba.descartada ? 'descartada' : ''} ${aba.anonima ? 'anonima' : ''}`}
            style={{ left: `${p.x}%`, top: `${p.y}%`, zIndex: emDestaque ? 4 : 1 }}
            initial={{ x: '-50%', y: '10%', rotate: 0, scale: 0.6, opacity: 0 }}
            animate={{ x: '-50%', y: '-50%', rotate: p.r, scale: 1, opacity: 1, transition: { duration: abre, delay: Math.abs(i - meio) * passo, ease: EASE } }}
            onMouseEnter={() => setHover(aba.id)}
            onMouseLeave={() => setHover((h) => (h === aba.id ? null : h))}
          >
            {emDestaque && <div className="t03-etiqueta">{aba.titulo}</div>}
            <button className="t03-face dock-face" title={aba.titulo} onClick={() => onAtivar?.(aba.id)}>
              <span className="t03-cab" style={{ paddingRight: nAcoes ? `calc(${nAcoes} * 34px + var(--e-sm))` : undefined }}>
                {aba.fixada ? (
                  <Pin className="t03-pin" />
                ) : aba.descartada ? (
                  <MoonStar className="t03-ico t03-lua" />
                ) : Icone ? (
                  <Icone className="t03-ico" />
                ) : aba.orbita ? (
                  <img className="t03-ico" src={ASSETS.logoSimbolo} alt="" />
                ) : (
                  <Favicon src={aba.favicon} url={aba.url} title={aba.titulo} className="t03-ico" />
                )}
                <span className="t03-titulo">{aba.titulo}</span>
              </span>
              <span className="t03-mini" style={{ backgroundImage: `url(${aba.miniatura || ASSETS.miniaturaPadrao})` }} />
            </button>
            <span className="t03-acoes">
              {aba.audivel && (
                <button className="t03-fechar" aria-label={aba.mudo ? 'Ativar som' : 'Silenciar'} title={aba.mudo ? 'Ativar som' : 'Silenciar'} onClick={() => onSom?.(aba.id, !aba.mudo)}>
                  {aba.mudo ? <VolumeX /> : <Volume2 />}
                </button>
              )}
              {emDestaque && onFixar && (
                <button className={`t03-fechar ${aba.fixada ? 'on' : ''}`} aria-label={aba.fixada ? 'Desafixar' : 'Fixar'} title={aba.fixada ? 'Desafixar' : 'Fixar'} onClick={() => onFixar(aba.id, !aba.fixada)}>
                  <Pin />
                </button>
              )}
              {(emDestaque || aba.fixada) && (
                <button className="t03-fechar" aria-label={`Fechar ${aba.titulo}`} title="Fechar aba" onClick={() => onFechar?.(aba.id)}>
                  <X />
                </button>
              )}
            </span>
          </motion.div>
        )
      })}
      <button className="t03-nova" aria-label="Nova aba" title="Nova aba (Ctrl+T)" onClick={onNova}>
        <Plus />
      </button>
      {antes > 0 && (
        <button className="t03-extras t03-extras-antes dock-more" onClick={onMaisAntes}>
          +{antes}
        </button>
      )}
      {depois > 0 && (
        <button className="t03-extras dock-more" onClick={onMaisDepois}>
          +{depois}
        </button>
      )}
    </>
  )
}

export interface Tela03Props {
  site: ReactNode
  barra: BarraTopoProps
  abas: AbaRoda[]
  /** Índice da aba sob o cursor. */
  ativa: number
  extras: number
  aberta?: boolean
}

export function Tela03RodaAbas({ site, barra, abas, ativa, extras, aberta = true }: Tela03Props) {
  return (
    <div className="orb-tela">
      {site}
      <BarraTopo {...barra} />
      <AnimatePresence>
        {aberta && (
          <motion.div
            key="roda"
            className="t03"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: tokenS('--a-roda-abre', 150), ease: EASE } }}
            exit={{ opacity: 0, transition: { duration: tokenS('--a-roda-fecha', 600), ease: EASE } }}
          >
            <RodaAbas abas={abas} destaque={abas[ativa]?.id} depois={extras} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
