import { useStore } from './store'

export function Toast() {
  const p = useStore((s) => s.payload.toast) as { text: string; at: number } | undefined
  return (
    <div className="toast-wrap">
      <div className="toast glass" key={p?.at}>
        {p?.text}
      </div>
    </div>
  )
}
