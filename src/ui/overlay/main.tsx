import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'framer-motion'
import '../shared/tokens.css'
import './overlay.css'
import { App } from './App'

createRoot(document.getElementById('root')!).render(
  // "Reduzir movimento" do sistema também desliga as animações do Framer.
  <MotionConfig reducedMotion="user">
    <App />
  </MotionConfig>
)
