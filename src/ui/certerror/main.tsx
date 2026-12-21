import { useState } from 'react'
import { invoke } from '../shared/api'
import { Icon } from '../shared/Icon'
import { mount } from '../shared/mount'
import '../error/error.css'

function CertError() {
  const p = new URLSearchParams(location.search)
  const url = p.get('url') ?? ''
  const desc = p.get('desc') ?? ''
  const [more, setMore] = useState(false)
  let host = url
  try {
    host = new URL(url).host
  } catch {
    /* mantém o texto */
  }
  return (
    <div className="err">
      <div className="err-card danger">
        <Icon name="warn" size={52} stroke={1.3} />
        <h1>Sua conexão com este site não é segura</h1>
        <p>
          O certificado de <b className="mono">{host}</b> não é válido. Alguém pode estar tentando roubar suas informações (senhas, mensagens ou
          cartões).
        </p>
        <p className="muted mono">{desc}</p>
        <div className="err-actions">
          <button className="btn primary" onClick={() => history.length > 2 ? history.go(-2) : location.replace('orbita://newtab/')}>
            Voltar para a segurança
          </button>
        </div>
        {!more ? (
          <button className="link-btn" onClick={() => setMore(true)}>
            Avançado
          </button>
        ) : (
          <div style={{ marginTop: 18 }}>
            <p className="muted">Só continue se você sabe exatamente o que está fazendo (por exemplo, um aparelho da sua rede local).</p>
            <button className="btn danger" onClick={() => invoke('cert:proceed', { url })}>
              Continuar para {host} (não seguro)
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

document.title = 'Conexão não segura'
mount(<CertError />)
