// orbita://downloads — a tela 09 com os downloads reais: pausar, continuar, cancelar, abrir e mostrar na pasta.
import { useEffect, useState } from 'react'
import type { DownloadItemInfo } from '../../shared/types'
import { formatBytes, invoke, on } from '../shared/api'
import { open } from '../shared/nav'
import { mount } from '../shared/mount'
import { Tela09Downloads, tipoArquivo, type DownloadAtivo, type DownloadConcluido } from '../screens/Tela09Downloads'

const bytes = (n: number) => formatBytes(n)

function restante(d: DownloadItemInfo): string {
  if (!d.speed || !d.total) return 'Calculando…'
  const s = Math.round((d.total - d.received) / d.speed)
  if (s < 60) return `Restam ${s} s`
  if (s < 3600) return `Restam ${Math.round(s / 60)} min`
  return `Restam ${Math.round(s / 3600)} h`
}

function ha(t: number): string {
  if (!t) return ''
  const m = Math.round((Date.now() - t) / 60000)
  if (m < 1) return 'agora'
  if (m < 60) return `há ${m} ${m === 1 ? 'minuto' : 'minutos'}`
  const h = Math.round(m / 60)
  if (h < 24) return `há ${h} ${h === 1 ? 'hora' : 'horas'}`
  const d = Math.round(h / 24)
  return `há ${d} ${d === 1 ? 'dia' : 'dias'}`
}

/** Em andamento: baixando, pausado ou interrompido ainda sem ter terminado (pode continuar). */
function emAndamento(d: DownloadItemInfo): boolean {
  return d.state === 'progressing' || d.state === 'paused' || (d.state === 'interrupted' && !d.endedAt)
}

function Downloads() {
  const [lista, setLista] = useState<DownloadItemInfo[]>([])
  const [carregado, setCarregado] = useState(false)
  const [, tique] = useState(0)
  useEffect(() => {
    void invoke<DownloadItemInfo[]>('downloads:list').then((l) => {
      setLista(l)
      setCarregado(true)
    })
    const t = setInterval(() => tique((n) => n + 1), 30000) // atualiza o "há X minutos"
    const off = on<DownloadItemInfo[]>('downloads:changed', setLista)
    return () => {
      clearInterval(t)
      off()
    }
  }, [])

  const porId = new Map(lista.map((d) => [d.id, d]))
  const ativos: DownloadAtivo[] = lista.filter(emAndamento).map((d) => {
    const pct = d.total ? Math.min(100, Math.round((d.received / d.total) * 100)) : 0
    const parado = d.state !== 'progressing'
    return {
      id: d.id,
      nome: d.filename,
      tipo: tipoArquivo(d.filename),
      progressoTexto: `${bytes(d.received)} de ${d.total ? bytes(d.total) : '?'}`,
      porcentagem: pct,
      velocidade: d.state === 'paused' ? 'Pausado' : d.state === 'interrupted' ? 'Interrompido' : `${bytes(d.speed)}/s`,
      restante: parado ? 'Em espera' : restante(d),
      parado
    }
  })
  const concluidos: DownloadConcluido[] = lista
    .filter((d) => d.state === 'completed')
    .map((d) => ({ id: d.id, nome: d.filename, tipo: tipoArquivo(d.filename), info: `${bytes(d.total || d.received)} • Concluído ${ha(d.endedAt || d.startedAt)}` }))
  const falhos: DownloadConcluido[] = lista
    .filter((d) => !emAndamento(d) && d.state !== 'completed')
    .map((d) => ({ id: d.id, nome: d.filename, tipo: tipoArquivo(d.filename), info: `${d.state === 'cancelled' ? 'Cancelado' : 'Falhou'} ${ha(d.endedAt || d.startedAt)}`, falhou: true }))

  const url = (d: { id?: number }) => (d.id !== undefined ? porId.get(d.id)?.url : undefined)
  const recarregar = () => invoke<DownloadItemInfo[]>('downloads:list').then(setLista)

  return (
    <Tela09Downloads
      ativos={ativos}
      concluidos={concluidos}
      falhos={falhos}
      vazio={carregado ? 'Nenhum download ainda.' : undefined}
      acoes={{
        pausar: (d) => void invoke('downloads:pause', { id: d.id }),
        retomar: (d) => void invoke('downloads:resume', { id: d.id }),
        cancelar: (d) => void invoke('downloads:cancel', { id: d.id }),
        abrir: (d) => void invoke('downloads:open', { id: d.id }),
        pasta: (d) => void invoke('downloads:show', { id: d.id }),
        tentarDeNovo: (d) => {
          const u = url(d)
          if (u) open(u, true)
        },
        origem: (d) => {
          const u = url(d)
          if (u) open(new URL(u).origin, true)
        },
        remover: (d) => void invoke('downloads:remove', { id: d.id }).then(recarregar),
        limpar: () => void invoke('downloads:clear').then(recarregar)
      }}
    />
  )
}

mount(<Downloads />)
