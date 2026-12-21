// Cada tela com seus dados fictícios (textos exatos das fichas).
import type { ReactNode } from 'react'
import { Tela01Repouso } from '../screens/Tela01Repouso'
import { Tela02BarraTopo } from '../screens/Tela02BarraTopo'
import { SiteFicticio } from './SiteFicticio'
import { BarraTopo } from '../screens/common'
import { Tela05NovaAba } from '../screens/Tela05NovaAba'
import { Tela03RodaAbas, type AbaRoda } from '../screens/Tela03RodaAbas'
import { DEMO } from './demo'
import { Tela10Anonima } from '../screens/Tela10Anonima'
import { Tela06Configuracoes } from '../screens/Tela06Configuracoes'
import { Tela09Downloads } from '../screens/Tela09Downloads'
import { Tela08Historico } from '../screens/Tela08Historico'
import { Tela07BarraEndereco } from '../screens/Tela07BarraEndereco'
import { Tela04CtrlTab, PreviaConfig, PreviaDownloads, PreviaImagem, PreviaTexto, type AbaCtrlTab } from '../screens/Tela04CtrlTab'
import { Box, CodeXml, FileText, Info, Settings, Download, MoonStar, BookOpen, CalendarDays, ChartNoAxesColumnIncreasing, Cloud, Gamepad2, Layers, SquarePlay, Star } from 'lucide-react'

export interface TelaPreview {
  n: number
  nome: string
  render: () => ReactNode
}

const BARRA = { url: 'orbita.dev/blog/leveza', bloqueados: 37, podeVoltar: true, podeAvancar: false }

// Abas fictícias da roda (ficha 03). Downloads fica sem miniatura para mostrar o fallback miniatura-padrao.
const ABAS_RODA: AbaRoda[] = [
  { id: 'yt', titulo: 'YouTube', url: 'https://www.youtube.com', miniatura: DEMO[2] },
  { id: 'gh', titulo: 'GitHub', url: 'https://github.com', miniatura: DEMO[1] },
  { id: 'pj', titulo: 'Projetos', icone: MoonStar, descartada: true, miniatura: DEMO[4] },
  { id: 'ot', titulo: 'Orbita Tech', url: 'https://orbita.dev', miniatura: DEMO[0] },
  { id: 'tu', titulo: 'Tutoriais', icone: BookOpen, miniatura: DEMO[7] },
  { id: 'ds', titulo: 'Design', fixada: true, miniatura: DEMO[3] },
  { id: 'dl', titulo: 'Downloads', icone: Download }
]

// Oito abas do Ctrl+Tab (ficha 04). "Tema escuro" corrige o texto ilegível da referência.
const ABAS_CTRL: AbaCtrlTab[] = [
  {
    id: 'ot',
    titulo: 'Orbita Tech',
    previa: (
      <PreviaTexto
        etiqueta="Tecnologia"
        titulo="O futuro da web, agora."
        texto="Novas tecnologias, experiências imersivas e um navegador totalmente diferente."
        botao="Ler artigo"
        imagem={DEMO[0]}
      />
    )
  },
  { id: 'pj', titulo: 'Projetos', icone: Box, iconeRoxo: true, previa: <PreviaImagem src={DEMO[2]} /> },
  { id: 'tu', titulo: 'Tutoriais', icone: BookOpen, previa: <PreviaImagem src={DEMO[1]} /> },
  { id: 'dv', titulo: 'Desenvolvimento', icone: CodeXml, iconeRoxo: true, previa: <PreviaImagem src={DEMO[4]} /> },
  {
    id: 'so',
    titulo: 'Sobre',
    icone: Info,
    previa: <PreviaTexto titulo="Sobre o Orbita" texto="Um navegador feito para quem busca mais." imagem={DEMO[0]} />
  },
  { id: 'ar', titulo: 'Artigos', icone: FileText, previa: <PreviaImagem src={DEMO[3]} /> },
  {
    id: 'dl',
    titulo: 'Downloads',
    icone: Download,
    previa: (
      <PreviaDownloads
        itens={[
          { nome: 'projeto-final.zip', info: '2.4 MB · Concluído' },
          { nome: 'wallpaper-4k.png', info: '1.8 MB · Concluído' },
          { nome: 'setup-orbita.exe', info: '12.3 MB · Concluído' }
        ]}
      />
    )
  },
  {
    id: 'cf',
    titulo: 'Configurações',
    icone: Settings,
    previa: (
      <PreviaConfig
        itens={[
          { titulo: 'Aparência', sub: 'Tema escuro', ligado: true },
          { titulo: 'Desempenho', sub: 'Ativar aceleração', ligado: true },
          { titulo: 'Privacidade', sub: 'Bloquear rastreadores', ligado: true }
        ]}
      />
    )
  }
]

