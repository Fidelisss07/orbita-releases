// orbita://uso — medição de memória e processador, na moldura das páginas internas.
import { useEffect, useState } from 'react'
import { Activity, Cpu, Gauge, Layers, MemoryStick, ShieldCheck, Trash2 } from 'lucide-react'
import type { MetricsRecord, MetricsSnapshot } from '../../shared/types'
import { invoke } from '../shared/api'
import { mount } from '../shared/mount'
import { BotaoPilula, PaginaInterna, TituloSecao } from '../screens/PaginaInterna'
import './uso.css'

const mb = (v: number) => (v >= 1024 ? `${(v / 1024).toFixed(2).replace('.', ',')} GB` : `${Math.round(v)} MB`)
const pct = (v: number) => `${v.toFixed(1).replace('.', ',')}%`
const when = (t: number) => new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

const TYPES: Record<string, string> = { Browser: 'Principal', Tab: 'Página', GPU: 'Vídeo', Utility: 'Serviço', Zygote: 'Base' }

function Uso() {
  const [m, setM] = useState<MetricsSnapshot | null>(null)
  const [records, setRecords] = useState<MetricsRecord[]>([])
  const [label, setLabel] = useState('')

  useEffect(() => {
    const load = () => void invoke<MetricsSnapshot>('metrics:get').then(setM)
    load()
    void invoke<MetricsRecord[]>('metrics:history').then(setRecords)
    const t = setInterval(load, 2000)
    return () => clearInterval(t)
  }, [])

  return (
    <PaginaInterna cabecalho={{ icone: Gauge, titulo: 'Uso e medição', subtitulo: 'Memória e processador de todos os processos do navegador.' }}>
      <div className="uso-fluxo">
        {m && (
          <>
            <div className="uso-blocos">
              <div className="uso-bloco">
                <MemoryStick />
                <span>Memória total</span>
                <b data-testid="ram">{mb(m.totalMemMB)}</b>
              </div>
              <div className="uso-bloco">
                <Cpu />
                <span>Processador</span>
                <b>{pct(m.totalCpu)}</b>
              </div>
              <div className="uso-bloco">
                <Layers />
                <span>Abas: acordadas / congeladas / descartadas</span>
                <b>
                  {m.tabs.live} / {m.tabs.frozen} / {m.tabs.discarded}
                </b>
              </div>
              <div className="uso-bloco">
                <ShieldCheck />
                <span>Anúncios bloqueados hoje</span>
                <b>{m.blockedToday.toLocaleString('pt-BR')}</b>
              </div>
            </div>

            <section className="uso-cartao">
              <TituloSecao titulo="Registrar medição" />
              <p className="uso-dica">
                Roteiro: abra as mesmas 10 abas aqui e no Chrome sem extensões. Espere 2 minutos e registre. Minimize por 5 minutos, volte e
                registre de novo. No Chrome, some a memória de todos os processos no Gerenciador de Tarefas. Os números ficam guardados aqui
                e vão para o DECISIONS.md com a data e a versão do Electron ({m.electron}).
              </p>
              <div className="uso-registrar">
                <input
                  type="text"
                  placeholder="Ex.: 10 abas, 2 minutos"
                  aria-label="Nome da medição"
                  value={label}
                  maxLength={80}
                  onChange={(e) => setLabel(e.target.value)}
                />
                <BotaoPilula forte icone={Activity} onClick={() => void invoke<MetricsRecord[]>('metrics:save', { label }).then(setRecords)}>
                  Registrar agora
                </BotaoPilula>
              </div>
              {records.length > 0 && (
                <>
                  <table className="uso-tabela">
                    <thead>
                      <tr>
                        <th>Quando</th>
                        <th>Medição</th>
                        <th>Memória</th>
                        <th>Processador</th>
                        <th>Abas (acordadas / congeladas / descartadas)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {records.map((r) => (
                        <tr key={r.at}>
                          <td>{when(r.at)}</td>
                          <td>{r.label}</td>
                          <td>{mb(r.totalMemMB)}</td>
                          <td>{pct(r.totalCpu)}</td>
                          <td>
                            {r.tabs.live} / {r.tabs.frozen} / {r.tabs.discarded}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <BotaoPilula perigo icone={Trash2} onClick={() => void invoke<MetricsRecord[]>('metrics:clear').then(setRecords)}>
                    Apagar registros
                  </BotaoPilula>
                </>
              )}
            </section>

            <section className="uso-cartao">
              <TituloSecao titulo="Processos agora" extra={`${m.processes.length} processos`} />
              <table className="uso-tabela">
                <thead>
                  <tr>
                    <th>Processo</th>
                    <th>Tipo</th>
                    <th>Memória</th>
                    <th>Processador</th>
                  </tr>
                </thead>
                <tbody>
                  {m.processes.map((p) => (
                    <tr key={p.pid}>
                      <td className="uso-corta">{p.label}</td>
                      <td>{TYPES[p.type] ?? p.type}</td>
                      <td>{mb(p.memMB)}</td>
                      <td>{pct(p.cpu)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="uso-dica">
                Electron {m.electron} · Chromium {m.chrome}. Atualiza a cada 2 segundos.
              </p>
            </section>
          </>
        )}
        <div className="orb-int-fim" />
      </div>
    </PaginaInterna>
  )
}

mount(<Uso />)
