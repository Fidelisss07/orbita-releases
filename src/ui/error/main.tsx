import { Icon } from '../shared/Icon'
import { mount } from '../shared/mount'
import './error.css'

const MESSAGES: Record<string, string> = {
  '-105': 'Não foi possível encontrar o endereço do site (DNS).',
  '-106': 'Você parece estar sem internet.',
  '-102': 'O site recusou a conexão.',
  '-118': 'O site demorou demais para responder.',
  '-109': 'O endereço não pode ser alcançado.',
  '-137': 'Falha ao resolver o nome do site.',
  '-21': 'A rede mudou durante o carregamento.',
  '-20': 'Este conteúdo foi bloqueado.',
  crash: 'A página travou e foi encerrada.'
}

function ErrorPage() {
  const p = new URLSearchParams(location.search)
  const url = p.get('url') ?? ''
  const code = p.get('code') ?? ''
  const desc = p.get('desc') ?? ''
  const safeUrl = /^https?:\/\//i.test(url) ? url : ''
  return (
    <div className="err">
      <div className="err-card">
        <Icon name={code === 'crash' ? 'warn' : 'globe'} size={48} stroke={1.2} />
        <h1>{code === 'crash' ? 'Algo deu errado' : 'Não foi possível abrir a página'}</h1>
        <p className="mono err-url">{url}</p>
        <p>{MESSAGES[code] ?? 'O carregamento falhou.'}</p>
        <p className="muted mono">
          {desc} {code && code !== 'crash' ? `(${code})` : ''}
        </p>
        {safeUrl && (
          <button className="btn primary" onClick={() => location.replace(safeUrl)}>
            Tentar de novo
          </button>
        )}
      </div>
    </div>
  )
}

document.title = 'Erro ao carregar'
mount(<ErrorPage />)
