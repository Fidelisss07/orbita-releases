// Nova aba: a tela 05 com hora real, atalhos do usuário e indicadores medidos.
import { useEffect, useState } from 'react'
import { invoke } from '../shared/api'
import { open } from '../shared/nav'
import { mount } from '../shared/mount'
import { Tela05NovaAba } from '../screens/Tela05NovaAba'

interface Info {
  shortcuts: { title: string; url: string }[]
  blockedToday: number
  freedTodayKb: number
  sleeping: number
  engine: string
}

export function formatKb(kb: number): string {
  if (kb >= 1024 * 1024) return `${(kb / 1024 / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} GB`
  return `${Math.round(kb / 1024).toLocaleString('pt-BR')} MB`
}

function NewTab() {
  const [now, setNow] = useState(new Date())
  const [info, setInfo] = useState<Info | null>(null)

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000)
    void invoke<Info>('newtab:info').then(setInfo)
    return () => clearInterval(t)
  }, [])

  const hora = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  const data = now.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
  // Indicadores só com valor medido (contador do adblock e memória devolvida ao descartar abas).
  const bloqueados = info && info.blockedToday > 0 ? `${info.blockedToday.toLocaleString('pt-BR')} ${info.blockedToday === 1 ? 'anúncio bloqueado' : 'anúncios bloqueados'} hoje` : undefined
  const ram = info && info.freedTodayKb > 0 ? `RAM economizada: ${formatKb(info.freedTodayKb)}` : undefined

  return (
    <Tela05NovaAba
      hora={hora}
      data={data}
      atalhos={(info?.shortcuts ?? []).slice(0, 8).map((s) => ({ titulo: s.title, url: s.url }))}
      bloqueadosHoje={bloqueados}
      ramEconomizada={ram}
      onBuscar={(q) => open(q)}
      onAtalho={(url) => open(url)}
    />
  )
}

mount(<NewTab />)
