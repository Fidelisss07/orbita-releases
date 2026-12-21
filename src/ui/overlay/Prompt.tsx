import { useState } from 'react'
import { invoke } from '../shared/api'
import { Icon } from '../shared/Icon'
import { useStore } from './store'

const LABELS: Record<string, [string, string]> = {
  media: ['usar sua câmera e/ou microfone', 'camera'],
  'media-video': ['usar sua câmera', 'camera'],
  'media-audio': ['usar seu microfone', 'mic'],
  geolocation: ['saber sua localização', 'location'],
  notifications: ['mostrar notificações', 'bell'],
  'clipboard-read': ['ler a área de transferência', 'file'],
  midi: ['acessar dispositivos MIDI', 'settings'],
  midiSysex: ['acessar dispositivos MIDI', 'settings']
}

export function Prompt() {
  const prompt = useStore((s) => s.prompt)
  const [remember, setRemember] = useState(true)
  if (!prompt) return <div className="prompt-wrap" />
  const [label, icon] = LABELS[prompt.permission] ?? [`usar “${prompt.permission}”`, 'settings']
  const answer = (allow: boolean) => invoke('permission:answer', { id: prompt.id, allow, remember })
  return (
    <div className="prompt-wrap">
      <div className="prompt glass">
        <div className="prompt-icon">
          <Icon name={icon} size={22} />
        </div>
        <div className="prompt-body">
          <div>
            <b className="mono">{prompt.origin.replace(/^https?:\/\//, '')}</b> quer {label}.
          </div>
          <label className="remember">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Lembrar para este site
          </label>
        </div>
        <div className="prompt-actions">
          <button className="btn" onClick={() => answer(false)}>
            Bloquear
          </button>
          <button className="btn primary" onClick={() => answer(true)}>
            Permitir
          </button>
        </div>
      </div>
    </div>
  )
}
