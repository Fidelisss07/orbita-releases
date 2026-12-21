// orbita://configuracoes — a tela 06 com as configurações salvas de verdade.
// A primeira tela é a da ficha; rolando, ficam as configurações detalhadas
// (orbita://configuracoes/#privacidade leva direto à seção).
import { useEffect, useState } from 'react'
import { Cpu, Gauge, House, Info, PanelLeft, Shield, SlidersHorizontal, UserRound } from 'lucide-react'
import { LIMIT_OPTIONS } from '../../shared/limiter'
import { PANELS } from '../../shared/panels'
import { THEME_COLORS, type Settings } from '../../shared/settings'
import type { SitePermission } from '../../shared/types'
import { SEARCH_ENGINES } from '../../shared/url'
import { applyAccent, invoke } from '../shared/api'
import { mount } from '../shared/mount'
import { Tela06Configuracoes, CORES_TEMA, type CorTema } from '../screens/Tela06Configuracoes'
import { CampoNumero, GrupoConfig, ItemConfig, ListaSites } from '../screens/ConfigDetalhes'
import { Aviso, BotaoPilula, Dialogo, Seletor, Toggle, useAviso } from '../screens/PaginaInterna'

const PERMISSAO: Record<string, string> = {
  media: 'Câmera e microfone',
  geolocation: 'Localização',
  notifications: 'Notificações',
  midi: 'MIDI',
  midiSysex: 'MIDI',
  'clipboard-read': 'Área de transferência',
  'display-capture': 'Captura de tela'
}

function ha(ts: number): string {
  if (!ts) return 'nunca'
  const m = Math.round((Date.now() - ts) / 60000)
  if (m < 1) return 'agora'
  if (m < 60) return `há ${m} min`
  const h = Math.round(m / 60)
  if (h < 48) return `há ${h} ${h === 1 ? 'hora' : 'horas'}`
  return `há ${Math.round(h / 24)} dias`
}

function formatKb(kb: number): string {
  if (kb >= 1024 * 1024) return `${(kb / 1024 / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} GB`
  return `${Math.round(kb / 1024).toLocaleString('pt-BR')} MB`
}

const fmtSeg = (v: number) => (v < 60 ? `${v} s` : `${Math.round(v / 60)} min`)
/** Opções fixas, mais o valor atual se ele veio das opções detalhadas. */
function opcoes(base: number[], atual: number, texto: (v: number) => string) {
  const lista = base.includes(atual) ? base : [...base, atual].sort((a, b) => a - b)
  return lista.map((v) => ({ valor: v, texto: texto(v) }))
}

function corDe(hex: string): CorTema | null {
  return CORES_TEMA.find((c) => THEME_COLORS[c].toLowerCase() === hex.toLowerCase()) ?? null
}

/** Seções do PLANO (Aparência é a linha de tema da primeira tela). */
const SECOES = [
  ['geral', 'Geral'],
  ['privacidade', 'Privacidade'],
  ['paineis', 'Painéis'],
  ['desempenho', 'Desempenho'],
  ['aparencia', 'Aparência'],
  ['avancado', 'Avançado'],
  ['sobre', 'Sobre']
] as const

interface AppInfo {
  version: string
  electron: string
  chrome: string
  userData: string
}
interface Bloqueio {
  lists: number
  lastUpdate: number
  ready: boolean
}

