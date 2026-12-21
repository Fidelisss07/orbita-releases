// Barra fixa do navegador: fileira de abas (com os botões da janela) e, embaixo, a barra de endereço.
// Fica sempre visível, no tamanho de um navegador comum; o visual segue os tokens do Orbita.
import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react'
import { AnimatePresence, motion, Reorder } from 'framer-motion'
import {
  ArrowLeft,
  ArrowRight,
  AtSign,
  Bookmark,
  Camera,
  Clock,
  Copy,
  Download,
  Gauge,
  Globe,
  Headphones,
  Layers,
  LockKeyhole,
  MessageCircle,
  MessagesSquare,
  Minus,
  Music,
  Pin,
  Plus,
  RotateCw,
  Send,
  Settings,
  Shield,
  ShieldAlert,
  ShieldOff,
  Sparkles,
  Square,
  Star,
  TriangleAlert,
  VenetianMask,
  Volume2,
  VolumeX,
  X
} from 'lucide-react'
import { Favicon, type Seguranca } from './common'
import { ASSETS } from './assets'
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

export type PaginaBarra = 'history' | 'bookmarks' | 'downloads' | 'settings' | 'uso'

export interface PainelBarra {
  id: string
  titulo: string
  favicon?: string
  aberto?: boolean
  carregado?: boolean
}

/** Ícone (Lucide) de cada painel até o site mandar o próprio ícone. */
const ICONE_PAINEL: Record<string, typeof MessageCircle> = {
  whatsapp: MessageCircle,
  telegram: Send,
  discord: Headphones,
  spotify: Music,
  instagram: Camera,
  messenger: MessagesSquare,
  x: AtSign,
  chatgpt: Sparkles
}

/** "850 MB" ou "1,2 GB". */
export function formatarRam(mb: number): string {
  return mb < 1024 ? `${Math.round(mb)} MB` : `${(mb / 1024).toFixed(1).replace('.', ',')} GB`
}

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
  /** Clique na logo: menu Orbita. */
  menuOrbita?: () => void
  painel?: (id: string) => void
  painelMenu?: (id: string) => void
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
  paineis?: PainelBarra[]
  /** RAM do navegador inteiro (MB); 0 esconde o medidor. */
  ramMB?: number
  /** Teto do limite de RAM (MB); 0 = desligado. */
  ramLimiteMB?: number
  acoes?: AcoesBarraNavegador
}

function BotaoPainel({ p, acoes }: { p: PainelBarra; acoes: AcoesBarraNavegador }) {
  const Icone = ICONE_PAINEL[p.id] ?? Globe
  const [erro, setErro] = useState(false)
  return (
    <button
      className={`nb-painel ${p.aberto ? 'aberto' : ''} ${p.carregado ? 'vivo' : ''}`}
      aria-label={p.titulo}
      aria-pressed={!!p.aberto}
      title={`${p.titulo} (clique direito: opções)`}
      onClick={() => acoes.painel?.(p.id)}
      onContextMenu={(e) => {
        e.preventDefault()
        acoes.painelMenu?.(p.id)
      }}
    >
      {p.favicon && !erro ? <img src={p.favicon} alt="" onError={() => setErro(true)} /> : <Icone />}
    </button>
  )
}

function MedidorRam({ mb, limite, onClick }: { mb: number; limite: number; onClick?: () => void }) {
  const frac = limite > 0 ? Math.min(1, mb / limite) : 0
  const nivel = limite > 0 && frac >= 0.95 ? 'cheio' : limite > 0 && frac >= 0.8 ? 'alerta' : ''
  const dica = limite > 0 ? `Orbita usando ${formatarRam(mb)} de ${formatarRam(limite)} (limite de RAM ligado). Clique para ver detalhes` : `Orbita usando ${formatarRam(mb)} de RAM. Clique para ver detalhes`
  return (
    <button className={`nb-ram ${nivel}`} onClick={onClick} title={dica} aria-label={dica}>
      <Gauge />
      <span className="nb-ram-num">{formatarRam(mb)}</span>
      {limite > 0 && (
        <span className="nb-ram-barra" aria-hidden="true">
          <span style={{ width: `${Math.round(frac * 100)}%` }} />
        </span>
      )}
    </button>
  )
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
        <button className="nb-marca" aria-label="Menu Orbita" title="Menu Orbita" onClick={a.menuOrbita}>
          <img src={ASSETS.logoSimbolo} alt="" draggable={false} />
        </button>
        {!!p.paineis?.length && (
          <div className="nb-paineis" role="toolbar" aria-label="Painéis laterais">
            {p.paineis.map((x) => (
              <BotaoPainel key={x.id} p={x} acoes={a} />
            ))}
          </div>
        )}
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

        {!!p.ramMB && <MedidorRam mb={p.ramMB} limite={p.ramLimiteMB ?? 0} onClick={() => a.pagina?.('uso')} />}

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
