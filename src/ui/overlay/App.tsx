import { useEffect } from 'react'
import type { BrowserState, FindResult, PermissionPrompt, SwitcherState } from '../../shared/types'
import { applyAccent, invoke, on } from '../shared/api'
import { Dock } from './Dock'
import { Escala } from './Escala'
import { FindBar } from './FindBar'
import { Omnibox } from './Omnibox'
import { Onboarding } from './Onboarding'
import { Prompt } from './Prompt'
import { useStore } from './store'
import { Switcher } from './Switcher'
import { Toast } from './Toast'
import { Topbar } from './Topbar'

export function App() {
  const modes = useStore((s) => s.modes)
  const backdrop = useStore((s) => s.backdrop)
  const accent = useStore((s) => s.state?.accent)
  const fixedBar = useStore((s) => s.state?.fixedBar ?? false)
  const fading = useStore((s) => s.fading)

  useEffect(() => {
    const offs = [
      on<BrowserState>('state', (state) => useStore.setState({ state })),
      on<{ modes: string[]; mode: string | null; payload?: unknown }>('ui:show', (d) =>
        useStore.setState((s) => ({
          modes: d.modes,
          fading: s.fading && d.modes.includes(s.fading.mode) && d.mode !== s.fading.mode ? s.fading : null,
          payload: d.mode ? { ...s.payload, [d.mode]: d.payload } : s.payload,
          backdrop: d.modes.some((m) => FULL.includes(m)) ? s.backdrop : ''
        }))
      ),
      on<{ mode: string; ms: number }>('ui:fade', (fading) => useStore.setState({ fading })),
      on<SwitcherState>('switcher:state', (switcher) => useStore.setState({ switcher })),
      on<string>('dock:backdrop', (backdrop) => useStore.setState({ backdrop })),
      on<FindResult>('find:result', (find) => useStore.setState({ find })),
      on<PermissionPrompt | null>('permission:prompt', (prompt) => useStore.setState({ prompt }))
    ]
    void invoke<BrowserState>('state:get').then((state) => useStore.setState({ state }))
    // Ctrl+Tab é tratado no processo principal; aqui só evita o Tab mover o foco.
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Tab' && (e.ctrlKey || useStore.getState().modes.includes('switcher'))) e.preventDefault()
    }
    window.addEventListener('keydown', onKey, true)
    return () => {
      offs.forEach((f) => f())
      window.removeEventListener('keydown', onKey, true)
    }
  }, [])

  useEffect(() => {
    if (accent) applyAccent(accent)
  }, [accent])

  const full = modes.find((m) => FULL.includes(m))
  // Barra fixa: a barra de endereço abre dentro da própria barra, sem fundo por cima.
  const inline = full === 'omnibox' && fixedBar
  // Com a barra fixa, roda e Ctrl+Tab ocupam só a área da página: a barra continua à vista.
  const abaixo = fixedBar && (full === 'dock' || full === 'switcher')
  const topo = abaixo ? CHROME_H : 0
  const sai = (m: string | undefined) => (fading && m && fading.mode === m ? { animation: `sair ${fading.ms}ms var(--ease) forwards` } : undefined)
  const saindo = sai(full)
  if (modes.length === 0) return <div className="edge-line" />

  return (
    <>
      {full && !inline && (
        <div className="backdrop" data-mode={full} style={{ ...(topo ? { top: topo } : {}), ...saindo }}>
          {backdrop && <img src={backdrop} alt="" />}
        </div>
      )}
      {(modes.includes('dock') || modes.includes('switcher')) && (
        <Escala topo={topo} style={saindo}>
          {modes.includes('dock') && <Dock />}
          {modes.includes('switcher') && <Switcher />}
        </Escala>
      )}
      {modes.includes('onboarding') && <Onboarding />}
      {(!full || inline || abaixo) && (
        <div className="top-stack" style={fixedBar ? undefined : sai('topbar')}>
          {modes.includes('topbar') && <Topbar />}
          {modes.includes('find') && <FindBar />}
          {modes.includes('prompt') && <Prompt />}
          {modes.includes('toast') && <Toast />}
        </div>
      )}
      {modes.includes('omnibox') &&
        (inline ? (
          <div style={sai('omnibox')}>
            <Omnibox />
          </div>
        ) : (
          <Escala style={sai('omnibox')}>
            <Omnibox />
          </Escala>
        ))}
    </>
  )
}

const FULL = ['omnibox', 'dock', 'switcher', 'onboarding']
/** Altura da barra fixa; igual a TOP_HEIGHTS.topbar (Overlay.ts) e --topbar-h. */
const CHROME_H = 86
