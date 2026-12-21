// Tela 06 — Configurações: modo descanso, bloqueio de anúncios, busca, dock e aparência.
// Busca padrão: DuckDuckGo (no lugar de "Busca do Orbita").
// Abaixo da primeira tela (rolando) ficam as configurações detalhadas (children).
import { useState, type ReactNode } from 'react'
import { Clock, Cpu, Info, MoonStar, Palette, PanelBottom, Play, Plus, RefreshCw, Search, Shield, ShieldCheck, Trash2, X } from 'lucide-react'
import { Favicon } from './common'
import { PaginaInterna, Seletor, Toggle } from './PaginaInterna'
import './tela06.css'

export type CorTema = 'ciano' | 'roxo' | 'magenta' | 'prata'
export const CORES_TEMA: CorTema[] = ['ciano', 'roxo', 'magenta', 'prata']

export interface Escolha<T extends string | number> {
  valor: T
  opcoes: { valor: T; texto: string }[]
}

export interface AcoesConfig {
  descanso?: (v: boolean) => void
  congelar?: (v: number) => void
  descartar?: (v: number) => void
  nuncaDormirAdicionar?: (host: string) => void
  nuncaDormirRemover?: (url: string) => void
  bloqueio?: (v: boolean) => void
  atualizarListas?: () => void
  videos?: (v: boolean) => void
  busca?: (v: string) => void
  dock?: (v: boolean) => void
  tema?: (c: CorTema) => void
}

export interface Tela06Props {
  descanso: { ligado: boolean; congelar: Escolha<number>; descartar: Escolha<number>; nuncaDormir: { titulo: string; url: string }[] }
  bloqueio: { ligado: boolean; listas: string; listasOk?: boolean; videos: boolean }
  busca: Escolha<string>
  dock: boolean
  /** Cor escolhida (null se a cor salva não é uma das quatro). */
  tema: CorTema | null
  /** Indicadores do rodapé: só aparecem com número medido. */
  bloqueadosHoje?: string
  ramEconomizada?: string
  acoes?: AcoesConfig
  /** Configurações detalhadas, abaixo da primeira tela. */
  children?: ReactNode
  sobreposicao?: ReactNode
}

