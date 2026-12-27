import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { useStore } from './store/useStore'

// ponytail: E2E test hook, camera hardware can't be driven headlessly. DEV-only, stripped from prod builds.
if (import.meta.env.DEV) {
  (window as unknown as { __store: typeof useStore }).__store = useStore
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
