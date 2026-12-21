// Peças comuns às telas: marca, favicon, indicador da dock e barra do topo.
import { useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Copy, Globe, Layers, LockKeyhole, Minus, RotateCw, Shield, ShieldAlert, Square, Star, TriangleAlert, X } from 'lucide-react'
import { motion } from 'framer-motion'
import { ASSETS } from './assets'
import { EASE, tokenS } from './motion'
import './common.css'

/** Símbolo orbital (asset) com o nome ao lado. */
export function Marca({ nome = 'Orbita', className = '' }: { nome?: ReactNode; className?: string }) {
  return (
    <div className={`orb-marca ${className}`}>
      <img src={ASSETS.logoSimbolo} alt="" className="orb-marca-img" />
      <span>{nome}</span>
    </div>
  )
}

/**
 * Favicon (nunca imagem gerada): `src` é o favicon informado pela própria página; sem ele,
 * tenta `/favicon.ico` do site; sem rede ou sem favicon, mostra a inicial.
 */
export function Favicon({ src, url, title, className = '' }: { src?: string; url?: string; title: string; className?: string }) {
  const [erro, setErro] = useState('')
  let alvo = src ?? ''
  if (!alvo && url && /^https?:/.test(url)) {
    try {
      alvo = new URL('/favicon.ico', url).href
    } catch {
      alvo = ''
    }
  }
  if (alvo && erro !== alvo) return <img className={`orb-fav ${className}`} src={alvo} alt="" onError={() => setErro(alvo)} />
  return <span className={`orb-fav orb-fav-letra ${className}`}>{(title.trim().charAt(0) || '·').toUpperCase()}</span>
}

/** Linha fina no rodapé que marca a dock recolhida (telas 01, 02, 07 e 10). */
export function IndicadorDock({ anonimo = false }: { anonimo?: boolean }) {
  return (
    <div className={`orb-dock-indicador ${anonimo ? 'anonimo' : ''}`} aria-hidden="true">
      <span />
    </div>
  )
}

export type Seguranca = 'https' | 'http' | 'cert-error' | 'internal' | 'none'

export interface AcoesBarraTopo {
  voltar?: () => void
  avancar?: () => void
  recarregar?: () => void
  parar?: () => void
  endereco?: () => void
  favoritar?: () => void
  bloqueio?: () => void
  abas?: () => void
  minimizar?: () => void
  maximizar?: () => void
  fechar?: () => void
}

export interface BarraTopoProps {
  url: string
  bloqueados: number
  podeVoltar?: boolean
  podeAvancar?: boolean
  seguranca?: Seguranca
  carregando?: boolean
  anonima?: boolean
  /** Zoom em %, só quando diferente de 100. */
  zoom?: number
  /** Mostra a pílula de bloqueio (só em páginas da web com o adblock ligado). */
  mostrarBloqueio?: boolean
  bloqueioDesligado?: boolean
  /** undefined = sem estrela (páginas internas). */
  favoritado?: boolean
  maximizado?: boolean
  acoes?: AcoesBarraTopo
}

const ROTULO_SEG: Record<Seguranca, string> = {
  https: 'Conexão segura',
  http: 'Não seguro',
  'cert-error': 'Certificado inválido',
  internal: 'Página do Orbita',
  none: ''
}

/** Barra do topo flutuante (tela 02): aparece com o mouse no topo. */
export function BarraTopo({
  url,
  bloqueados,
  podeVoltar = true,
  podeAvancar = false,
  seguranca = 'https',
  carregando = false,
  anonima = false,
  zoom,
  mostrarBloqueio = true,
  bloqueioDesligado = false,
  favoritado,
  maximizado = false,
  acoes = {}
}: BarraTopoProps) {
  const IconeSeg = seguranca === 'https' ? LockKeyhole : seguranca === 'http' ? TriangleAlert : seguranca === 'cert-error' ? ShieldAlert : Globe
  return (
    <motion.div
      className={`orb-barra-topo ${anonima ? 'anonima' : ''}`}
      initial={{ opacity: 0, y: -14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -14 }}
      transition={{ duration: tokenS('--a-barra-topo'), ease: EASE }}
      onDoubleClick={(e) => e.target === e.currentTarget && acoes.maximizar?.()}
    >
      <div className="orb-bt-nav">
        <button className="orb-bt-btn" disabled={!podeVoltar} aria-label="Voltar" title="Voltar (Alt+←)" onClick={acoes.voltar}>
          <ArrowLeft />
        </button>
        <button className="orb-bt-btn" disabled={!podeAvancar} aria-label="Avançar" title="Avançar (Alt+→)" onClick={acoes.avancar}>
          <ArrowRight />
        </button>
        <button
          className="orb-bt-btn"
          aria-label={carregando ? 'Parar' : 'Recarregar'}
          title={carregando ? 'Parar (Esc)' : 'Recarregar (Ctrl+R)'}
          onClick={carregando ? acoes.parar : acoes.recarregar}
        >
          {carregando ? <X /> : <RotateCw />}
        </button>
      </div>
      <button className={`orb-bt-endereco seg-${seguranca}`} title={url} onClick={acoes.endereco}>
        <IconeSeg className="orb-bt-cadeado" aria-label={ROTULO_SEG[seguranca]} />
        {anonima && <span className="orb-bt-chip">anônima</span>}
        <span className="orb-bt-url">{url || 'Pesquisar ou digitar endereço'}</span>
        {seguranca === 'http' && <span className="orb-bt-aviso">Não seguro</span>}
        {zoom !== undefined && <span className="orb-bt-zoom">{zoom}%</span>}
        {favoritado !== undefined && (
          <span
            role="button"
            tabIndex={0}
            className={`orb-bt-estrela ${favoritado ? 'on' : ''}`}
            aria-label="Favoritar (Ctrl+D)"
            title="Favoritar (Ctrl+D)"
            onClick={(e) => {
              e.stopPropagation()
              acoes.favoritar?.()
            }}
          >
            <Star />
          </span>
        )}
      </button>
      {mostrarBloqueio && (
        <button
          className={`orb-bt-protecao ${bloqueioDesligado ? 'off' : ''}`}
          title={bloqueioDesligado ? 'Bloqueio desligado neste site (clique para ligar)' : 'Clique para desligar o bloqueio neste site'}
          onClick={acoes.bloqueio}
        >
          <Shield />
          <span>{bloqueioDesligado ? 'desligado' : `${bloqueados} bloqueados`}</span>
        </button>
      )}
      <div className="orb-bt-janela">
        {acoes.abas && (
          <button className="orb-bt-btn" aria-label="Abas" title="Abas (Ctrl+E)" onClick={acoes.abas}>
            <Layers />
          </button>
        )}
        <button className="orb-bt-btn" aria-label="Minimizar" onClick={acoes.minimizar}>
          <Minus />
        </button>
        <button className="orb-bt-btn" aria-label={maximizado ? 'Restaurar' : 'Maximizar'} onClick={acoes.maximizar}>
          {maximizado ? <Copy className="orb-bt-restaurar" /> : <Square />}
        </button>
        <button className="orb-bt-btn orb-bt-fechar" aria-label="Fechar" onClick={acoes.fechar}>
          <X />
        </button>
      </div>
    </motion.div>
  )
}
