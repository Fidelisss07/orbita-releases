// Barra fixa do navegador: fileira de abas (com os botões da janela) e, embaixo, a barra de endereço.
// Fica sempre visível, no tamanho de um navegador comum; o visual segue os tokens do Orbita.
import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react'
import { AnimatePresence, motion, Reorder } from 'framer-motion'
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Clock,
  Copy,
  Download,
  Globe,
  Layers,
  LockKeyhole,
  Minus,
  Pin,
  Plus,
  RotateCw,
  Settings,
  Shield,
  ShieldAlert,
  ShieldOff,
  Square,
  Star,
  TriangleAlert,
  VenetianMask,
  Volume2,
  VolumeX,
  X
} from 'lucide-react'
import { Favicon, type Seguranca } from './common'
import { EASE } from './motion'

/** Mesmos valores de --nb-aba-larg e --nb-aba-min (o Framer precisa de número para animar). */
const LARG_ABA = 220
const MIN_ABA = 44
import './barraNavegador.css'

export interface AbaBarra {
  id: number
  titulo: string
  url: string
  favicon?: string
  carregando?: boolean
  audivel?: boolean
  mudo?: boolean
  fixada?: boolean
  anonima?: boolean
}

export type PaginaBarra = 'history' | 'bookmarks' | 'downloads' | 'settings'

export interface AcoesBarraNavegador {
  ativar?: (id: number) => void
  fechar?: (id: number) => void
  som?: (id: number, mudo: boolean) => void
  /** Aba arrastada para outra posição (índice final na fileira). */
  mover?: (id: number, indice: number) => void
  /** Clique direito numa aba. */
  menu?: (id: number) => void
  novaAba?: () => void
  voltar?: () => void
  avancar?: () => void
  recarregar?: () => void
  parar?: () => void
  endereco?: () => void
  favoritar?: () => void
  bloqueio?: () => void
  roda?: () => void
  pagina?: (p: PaginaBarra) => void
  anonima?: () => void
  minimizar?: () => void
  maximizar?: () => void
  fecharJanela?: () => void
}

export interface BarraNavegadorProps {
  abas: AbaBarra[]
  ativa: number
  /** Endereço como aparece (sem https://). */
  url: string
  seguranca: Seguranca
  carregando?: boolean
  podeVoltar?: boolean
  podeAvancar?: boolean
  anonima?: boolean
  /** Zoom em %, só quando diferente de 100. */
  zoom?: number
  bloqueados?: number
  mostrarBloqueio?: boolean
  bloqueioDesligado?: boolean
  /** undefined = página que não pode ser favoritada. */
  favoritado?: boolean
  maximizado?: boolean
  /** A barra de endereço está aberta por cima do campo: esconde o texto parado. */
  editando?: boolean
  acoes?: AcoesBarraNavegador
}

/** Separa o site do resto do endereço, para destacar o site (como nos outros navegadores). */
export function partesEndereco(url: string): [string, string] {
  if (url.startsWith('orbita://')) return [url, '']
  const i = url.indexOf('/')
  return i < 0 ? [url, ''] : [url.slice(0, i), url.slice(i)]
}

function IconeSeguranca({ s }: { s: Seguranca }) {
  if (s === 'https') return <LockKeyhole className="nb-seg" aria-label="Conexão segura" />
  if (s === 'http')
    return (
      <span className="nb-seg-aviso" title="Este site não usa conexão segura">
        <TriangleAlert className="nb-seg" /> Não seguro
      </span>
    )
  if (s === 'cert-error')
    return (
      <span className="nb-seg-aviso perigo" title="Certificado inválido">
        <ShieldAlert className="nb-seg" /> Não seguro
      </span>
    )
  return <Globe className="nb-seg fraco" aria-hidden="true" />
}

const parar = (e: PointerEvent | MouseEvent) => e.stopPropagation()

