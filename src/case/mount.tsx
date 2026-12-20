import { StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import '@/index.css'
import { initAnalytics } from '@/lib/analytics'

/** Entry point for a project page (projects/<slug>.html → src/pages/<slug>.tsx). */
export function mount(page: ReactNode) {
  createRoot(document.getElementById('root')!).render(<StrictMode>{page}</StrictMode>)
  initAnalytics()
}
