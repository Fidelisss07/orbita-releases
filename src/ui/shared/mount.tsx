import type { ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'framer-motion'
import './tokens.css'
import './page.css'
import { applyAccent, invoke } from './api'

/** Monta uma página interna e aplica a cor de destaque escolhida. */
export function mount(node: ReactNode, fixedAccent?: string): void {
  if (fixedAccent) applyAccent(fixedAccent)
  else
    void invoke<{ theme: { accent: string } }>('settings:get')
      .then((s) => applyAccent(s.theme.accent))
      .catch(() => undefined)
  createRoot(document.getElementById('root')!).render(<MotionConfig reducedMotion="user">{node}</MotionConfig>)
}