function Aba({ a, ativa, acoes, onSoltar }: { a: AbaBarra; ativa: boolean; acoes: AcoesBarraNavegador; onSoltar: (id: number) => void }) {
  const meio = (e: MouseEvent) => {
    if (e.button === 1) {
      e.preventDefault()
      acoes.fechar?.(a.id)
    }
  }
  return (
    <Reorder.Item
      as="div"
      value={a.id}
      layout="position"
      onDragEnd={() => onSoltar(a.id)}
      whileDrag={{ zIndex: 5 }}
      onContextMenu={(e: MouseEvent) => {
        e.preventDefault()
        acoes.menu?.(a.id)
      }}
      role="tab"
      aria-selected={ativa}
      title={a.titulo || a.url}
      className={`nb-aba ${ativa ? 'ativa' : ''} ${a.fixada ? 'fixada' : ''} ${a.anonima ? 'anonima' : ''}`}
      onMouseDown={(e) => e.button === 0 && acoes.ativar?.(a.id)}
      onAuxClick={meio}
      // Entra e sai abrindo/fechando a largura de verdade: as outras abas deslizam para o lugar.
      initial={{ maxWidth: 0, minWidth: 0, opacity: 0 }}
      animate={{ maxWidth: LARG_ABA, minWidth: MIN_ABA, opacity: 1 }}
      exit={{ maxWidth: 0, minWidth: 0, opacity: 0, paddingLeft: 0, paddingRight: 0, pointerEvents: 'none' }}
      transition={{ duration: 0.18, ease: EASE }}
    >
      {ativa && <motion.span layoutId="nb-filete" className="nb-filete" transition={{ duration: 0.22, ease: EASE }} />}
      <span className="nb-aba-ico">
        {a.carregando ? <span className="nb-girando" aria-label="Carregando" /> : <Favicon src={a.favicon || undefined} url={a.url} title={a.titulo || a.url} className="nb-fav" />}
      </span>
      {!a.fixada && <span className="nb-aba-titulo">{a.titulo || a.url || 'Nova aba'}</span>}
      {(a.audivel || a.mudo) && (
        <button
          className="nb-aba-btn nb-som"
          aria-label={a.mudo ? 'Ativar som' : 'Silenciar'}
          title={a.mudo ? 'Ativar som' : 'Silenciar'}
          onMouseDown={parar}
          onPointerDown={parar}
          onClick={() => acoes.som?.(a.id, !a.mudo)}
        >
          {a.mudo ? <VolumeX /> : <Volume2 />}
        </button>
      )}
      {a.fixada ? (
        <Pin className="nb-alfinete" aria-label="Fixada" />
      ) : (
        <button className="nb-aba-btn nb-fechar" aria-label="Fechar aba" title="Fechar aba (Ctrl+W)" onMouseDown={parar} onPointerDown={parar} onClick={() => acoes.fechar?.(a.id)}>
          <X />
        </button>
      )}
    </Reorder.Item>
  )
}

function Botao({ rotulo, onClick, desligado, children, className = '' }: { rotulo: string; onClick?: () => void; desligado?: boolean; children: React.ReactNode; className?: string }) {
  return (
    <button className={`nb-botao ${className}`} aria-label={rotulo} title={rotulo} disabled={desligado} onClick={onClick}>
      {children}
    </button>
  )
}

/** Ordem das abas na tela: segue o estado, mas durante o arrasto muda na hora. */
function useOrdem(abas: AbaBarra[], mover?: (id: number, indice: number) => void) {
  const [ordem, setOrdem] = useState(() => abas.map((x) => x.id))
  const atual = useRef(ordem)
  atual.current = ordem
  const arrastou = useRef(false)
  useEffect(() => {
    if (!arrastou.current) setOrdem(abas.map((x) => x.id))
  }, [abas])
  const ids = abas.map((x) => x.id)
  // abas novas que ainda não estão na ordem local entram no fim (até o efeito acima sincronizar)
  const vista = [...ordem.filter((id) => ids.includes(id)), ...ids.filter((id) => !ordem.includes(id))]
  return {
    vista,
    mudar: (nova: number[]) => {
      arrastou.current = true
      setOrdem(nova)
    },
    soltar: (id: number) => {
      if (!arrastou.current) return
      arrastou.current = false
      const i = atual.current.indexOf(id)
      if (i >= 0 && i !== ids.indexOf(id)) mover?.(id, i)
      else setOrdem(ids)
    }
  }
}

