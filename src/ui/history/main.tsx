// orbita://historico — a tela 08 com o histórico do banco.
import { useCallback, useEffect, useState } from 'react'
import type { HistoryEntry } from '../../shared/types'
import { displayUrl } from '../../shared/url'
import { invoke } from '../shared/api'
import { open } from '../shared/nav'
import { mount } from '../shared/mount'
import { Tela08Historico, type DiaHistorico } from '../screens/Tela08Historico'
import { Aviso, BotaoPilula, Dialogo, Seletor, useAviso } from '../screens/PaginaInterna'

const PAGINA = 200

function rotuloDia(ts: number, agora = new Date()): string {
  const d = new Date(ts)
  const inicio = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
  const dif = Math.round((inicio(agora) - inicio(d)) / 86400_000)
  if (dif === 0) return 'Hoje'
  if (dif === 1) return 'Ontem'
  const s = d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: d.getFullYear() === agora.getFullYear() ? undefined : 'numeric' })
  return s.charAt(0).toUpperCase() + s.slice(1)
}

const PERIODOS: { valor: number; texto: string }[] = [
  { valor: 3600_000, texto: 'Última hora' },
  { valor: 86400_000, texto: 'Últimas 24 horas' },
  { valor: 7 * 86400_000, texto: 'Últimos 7 dias' },
  { valor: 28 * 86400_000, texto: 'Últimas 4 semanas' },
  { valor: 0, texto: 'Todo o período' }
]

const O_QUE = [
  ['history', 'Histórico de navegação', ''],
  ['cookies', 'Cookies e dados de sites', 'Você sai das contas dos sites'],
  ['cache', 'Imagens e arquivos em cache', ''],
  ['downloads', 'Lista de downloads', 'Os arquivos baixados continuam na pasta']
] as const

function Historico() {
  const [q, setQ] = useState('')
  const [itens, setItens] = useState<HistoryEntry[]>([])
  const [carregado, setCarregado] = useState(false)
  const [mais, setMais] = useState(false)
  const [limpando, setLimpando] = useState(false)
  const [periodo, setPeriodo] = useState(86400_000)
  const [oque, setOque] = useState({ history: true, cookies: false, cache: true, downloads: false })
  const [aviso, mostrarAviso] = useAviso()

  const carregar = useCallback(
    async (reset: boolean, desde = 0) => {
      const r = await invoke<HistoryEntry[]>('history:query', { q, limit: PAGINA, offset: reset ? 0 : desde })
      setItens((cur) => (reset ? r : [...cur, ...r]))
      setMais(r.length === PAGINA)
      setCarregado(true)
    },
    [q]
  )

  useEffect(() => {
    const t = setTimeout(() => void carregar(true), 150)
    return () => clearTimeout(t)
  }, [carregar])

  const dias: DiaHistorico[] = []
  for (const it of itens) {
    const titulo = rotuloDia(it.visitedAt)
    let dia = dias[dias.length - 1]
    if (!dia || dia.titulo !== titulo) {
      dia = { titulo, total: 0, visitas: [] }
      dias.push(dia)
    }
    dia.total++
    dia.visitas.push({
      id: it.id,
      hora: new Date(it.visitedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
      titulo: it.title || displayUrl(it.url),
      url: it.url
    })
  }

  const limpar = async () => {
    const desde = periodo ? Date.now() - periodo : 0
    if (oque.history) await invoke('history:clear', { sinceMs: desde })
    if (oque.cookies || oque.cache || oque.downloads) await invoke('data:clear', { cookies: oque.cookies, cache: oque.cache, history: false, downloads: oque.downloads })
    setLimpando(false)
    mostrarAviso('Dados de navegação apagados')
    void carregar(true)
  }

  return (
    <Tela08Historico
      dias={dias}
      busca={q}
      onBusca={setQ}
      onAbrir={(v, nova) => open(v.url, nova)}
      onRemover={(v) => v.id !== undefined && void invoke('history:delete', { id: v.id }).then(() => setItens((c) => c.filter((x) => x.id !== v.id)))}
      onLimpar={() => setLimpando(true)}
      vazio={carregado ? (q ? 'Nada encontrado.' : 'O histórico está vazio.') : undefined}
      rodape={
        mais && (
          <span className="orb-int-mais">
            <BotaoPilula onClick={() => void carregar(false, itens.length)}>Carregar mais</BotaoPilula>
          </span>
        )
      }
      sobreposicao={
        <>
          {limpando && (
            <Dialogo
              titulo="Limpar dados de navegação"
              onFechar={() => setLimpando(false)}
              acoes={
                <>
                  <BotaoPilula onClick={() => setLimpando(false)}>Cancelar</BotaoPilula>
                  <BotaoPilula forte disabled={!Object.values(oque).some(Boolean)} onClick={() => void limpar()}>
                    Limpar agora
                  </BotaoPilula>
                </>
              }
            >
              <div className="orb-marcar">
                <span style={{ flex: 1 }}>Período do histórico</span>
                <Seletor valor={periodo} opcoes={PERIODOS} rotulo="Período" onChange={setPeriodo} />
              </div>
              {O_QUE.map(([k, rotulo, dica]) => (
                <label key={k} className="orb-marcar">
                  <input type="checkbox" checked={oque[k]} onChange={(e) => setOque({ ...oque, [k]: e.target.checked })} />
                  <span>
                    {rotulo}
                    {dica && (
                      <>
                        <br />
                        <small>{dica}</small>
                      </>
                    )}
                  </span>
                </label>
              ))}
            </Dialogo>
          )}
          <Aviso texto={aviso} />
        </>
      }
    />
  )
}

mount(<Historico />)