/** Normaliza o que a pessoa digitou para um host: "https://Meet.google.com/x" → "meet.google.com". */
export function paraHost(v: string): string {
  return v
    .trim()
    .replace(/^[a-z]+:\/\//i, '')
    .replace(/[/?#].*$/, '')
    .replace(/:\d+$/, '')
    .toLowerCase()
}

function ChipNovo({ onAdicionar }: { onAdicionar?: (host: string) => void }) {
  const [aberto, setAberto] = useState(false)
  const [v, setV] = useState('')
  const enviar = () => {
    const h = paraHost(v)
    if (h && /^[a-z0-9.-]+$/.test(h)) onAdicionar?.(h)
    setV('')
    setAberto(false)
  }
  if (!aberto)
    return (
      <button className="t06-chip-mais" aria-label="Adicionar site" title="Adicionar site" onClick={() => setAberto(true)}>
        <Plus />
      </button>
    )
  return (
    <input
      autoFocus
      className="t06-chip-campo"
      placeholder="meet.google.com"
      aria-label="Site que nunca dorme"
      value={v}
      onChange={(e) => setV(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') enviar()
        if (e.key === 'Escape') setAberto(false)
      }}
      onBlur={() => (v.trim() ? enviar() : setAberto(false))}
    />
  )
}

export function Tela06Configuracoes(p: Tela06Props) {
  const a = p.acoes ?? {}
  return (
    <PaginaInterna ativa="configuracoes" className="t06" sobreposicao={p.sobreposicao}>
      <div className="t06-fluxo">
        <div className="t06-cartoes">
          <section className="t06-cartao t06-descanso">
            <div className="t06-cab">
              <span className="t06-cab-ico">
                <MoonStar />
              </span>
              <div>
                <h2>Modo descanso</h2>
                <p>Economize memória e mantenha o navegador leve.</p>
              </div>
              <Toggle ligado={p.descanso.ligado} rotulo="Modo descanso" onChange={a.descanso} />
            </div>
            <div className="t06-tempos">
              <div className="t06-tempo" title="Com a janela minimizada, oculta ou a tela bloqueada">
                <Clock />
                <span>Congelar abas após</span>
                <Seletor valor={p.descanso.congelar.valor} opcoes={p.descanso.congelar.opcoes} rotulo="Congelar abas após" onChange={a.congelar} />
              </div>
              <div className="t06-tempo" title="Libera a memória; a página recarrega quando você voltar">
                <Trash2 />
                <span>Descartar abas após</span>
                <Seletor valor={p.descanso.descartar.valor} opcoes={p.descanso.descartar.opcoes} rotulo="Descartar abas após" onChange={a.descartar} />
              </div>
            </div>
            <div className="t06-nunca">
              <span className="t06-nunca-titulo" title="Sites que nunca são congelados nem descartados (chamadas, chats)">
                Nunca dormir <Info />
              </span>
              <div className="t06-chips">
                {p.descanso.nuncaDormir.map((s) => (
                  <span key={s.url} className="t06-chip">
                    <Favicon url={s.url} title={s.titulo} className="t06-chip-fav" />
                    {s.titulo}
                    <button aria-label={`Remover ${s.titulo}`} title="Remover" onClick={() => a.nuncaDormirRemover?.(s.url)}>
                      <X />
                    </button>
                  </span>
                ))}
                <ChipNovo onAdicionar={a.nuncaDormirAdicionar} />
              </div>
            </div>
          </section>

          <section className="t06-cartao t06-bloqueio">
            <div className="t06-cab">
              <span className="t06-cab-ico">
                <ShieldCheck />
              </span>
              <div>
                <h2>Bloqueio de anúncios</h2>
                <p>Navegue sem anúncios e com mais foco.</p>
              </div>
              <Toggle ligado={p.bloqueio.ligado} rotulo="Bloqueio de anúncios" onChange={a.bloqueio} />
            </div>
            <button className="t06-caixa t06-listas" title="Atualizar as listas agora" onClick={a.atualizarListas}>
              <RefreshCw />
              <span>{p.bloqueio.listas}</span>
              <span className={`t06-ok ${p.bloqueio.listasOk === false ? 'pendente' : ''}`} />
            </button>
            <div className="t06-divisor" />
            <div className="t06-videos">
              <Play />
              <span>Bloquear vídeos automáticos</span>
              <Toggle ligado={p.bloqueio.videos} rotulo="Bloquear vídeos automáticos" onChange={a.videos} />
            </div>
            <div className="t06-caixa t06-aviso">
              <Info />
              <span>Vídeos só serão reproduzidos quando você clicar neles.</span>
            </div>
          </section>
        </div>

        <div className="t06-linhas">
          <div className="t06-linha">
            <Search />
            <div>
              <b>Motor de busca</b>
              <small>Escolha seu buscador padrão.</small>
            </div>
            <Seletor className="t06-seletor-largo" valor={p.busca.valor} opcoes={p.busca.opcoes} rotulo="Motor de busca" onChange={a.busca} />
          </div>
          <div className="t06-linha">
            <PanelBottom />
            <div>
              <b>Dock do rodapé</b>
              <small>Ative ou desative a dock de abas.</small>
            </div>
            <Toggle ligado={p.dock} rotulo="Dock do rodapé" onChange={a.dock} />
          </div>
          <div className="t06-linha" id="aparencia">
            <Palette />
            <div>
              <b>Tema e cor de destaque</b>
              <small>Personalize a aparência do navegador.</small>
            </div>
            <div className="t06-cores" role="radiogroup" aria-label="Cor de destaque">
              {CORES_TEMA.map((c) => (
                <button key={c} role="radio" aria-checked={c === p.tema} aria-label={c} title={c} className={`t06-cor t06-cor-${c} ${c === p.tema ? 'ativa' : ''}`} onClick={() => a.tema?.(c)} />
              ))}
            </div>
          </div>
        </div>

        {p.children && <div className="t06-mais">{p.children}</div>}
        <div className="orb-int-fim" />
      </div>

      {(p.bloqueadosHoje || p.ramEconomizada) && (
        <div className="t06-indicadores">
          {p.bloqueadosHoje && (
            <span>
              <Shield /> {p.bloqueadosHoje}
            </span>
          )}
          {p.ramEconomizada && (
            <span title="Memória devolvida ao sistema hoje ao descartar abas paradas">
              <Cpu /> {p.ramEconomizada}
            </span>
          )}
        </div>
      )}
    </PaginaInterna>
  )
}