export function BarraNavegador(p: BarraNavegadorProps) {
  const a = p.acoes ?? {}
  const ordem = useOrdem(p.abas, a.mover)
  const porId = new Map(p.abas.map((x) => [x.id, x]))
  const [site, resto] = partesEndereco(p.url)
  return (
    <div className={`nb ${p.anonima ? 'anonima' : ''}`}>
      <div className="nb-abas" onDoubleClick={(e) => e.target === e.currentTarget && a.maximizar?.()}>
        <Reorder.Group as="div" axis="x" values={ordem.vista} onReorder={ordem.mudar} className="nb-lista" role="tablist" aria-label="Abas abertas">
          <AnimatePresence initial={false}>
            {ordem.vista.map((id) => {
              const aba = porId.get(id)!
              return <Aba key={id} a={aba} ativa={id === p.ativa} acoes={a} onSoltar={ordem.soltar} />
            })}
          </AnimatePresence>
          <button className="nb-nova" aria-label="Nova aba" title="Nova aba (Ctrl+T)" onClick={a.novaAba}>
            <Plus />
          </button>
        </Reorder.Group>
        <div className="nb-arrastar" />
        <div className="nb-janela">
          <button aria-label="Minimizar" title="Minimizar" onClick={a.minimizar}>
            <Minus />
          </button>
          <button aria-label={p.maximizado ? 'Restaurar' : 'Maximizar'} title={p.maximizado ? 'Restaurar' : 'Maximizar'} onClick={a.maximizar}>
            {p.maximizado ? <Copy className="nb-restaurar" /> : <Square />}
          </button>
          <button className="nb-fechar-janela" aria-label="Fechar" title="Fechar" onClick={a.fecharJanela}>
            <X />
          </button>
        </div>
      </div>

      <div className="nb-barra">
        <Botao rotulo="Voltar (Alt+←)" desligado={!p.podeVoltar} onClick={a.voltar}>
          <ArrowLeft />
        </Botao>
        <Botao rotulo="Avançar (Alt+→)" desligado={!p.podeAvancar} onClick={a.avancar}>
          <ArrowRight />
        </Botao>
        {p.carregando ? (
          <Botao rotulo="Parar (Esc)" onClick={a.parar}>
            <X />
          </Botao>
        ) : (
          <Botao rotulo="Recarregar (F5)" onClick={a.recarregar}>
            <RotateCw />
          </Botao>
        )}

        <div className={`nb-endereco ${p.editando ? 'editando' : ''}`} onClick={a.endereco} role="button" tabIndex={0} aria-label="Endereço (Ctrl+L)" title="Pesquisar ou digitar endereço (Ctrl+L)">
          {p.anonima && (
            <span className="nb-chip-anonima">
              <VenetianMask /> Anônima
            </span>
          )}
          <IconeSeguranca s={p.seguranca} />
          <span className="nb-url">
            {p.url ? (
              <>
                <span className="nb-url-site">{site}</span>
                <span className="nb-url-resto">{resto}</span>
              </>
            ) : (
              <span className="nb-url-dica">Pesquisar no DuckDuckGo ou digitar um endereço</span>
            )}
          </span>
          {p.zoom !== undefined && <span className="nb-zoom">{p.zoom}%</span>}
          {p.favoritado !== undefined && (
            <button
              className={`nb-estrela ${p.favoritado ? 'on' : ''}`}
              aria-label={p.favoritado ? 'Remover dos favoritos' : 'Adicionar aos favoritos (Ctrl+D)'}
              title={p.favoritado ? 'Remover dos favoritos' : 'Adicionar aos favoritos (Ctrl+D)'}
              onClick={(e) => {
                e.stopPropagation()
                a.favoritar?.()
              }}
            >
              <Star />
            </button>
          )}
        </div>

        {p.mostrarBloqueio && (
          <button
            className={`nb-bloqueio ${p.bloqueioDesligado ? 'desligado' : ''}`}
            onClick={a.bloqueio}
            title={p.bloqueioDesligado ? 'Bloqueio desligado neste site: clique para ligar' : 'Anúncios e rastreadores bloqueados nesta página. Clique para desligar neste site'}
          >
            {p.bloqueioDesligado ? <ShieldOff /> : <Shield />}
            {!p.bloqueioDesligado && <span>{p.bloqueados ?? 0}</span>}
          </button>
        )}

        <span className="nb-sep" />
        <Botao rotulo="Roda de abas (Ctrl+E)" onClick={a.roda}>
          <Layers />
        </Botao>
        <Botao rotulo="Favoritos" onClick={() => a.pagina?.('bookmarks')}>
          <Bookmark />
        </Botao>
        <Botao rotulo="Histórico (Ctrl+H)" onClick={() => a.pagina?.('history')}>
          <Clock />
        </Botao>
        <Botao rotulo="Downloads (Ctrl+J)" onClick={() => a.pagina?.('downloads')}>
          <Download />
        </Botao>
        <Botao rotulo="Nova aba anônima (Ctrl+Shift+N)" onClick={a.anonima}>
          <VenetianMask />
        </Botao>
        <Botao rotulo="Configurações" onClick={() => a.pagina?.('settings')}>
          <Settings />
        </Botao>
      </div>
    </div>
  )
}
