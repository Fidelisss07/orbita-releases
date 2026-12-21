// Barra fixa do app: fileira de abas + barra de endereço, com o estado real.
import { displayUrl } from '../../shared/url'
import { invoke } from '../shared/api'
import { BarraNavegador } from '../screens/BarraNavegador'
import { useStore } from './store'

export function Topbar() {
  const state = useStore((s) => s.state)
  const editando = useStore((s) => s.modes.includes('omnibox'))
  if (!state) return <div className="topbar-wrap" />
  const tab = state.tabs.find((t) => t.id === state.activeId)

  const web = !!tab && /^https?:/.test(tab.url)
  const newtab = !tab || tab.url.startsWith('orbita://newtab') || tab.url.startsWith('orbita://incognito')
  // Página de erro: a barra mostra o endereço que falhou (como nos outros navegadores).
  const falhou = tab && /^orbita:\/\/(error|certerror)\//.test(tab.url) ? new URL(tab.url).searchParams.get('url') : null
  const real = falhou && /^https?:\/\//i.test(falhou) ? falhou : tab?.url ?? ''
  const url = !tab || newtab ? '' : displayUrl(real) || real
  const zoom = tab && tab.zoom !== 0 ? Math.round(Math.pow(1.2, tab.zoom) * 100) : undefined

  return (
    <div className={`topbar-wrap ${state.fixedBar ? '' : 'solta'}`}>
      <BarraNavegador
        abas={state.tabs.map((t) => ({
          id: t.id,
          titulo: t.title,
          url: t.url,
          favicon: t.favicon,
          carregando: t.loading,
          audivel: t.audible,
          mudo: t.muted,
          fixada: t.pinned,
          anonima: t.incognito
        }))}
        ativa={state.activeId}
        url={url}
        seguranca={tab?.security ?? 'none'}
        carregando={tab?.loading}
        podeVoltar={tab?.canGoBack}
        podeAvancar={tab?.canGoForward}
        anonima={tab?.incognito}
        zoom={zoom}
        bloqueados={tab?.blocked}
        mostrarBloqueio={state.adblockOn && web}
        bloqueioDesligado={state.adblockSiteOff}
        favoritado={web ? state.bookmarked : undefined}
        maximizado={state.maximized}
        editando={editando}
        paineis={state.panels.map((x) => ({ id: x.id, titulo: x.title, favicon: x.favicon, aberto: x.open, carregado: x.loaded }))}
        ramMB={state.ramMB}
        ramLimiteMB={state.ramLimitMB}
        acoes={{
          ativar: (id) => id !== state.activeId && void invoke('tabs:activate', { id }),
          fechar: (id) => void invoke('tabs:close', { id }),
          som: (id, mudo) => void invoke('tabs:mute', { id, muted: mudo }),
          mover: (id, index) => void invoke('tabs:move', { id, index }),
          menu: (id) => void invoke('tabs:menu', { id }),
          novaAba: () => void invoke('tabs:new', {}),
          voltar: () => void invoke('nav:back'),
          avancar: () => void invoke('nav:forward'),
          recarregar: () => void invoke('nav:reload'),
          parar: () => void invoke('nav:stop'),
          endereco: () => void invoke('ui:open', { name: 'omnibox' }),
          favoritar: () => void invoke('bookmark:toggle'),
          bloqueio: () => void invoke('adblock:toggleSite'),
          roda: () => void invoke('ui:open', { name: 'dock' }),
          pagina: (name) => void invoke('ui:page', { name }),
          anonima: () => void invoke('tabs:new', { incognito: true }),
          minimizar: () => void invoke('win:minimize'),
          maximizar: () => void invoke('win:maximize'),
          fecharJanela: () => void invoke('win:close'),
          menuOrbita: () => void invoke('app:menu'),
          painel: (id) => void invoke('panel:toggle', { id }),
          painelMenu: (id) => void invoke('panel:menu', { id })
        }}
      />
    </div>
  )
}