function Configuracoes() {
  const [s, setS] = useState<Settings | null>(null)
  const [perms, setPerms] = useState<SitePermission[]>([])
  const [info, setInfo] = useState<AppInfo | null>(null)
  const [ad, setAd] = useState<Bloqueio | null>(null)
  const [stats, setStats] = useState<{ blockedToday: number; freedTodayKb: number } | null>(null)
  const [perfis, setPerfis] = useState<{ list: string[]; current: string } | null>(null)
  const [novoPerfil, setNovoPerfil] = useState('')
  const [electron, setElectron] = useState<{ current: string; latest: string; newer: boolean } | null>(null)
  const [confirmar, setConfirmar] = useState<null | { titulo: string; texto: string; fazer: () => Promise<unknown>; feito: string }>(null)
  const [aviso, mostrarAviso] = useAviso()

  useEffect(() => {
    void invoke<Settings>('settings:get').then(setS)
    void invoke<SitePermission[]>('permissions:list').then(setPerms)
    void invoke<AppInfo>('app:info').then(setInfo)
    void invoke<Bloqueio>('adblock:stats').then(setAd).catch(() => undefined)
    void invoke<typeof stats>('newtab:info').then(setStats).catch(() => undefined)
    void invoke<typeof perfis>('profiles:list').then(setPerfis).catch(() => undefined)
  }, [])

  // #secao no endereço: rola até ela quando a página carrega e quando o endereço muda.
  useEffect(() => {
    if (!s) return
    const ir = () => {
      const id = location.hash.slice(1)
      if (id) document.getElementById(id)?.scrollIntoView({ block: 'start' })
    }
    ir()
    window.addEventListener('hashchange', ir)
    return () => window.removeEventListener('hashchange', ir)
  }, [s !== null])

  if (!s) return null

  const set = async (path: string, value: unknown) => {
    try {
      setS(await invoke<Settings>('settings:set', { path, value }))
      if (path === 'theme.accent') applyAccent(String(value))
    } catch {
      mostrarAviso('Não foi possível salvar')
    }
  }
  const atualizarListas = async () => {
    mostrarAviso('Atualizando listas…')
    await invoke('adblock:update').catch(() => undefined)
    setAd(await invoke<Bloqueio>('adblock:stats'))
    mostrarAviso('Listas atualizadas')
  }

  return (
    <Tela06Configuracoes
      descanso={{
        ligado: s.rest.enabled,
        congelar: { valor: s.rest.hiddenFreezeSec, opcoes: opcoes([15, 30, 60, 120, 300], s.rest.hiddenFreezeSec, fmtSeg) },
        descartar: { valor: s.rest.hiddenDiscardMin, opcoes: opcoes([1, 5, 10, 15, 30, 60], s.rest.hiddenDiscardMin, (v) => `${v} min`) },
        nuncaDormir: s.rest.neverSleep.map((h) => ({ titulo: h.replace(/^www\./, ''), url: `https://${h}` }))
      }}
      bloqueio={{
        ligado: s.adblock.enabled,
        listas: !ad ? 'Carregando listas…' : ad.lastUpdate ? `Listas atualizadas ${ha(ad.lastUpdate)}` : 'Listas ainda não atualizadas pela internet',
        listasOk: ad?.ready ?? false,
        videos: s.blockAutoplay
      }}
      busca={{ valor: s.searchEngine, opcoes: SEARCH_ENGINES.map((e) => ({ valor: e.id, texto: e.name })) }}
      dock={s.dock.enabled}
      tema={corDe(s.theme.accent)}
      bloqueadosHoje={
        stats && stats.blockedToday > 0
          ? `${stats.blockedToday.toLocaleString('pt-BR')} ${stats.blockedToday === 1 ? 'anúncio bloqueado' : 'anúncios bloqueados'} hoje`
          : undefined
      }
      ramEconomizada={stats && stats.freedTodayKb > 0 ? `RAM economizada: ${formatKb(stats.freedTodayKb)}` : undefined}
      acoes={{
        descanso: (v) => void set('rest.enabled', v),
        congelar: (v) => void set('rest.hiddenFreezeSec', v),
        descartar: (v) => void set('rest.hiddenDiscardMin', v),
        nuncaDormirAdicionar: (h) => !s.rest.neverSleep.includes(h) && void set('rest.neverSleep', [...s.rest.neverSleep, h]),
        nuncaDormirRemover: (url) => void set('rest.neverSleep', s.rest.neverSleep.filter((h) => `https://${h}` !== url)),
        bloqueio: (v) => void set('adblock.enabled', v),
        atualizarListas: () => void atualizarListas(),
        videos: (v) => void set('blockAutoplay', v),
        busca: (v) => void set('searchEngine', v),
        dock: (v) => void set('dock.enabled', v),
        tema: (c) => void set('theme.accent', THEME_COLORS[c])
      }}
      sobreposicao={
        <>
          {confirmar && (
            <Dialogo
              titulo={confirmar.titulo}
              onFechar={() => setConfirmar(null)}
              acoes={
                <>
                  <BotaoPilula onClick={() => setConfirmar(null)}>Cancelar</BotaoPilula>
                  <BotaoPilula
                    forte
                    onClick={async () => {
                      const c = confirmar
                      setConfirmar(null)
                      await c.fazer()
                      mostrarAviso(c.feito)
                    }}
                  >
                    Apagar
                  </BotaoPilula>
                </>
              }
            >
              {confirmar.texto}
            </Dialogo>
          )}
          <Aviso texto={aviso} />
        </>
      }
    >
      <h2 className="t06-mais-titulo">Mais configurações</h2>
      <nav className="t06-atalhos" aria-label="Seções das configurações">
        {SECOES.map(([id, nome]) => (
          <a key={id} href={`#${id}`}>
            {nome}
          </a>
        ))}
      </nav>

      <GrupoConfig id="geral" icone={House} titulo="Navegação">
        <ItemConfig titulo="Esconder a barra do topo" dica="Desligado: abas e endereço sempre à vista, como num navegador comum. Ligado: a página ocupa a janela toda e a barra aparece ao encostar o mouse no topo.">
          <Toggle ligado={s.topbar.autoHide} rotulo="Esconder a barra do topo" onChange={(v) => void set('topbar.autoHide', v)} />
        </ItemConfig>
        {s.topbar.autoHide && (
          <ItemConfig titulo="Mostrar a barra ao encostar o mouse no topo" dica="Ctrl+L funciona sempre">
            <Toggle ligado={s.topbar.hoverEnabled} rotulo="Mostrar a barra ao encostar o mouse no topo" onChange={(v) => void set('topbar.hoverEnabled', v)} />
          </ItemConfig>
        )}
        <ItemConfig titulo="Restaurar abas ao abrir">
          <Toggle ligado={s.restoreSession} rotulo="Restaurar abas ao abrir" onChange={(v) => void set('restoreSession', v)} />
        </ItemConfig>
        <ItemConfig titulo="Sites sem a faixa do rodapé" dica="Útil para sites com botões no rodapé (chats, e-mail). Ctrl+E abre a roda em qualquer site." bloco>
          <ListaSites itens={s.dock.disabledSites} onChange={(v) => void set('dock.disabledSites', v)} exemplo="web.whatsapp.com" />
        </ItemConfig>
        <ItemConfig titulo="Mostrar a dica de boas-vindas de novo">
          <BotaoPilula onClick={() => void set('onboardingDone', false).then(() => mostrarAviso('A dica aparece na próxima abertura'))}>Mostrar</BotaoPilula>
        </ItemConfig>
      </GrupoConfig>

      {perfis && (
        <GrupoConfig id="perfis" icone={UserRound} titulo="Perfis">
          <ItemConfig titulo="Perfil em uso" dica="Cada perfil tem cookies, histórico, favoritos e abas separados. Trocar reinicia o navegador.">
            <Seletor valor={perfis.current} opcoes={perfis.list.map((p) => ({ valor: p, texto: p }))} rotulo="Perfil" onChange={(v) => void invoke('profiles:switch', { name: v })} />
          </ItemConfig>
          <ItemConfig titulo="Novo perfil">
            <span className="t06-item-acoes">
              <input className="orb-campo" placeholder="Nome do perfil" maxLength={32} value={novoPerfil} onChange={(e) => setNovoPerfil(e.target.value)} />
              <BotaoPilula
                disabled={!novoPerfil.trim()}
                onClick={async () => {
                  try {
                    setPerfis(await invoke('profiles:create', { name: novoPerfil.trim() }))
                    setNovoPerfil('')
                    mostrarAviso('Perfil criado')
                  } catch (e) {
                    mostrarAviso(e instanceof Error ? e.message.replace(/^.*Error: /, '') : 'Não foi possível criar')
                  }
                }}
              >
                Criar
              </BotaoPilula>
            </span>
          </ItemConfig>
        </GrupoConfig>
      )}

      <GrupoConfig id="privacidade" icone={Shield} titulo="Privacidade e bloqueio">
        <ItemConfig titulo="Bloquear popups" dica="Popups só abrem logo depois de um clique seu">
          <Toggle ligado={s.blockPopups} rotulo="Bloquear popups" onChange={(v) => void set('blockPopups', v)} />
        </ItemConfig>
        <ItemConfig titulo="Sites sem bloqueio de anúncios" bloco>
          <ListaSites itens={s.adblock.disabledSites} onChange={(v) => void set('adblock.disabledSites', v)} exemplo="exemplo.com" />
        </ItemConfig>
        <ItemConfig titulo="Permissões dos sites" dica={perms.length === 0 ? 'Nenhum site pediu permissão ainda. O padrão é negar e perguntar.' : undefined} bloco={perms.length > 0}>
          {perms.map((p) => (
            <div key={p.origin + p.permission} className="t06-item-acoes" style={{ justifyContent: 'flex-start' }}>
              <span className="orb-mono" style={{ flex: 1 }}>
                {p.origin.replace(/^https?:\/\//, '')} · {PERMISSAO[p.permission] ?? p.permission}
              </span>
              <span className={p.decision === 'allow' ? 't06-estado-ok' : 't06-estado-nao'}>{p.decision === 'allow' ? 'Permitido' : 'Bloqueado'}</span>
              <BotaoPilula onClick={() => void invoke('permissions:delete', { origin: p.origin, permission: p.permission }).then(() => setPerms((c) => c.filter((x) => x !== p)))}>
                Esquecer
              </BotaoPilula>
            </div>
          ))}
        </ItemConfig>
        <ItemConfig titulo="Limpar cookies e dados de sites" dica="Você sai das contas dos sites">
          <BotaoPilula
            perigo
            onClick={() =>
              setConfirmar({
                titulo: 'Apagar cookies e dados de sites?',
                texto: 'Você vai sair das contas dos sites. O histórico e os favoritos continuam.',
                fazer: () => invoke('data:clear', { cookies: true, cache: false, history: false, downloads: false }),
                feito: 'Cookies apagados'
              })
            }
          >
            Limpar
          </BotaoPilula>
        </ItemConfig>
        <ItemConfig titulo="Limpar cache">
          <BotaoPilula onClick={() => void invoke('data:clear', { cookies: false, cache: true, history: false, downloads: false }).then(() => mostrarAviso('Cache limpo'))}>Limpar</BotaoPilula>
        </ItemConfig>
        <ItemConfig titulo="Limpar histórico">
          <BotaoPilula
            perigo
            onClick={() => setConfirmar({ titulo: 'Apagar todo o histórico?', texto: 'Todas as visitas guardadas serão apagadas.', fazer: () => invoke('data:clear', { cookies: false, cache: false, history: true, downloads: false }), feito: 'Histórico apagado' })}
          >
            Limpar
          </BotaoPilula>
        </ItemConfig>
        <ItemConfig titulo="Senhas e cartões" dica="O Orbita não guarda senhas nem cartões. Use o Bitwarden (site ou app)." />
      </GrupoConfig>

      <GrupoConfig id="paineis" icone={PanelLeft} titulo="Painéis laterais">
        <ItemConfig titulo="Mostrar painéis na barra" dica="Mensageiros e música numa coluna ao lado da página, com o mesmo login das abas. Fechar o painel só esconde: o site continua recebendo mensagens.">
          <Toggle ligado={s.panels.enabled} rotulo="Mostrar painéis na barra" onChange={(v) => void set('panels.enabled', v)} />
        </ItemConfig>
        {s.panels.enabled &&
          PANELS.map((p) => (
            <ItemConfig key={p.id} titulo={p.title} dica={p.url.replace(/^https:\/\//, '').replace(/\/$/, '')}>
              <Toggle
                ligado={s.panels.shown.includes(p.id)}
                rotulo={`Mostrar ${p.title}`}
                onChange={(v) => void set('panels.shown', v ? [...s.panels.shown, p.id] : s.panels.shown.filter((x) => x !== p.id))}
              />
            </ItemConfig>
          ))}
        {s.panels.enabled && (
          <ItemConfig titulo="Largura do painel">
            <Seletor valor={s.panels.width} opcoes={opcoes([360, 420, 520, 640], s.panels.width, (v) => `${v} px`)} rotulo="Largura do painel" onChange={(v) => void set('panels.width', v)} />
          </ItemConfig>
        )}
      </GrupoConfig>

      <GrupoConfig id="limite" icone={Gauge} titulo="Limite de RAM">
        <ItemConfig titulo="Limitar a memória do navegador" dica="Passando do teto, as abas usadas há mais tempo vão descansar (são recarregadas quando você volta nelas). Abas com som, câmera, fixadas e da lista “nunca dormir” ficam de fora.">
          <Toggle ligado={s.limiter.enabled} rotulo="Limitar a memória do navegador" onChange={(v) => void set('limiter.enabled', v)} />
        </ItemConfig>
        {s.limiter.enabled && (
          <ItemConfig titulo="Teto">
            <Seletor valor={s.limiter.ramGb} opcoes={opcoes(LIMIT_OPTIONS, s.limiter.ramGb, (v) => `${v} GB`)} rotulo="Teto de RAM" onChange={(v) => void set('limiter.ramGb', v)} />
          </ItemConfig>
        )}
      </GrupoConfig>

      <GrupoConfig id="desempenho" icone={Cpu} titulo="Modo descanso detalhado">
        <ItemConfig titulo="Abas em segundo plano: congelar após" dica="Com a janela em uso">
          <CampoNumero valor={s.rest.bgFreezeMin} unidade="min" min={1} max={720} rotulo="Congelar abas em segundo plano após" onChange={(v) => void set('rest.bgFreezeMin', v)} />
        </ItemConfig>
        <ItemConfig titulo="Abas em segundo plano: descartar após">
          <CampoNumero valor={s.rest.bgDiscardMin} unidade="min" min={1} max={1440} rotulo="Descartar abas em segundo plano após" onChange={(v) => void set('rest.bgDiscardMin', v)} />
        </ItemConfig>
        <ItemConfig titulo="Descansar também quando a janela perde o foco" dica="Desligado por padrão: você pode estar usando outro monitor">
          <Toggle ligado={s.rest.onBlur} rotulo="Descansar quando a janela perde o foco" onChange={(v) => void set('rest.onBlur', v)} />
        </ItemConfig>
        <ItemConfig titulo="Nunca dormir abas fixadas">
          <Toggle ligado={s.rest.pinnedExempt} rotulo="Nunca dormir abas fixadas" onChange={(v) => void set('rest.pinnedExempt', v)} />
        </ItemConfig>
        <ItemConfig titulo="Baixar a prioridade dos processos em descanso">
          <Toggle ligado={s.rest.lowerPriority} rotulo="Baixar a prioridade dos processos em descanso" onChange={(v) => void set('rest.lowerPriority', v)} />
        </ItemConfig>
        <ItemConfig titulo="Uso e medição" dica="RAM e CPU de todos os processos, e o roteiro para comparar com o Chrome">
          <BotaoPilula onClick={() => void invoke('nav:go', { input: 'orbita://uso/' })}>Abrir</BotaoPilula>
        </ItemConfig>
      </GrupoConfig>

      <GrupoConfig id="avancado" icone={SlidersHorizontal} titulo="Sistema">
        <ItemConfig titulo="Navegador padrão" dica="Abre as configurações do Windows para escolher o Orbita">
          <BotaoPilula onClick={() => void invoke<string>('app:setDefault').then((r) => mostrarAviso(r || 'Pronto')).catch(() => mostrarAviso('Indisponível'))}>Definir como padrão</BotaoPilula>
        </ItemConfig>
        <ItemConfig
          titulo="Versão do Electron"
          dica={
            electron
              ? electron.newer
                ? `Electron ${electron.latest} disponível (usando ${electron.current}): atualize para receber correções de segurança`
                : `Electron ${electron.current} é a versão mais recente`
              : 'O Chromium do Electron recebe correções de segurança com frequência'
          }
        >
          <BotaoPilula onClick={() => void invoke<typeof electron>('electron:checkVersion').then(setElectron).catch(() => mostrarAviso('Sem conexão'))}>Verificar</BotaoPilula>
        </ItemConfig>
        <ItemConfig titulo="Pasta de dados" dica={<span className="orb-mono">{info?.userData ?? ''}</span>} />
      </GrupoConfig>

      <GrupoConfig id="sobre" icone={Info} titulo="Sobre o Orbita">
        <ItemConfig titulo="Versão" dica={info ? `Orbita ${info.version} · Electron ${info.electron} · Chromium ${info.chrome}` : ''}>
          <BotaoPilula onClick={() => void invoke<string>('app:checkUpdate').then((r) => mostrarAviso(r || 'Verificado')).catch(() => mostrarAviso('Indisponível'))}>Procurar atualização</BotaoPilula>
        </ItemConfig>
      </GrupoConfig>
    </Tela06Configuracoes>
  )
}

mount(<Configuracoes />)
