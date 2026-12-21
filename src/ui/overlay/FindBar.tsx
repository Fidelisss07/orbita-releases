import { useEffect, useRef, useState } from 'react'
import { invoke } from '../shared/api'
import { Icon } from '../shared/Icon'
import { useStore } from './store'

export function FindBar() {
  const initial = (useStore((s) => s.payload.find) as { text?: string } | undefined)?.text ?? ''
  const result = useStore((s) => s.find)
  const [text, setText] = useState(initial)
  const ref = useRef<HTMLInputElement>(null)

  useEffect(() => {
    ref.current?.focus()
    ref.current?.select()
    if (initial) void invoke('find:query', { text: initial, forward: true, findNext: false })
  }, [initial])

  const query = (t: string, forward = true, findNext = false) => invoke('find:query', { text: t, forward, findNext })

  return (
    <div className="find-wrap">
      <div className="find glass">
        <Icon name="search" size={16} />
        <input
          ref={ref}
          value={text}
          placeholder="Localizar na página"
          onChange={(e) => {
            setText(e.target.value)
            void query(e.target.value)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void query(text, !e.shiftKey, true)
          }}
        />
        <span className="count mono">{text ? `${result.active}/${result.total}` : ''}</span>
        <button className="icon-btn" title="Anterior (Shift+Enter)" onClick={() => query(text, false, true)}>
          <Icon name="up" />
        </button>
        <button className="icon-btn" title="Próximo (Enter)" onClick={() => query(text, true, true)}>
          <Icon name="down" />
        </button>
        <button className="icon-btn" title="Fechar (Esc)" onClick={() => invoke('find:stop')}>
          <Icon name="close" />
        </button>
      </div>
    </div>
  )
}
