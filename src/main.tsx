import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import './lib/instalar'

// depois de uma atualização, se o celular ainda estiver com a versão antiga aberta, recarrega uma vez
window.addEventListener('vite:preloadError', () => {
  try { if (sessionStorage.getItem('recarregou')) return; sessionStorage.setItem('recarregou', '1') } catch { /* ok */ }
  location.reload()
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
