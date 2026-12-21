// Pré-visualização das 10 telas com dados fictícios. Teclas 1–9 e 0 trocam de tela; #01…#10 abre direto.
import { useEffect, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { TELAS } from './telas'
import './preview.css'

const lerHash = () => {
  const n = Number(location.hash.slice(1))
  return n >= 1 && n <= 10 ? n : 1
}

function Preview() {
  const [n, setN] = useState(lerHash)
  const [ajuda, setAjuda] = useState(true)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return
      if (/^[0-9]$/.test(e.key) && !e.ctrlKey && !e.altKey) {
        const t = e.key === '0' ? 10 : Number(e.key)
        location.hash = String(t).padStart(2, '0')
      }
      if (e.key === '?') setAjuda((a) => !a)
    }
    const onHash = () => setN(lerHash())
    window.addEventListener('keydown', onKey)
    window.addEventListener('hashchange', onHash)
    const t = setTimeout(() => setAjuda(false), 2500)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('hashchange', onHash)
      clearTimeout(t)
    }
  }, [])
  const tela = TELAS.find((t) => t.n === n)
  const corpo: ReactNode = tela ? tela.render() : <div className="pv-falta">Tela {n} ainda não construída</div>
  return (
    <>
      <div key={n} className="pv-palco">
        {corpo}
      </div>
      {ajuda && !new URLSearchParams(location.search).has('limpo') && (
        <div className="pv-ajuda">
          {String(n).padStart(2, '0')} · {tela?.nome ?? '—'} · teclas 1–0 trocam de tela
        </div>
      )}
    </>
  )
}

createRoot(document.getElementById('root')!).render(<Preview />)
