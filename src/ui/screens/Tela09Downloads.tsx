// Tela 09 — Downloads: os downloads em andamento e a lista de concluídos com ações.
import {
  AppWindow,
  Clock,
  Download,
  ExternalLink,
  FileArchive,
  FileText,
  Folder,
  Image,
  Pause,
  Play,
  RotateCw,
  Trash2,
  X,
  type LucideIcon
} from 'lucide-react'
import { MenuOpcoes, PaginaInterna, TituloSecao } from './PaginaInterna'
import './tela09.css'

export type TipoArquivo = 'arquivo' | 'imagem' | 'pdf' | 'app'
const ICONE_TIPO: Record<TipoArquivo, LucideIcon> = { arquivo: FileArchive, imagem: Image, pdf: FileText, app: AppWindow }

/** Tipo do ícone pelo nome do arquivo. */
export function tipoArquivo(nome: string): TipoArquivo {
  if (/\.(png|jpe?g|gif|webp|svg|bmp|avif|heic|ico)$/i.test(nome)) return 'imagem'
  if (/\.pdf$/i.test(nome)) return 'pdf'
  if (/\.(exe|msi|msix|appx|appimage|dmg)$/i.test(nome)) return 'app'
  return 'arquivo'
}

export interface DownloadAtivo {
  id?: number
  nome: string
  tipo: TipoArquivo
  progressoTexto: string
  porcentagem: number
  velocidade: string
  restante: string
  /** Pausado ou interrompido (pode continuar). */
  parado?: boolean
}
export interface DownloadConcluido {
  id?: number
  nome: string
  tipo: TipoArquivo
  info: string
  /** Cancelado ou com erro: em vez de Abrir, "Tentar de novo". */
  falhou?: boolean
}

export interface AcoesDownloads {
  pausar?: (d: DownloadAtivo) => void
  retomar?: (d: DownloadAtivo) => void
  cancelar?: (d: DownloadAtivo) => void
  abrir?: (d: DownloadConcluido) => void
  pasta?: (d: DownloadConcluido) => void
  tentarDeNovo?: (d: DownloadConcluido) => void
  origem?: (d: DownloadConcluido) => void
  remover?: (d: DownloadConcluido) => void
  limpar?: () => void
}

function IconeArquivo({ tipo }: { tipo: TipoArquivo }) {
  const I = ICONE_TIPO[tipo]
  return (
    <span className={`t09-arq t09-arq-${tipo}`}>
      <I />
    </span>
  )
}

export function Tela09Downloads({
  ativos,
  concluidos,
  falhos = [],
  acoes = {},
  vazio
}: {
  ativos: DownloadAtivo[]
  concluidos: DownloadConcluido[]
  falhos?: DownloadConcluido[]
  acoes?: AcoesDownloads
  vazio?: string
}) {
  const nada = ativos.length + concluidos.length + falhos.length === 0
  return (
    <PaginaInterna
      ativa="downloads"
      cabecalho={{
        icone: Download,
        titulo: 'Downloads',
        subtitulo: 'Gerencie seus downloads de forma rápida e segura.',
        acao: { icone: Trash2, texto: 'Limpar lista', onClick: acoes.limpar }
      }}
    >
      <div className="t09-conteudo">
        {nada && vazio && <div className="orb-int-vazio">{vazio}</div>}
        {(ativos.length > 0 || !vazio) && <TituloSecao className="t09-secao" titulo={`Em andamento (${ativos.length})`} />}
        {ativos.map((d) => (
          <div key={d.id ?? d.nome} className={`t09-ativo ${d.parado ? 'parado' : ''}`}>
            <IconeArquivo tipo={d.tipo} />
            <div className="t09-ativo-info">
              <b title={d.nome}>{d.nome}</b>
              <div className="t09-ativo-linha">
                <span>{d.progressoTexto}</span>
                <span>{d.porcentagem}%</span>
              </div>
              <div className="t09-barra" role="progressbar" aria-valuenow={d.porcentagem} aria-valuemin={0} aria-valuemax={100}>
                <span style={{ width: `${d.porcentagem}%` }} />
              </div>
            </div>
            <div className="t09-ativo-taxa">
              <span>
                <Download /> {d.velocidade}
              </span>
              <span>
                <Clock /> {d.restante}
              </span>
            </div>
            {d.parado ? (
              <button className="t09-quad" aria-label="Continuar" title="Continuar" onClick={() => acoes.retomar?.(d)}>
                <Play />
              </button>
            ) : (
              <button className="t09-quad" aria-label="Pausar" title="Pausar" onClick={() => acoes.pausar?.(d)}>
                <Pause />
              </button>
            )}
            <button className="t09-quad t09-quad-perigo" aria-label="Cancelar" title="Cancelar" onClick={() => acoes.cancelar?.(d)}>
              <X />
            </button>
          </div>
        ))}

        {(concluidos.length > 0 || !vazio) && <TituloSecao className="t09-secao" titulo={`Concluídos (${concluidos.length})`} />}
        {concluidos.map((d) => (
          <div key={d.id ?? d.nome} className="t09-linha">
            <IconeArquivo tipo={d.tipo} />
            <div className="t09-linha-info">
              <b title={d.nome}>{d.nome}</b>
              <small>{d.info}</small>
            </div>
            <button className="t09-pill" onClick={() => acoes.abrir?.(d)}>
              <ExternalLink /> Abrir
            </button>
            <button className="t09-pill" onClick={() => acoes.pasta?.(d)}>
              <Folder /> Mostrar na pasta
            </button>
            <MenuOpcoes
              className="t09-mais"
              itens={[
                ['Baixar de novo', () => acoes.tentarDeNovo?.(d)],
                ['Abrir a página de origem', () => acoes.origem?.(d)],
                ['Remover da lista', () => acoes.remover?.(d)]
              ]}
            />
          </div>
        ))}

        {falhos.length > 0 && <TituloSecao className="t09-secao" titulo={`Cancelados ou com erro (${falhos.length})`} />}
        {falhos.map((d) => (
          <div key={d.id ?? d.nome} className="t09-linha t09-falhou">
            <IconeArquivo tipo={d.tipo} />
            <div className="t09-linha-info">
              <b title={d.nome}>{d.nome}</b>
              <small>{d.info}</small>
            </div>
            <button className="t09-pill" onClick={() => acoes.tentarDeNovo?.(d)}>
              <RotateCw /> Tentar de novo
            </button>
            <MenuOpcoes className="t09-mais" itens={[['Remover da lista', () => acoes.remover?.(d)]]} />
          </div>
        ))}
        <div className="orb-int-fim" />
      </div>
    </PaginaInterna>
  )
}