export const TELAS: TelaPreview[] = [
  { n: 1, nome: 'Repouso', render: () => <Tela01Repouso site={<SiteFicticio />} /> },
  { n: 2, nome: 'Barra do topo', render: () => <Tela02BarraTopo site={<SiteFicticio deslocado />} barra={BARRA} /> },
  {
    n: 3,
    nome: 'Roda de abas',
    render: () => <Tela03RodaAbas site={<SiteFicticio deslocado />} barra={BARRA} abas={ABAS_RODA} ativa={3} extras={4} />
  },
  {
    n: 4,
    nome: 'Ctrl+Tab',
    render: () => (
      <Tela04CtrlTab
        site={
          <>
            <SiteFicticio deslocado />
            <BarraTopo {...BARRA} />
          </>
        }
        abas={ABAS_CTRL}
        selecionada={1}
      />
    )
  },
  {
    n: 7,
    nome: 'Barra de endereço',
    render: () => (
      <Tela07BarraEndereco
        fundo={
          <>
            <SiteFicticio deslocado />
            <BarraTopo {...BARRA} />
          </>
        }
        consulta="como funciona congelar abas"
        itens={[
          { tipo: 'pesquisa', titulo: 'como funciona congelar abas', url: '', detalhe: 'Pesquisar no DuckDuckGo' },
          { tipo: 'pesquisa', titulo: 'como funciona congelar abas no Orbita', url: '' },
          {
            tipo: 'historico',
            titulo: 'Modo descanso: como congelar abas e economizar memória',
            url: 'orbita.dev/blog/modo-descanso-congelar-abas',
            quando: 'há 2 dias',
            orbita: true
          },
          { tipo: 'historico', titulo: 'Entenda o modo descanso do Orbita (congelar abas)', url: 'youtube.com/watch?v=8kXqTz9eMwA', quando: 'há 5 dias' },
          { tipo: 'favorito', titulo: 'GitHub — Projetos', url: 'github.com' },
          { tipo: 'aba', titulo: 'Orbita Tech — O futuro da web, agora.', url: 'orbita.dev' }
        ]}
      />
    )
  },
  {
    n: 8,
    nome: 'Histórico',
    render: () => (
      <Tela08Historico
        dias={[
          {
            titulo: 'Hoje',
            total: 4,
            visitas: [
              { hora: '16:21', titulo: 'Goat Filter – Trailer Oficial', url: 'https://www.youtube.com/watch?v=GoatFilter' },
              { hora: '15:47', titulo: 'GitHub – FidelisDev', url: 'https://github.com/FidelisDev' },
              { hora: '14:33', titulo: 'VALORANT', url: 'https://playvalorant.com/pt-br/' },
              {
                hora: '13:58',
                titulo: 'digital vibrance valorant – Pesquisa Google',
                url: 'https://www.google.com/search?q=digital+vibrance+valorant'
              }
            ]
          },
          {
            titulo: 'Ontem',
            total: 3,
            visitas: [
              { hora: '23:11', titulo: 'Planejamento – Notion', url: 'https://www.notion.so/planejamento' },
              { hora: '21:08', titulo: 'X – @fidelisdev', url: 'https://x.com/fidelisdev' },
              { hora: '20:35', titulo: 'Discord | Goat Filter', url: 'https://discord.com/invite/goatfilter' }
            ]
          },
          {
            titulo: 'Terça, 16 de dezembro',
            total: 6,
            visitas: [
              { hora: '19:42', titulo: 'Figma – UI Orbita', url: 'https://www.figma.com/file/orbita-ui' },
              { hora: '18:17', titulo: 'Drive – Assets do Projeto', url: 'https://drive.google.com/drive/folders/orbita' },
              { hora: '16:02', titulo: 'Visual Studio Code', url: 'https://code.visualstudio.com/' }
            ]
          }
        ]}
      />
    )
  },
  {
    n: 9,
    nome: 'Downloads',
    render: () => (
      <Tela09Downloads
        ativos={[
          {
            nome: 'GoatFilter_Setup_v2.4.0.zip',
            tipo: 'arquivo',
            progressoTexto: '487 MB de 1,24 GB',
            porcentagem: 39,
            velocidade: '42,7 MB/s',
            restante: 'Restam 18 s'
          }
        ]}
        concluidos={[
          { nome: 'wallpaper_orbita_4k.png', tipo: 'imagem', info: '8,4 MB · Concluído há 2 minutos' },
          { nome: 'documento_projeto.pdf', tipo: 'pdf', info: '3,1 MB · Concluído há 7 minutos' },
          { nome: 'Valorant_Tools.exe', tipo: 'app', info: '142 MB · Concluído há 14 minutos' },
          { nome: 'assets_orbita.zip', tipo: 'arquivo', info: '276 MB · Concluído há 26 minutos' }
        ]}
      />
    )
  },
  {
    n: 6,
    nome: 'Configurações',
    render: () => (
      <Tela06Configuracoes
        descanso={{
          ligado: true,
          congelar: { valor: 30, opcoes: [{ valor: 30, texto: '30 s' }] },
          descartar: { valor: 5, opcoes: [{ valor: 5, texto: '5 min' }] },
          nuncaDormir: [
            { titulo: 'WhatsApp Web', url: 'https://web.whatsapp.com' },
            { titulo: 'Meet', url: 'https://meet.google.com' }
          ]
        }}
        bloqueio={{ ligado: true, listas: 'Listas atualizadas há 3 horas', videos: true }}
        busca={{ valor: 'duckduckgo', opcoes: [{ valor: 'duckduckgo', texto: 'DuckDuckGo' }] }}
        dock
        tema="ciano"
        bloqueadosHoje="1.248 anúncios bloqueados hoje"
        ramEconomizada="RAM economizada: 1,2 GB"
      />
    )
  },
  { n: 10, nome: 'Aba anônima', render: () => <Tela10Anonima /> },
  {
    n: 5,
    nome: 'Nova aba',
    render: () => (
      <Tela05NovaAba
        hora="14:37"
        data="terça-feira, 21 de janeiro"
        selecionado={0}
        bloqueadosHoje="1.248 anúncios bloqueados hoje"
        ramEconomizada="RAM economizada: 1,2 GB"
        atalhos={[
          { titulo: 'Projetos', icone: Layers, url: '#' },
          { titulo: 'Tutoriais', icone: BookOpen, url: '#' },
          { titulo: 'Jogos', icone: Gamepad2, url: '#' },
          { titulo: 'Vídeos', icone: SquarePlay, url: '#' },
          { titulo: 'Nuvem', icone: Cloud, url: '#' },
          { titulo: 'Agenda', icone: CalendarDays, url: '#' },
          { titulo: 'Produtividade', icone: ChartNoAxesColumnIncreasing, url: '#' },
          { titulo: 'Favoritos', icone: Star, url: '#' }
        ]}
      />
    )
  }
]
