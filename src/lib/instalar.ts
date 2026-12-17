// Instalar o app na tela inicial (Android/PC pelo aviso do navegador; iPhone pelo menu Compartilhar)
type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
let pedido: PromptEvent | null = null
const ouvintes = new Set<() => void>()
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); pedido = e as PromptEvent; ouvintes.forEach((f) => f()) })
  window.addEventListener('appinstalled', () => { pedido = null; ouvintes.forEach((f) => f()) })
  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}))
  }
}
export const instalado = () => typeof window !== 'undefined' &&
  (window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true)
export const ehIphone = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
export const podePedir = () => !!pedido
export async function pedirInstalacao() {
  if (!pedido) return false
  await pedido.prompt()
  const r = await pedido.userChoice
  pedido = null; ouvintes.forEach((f) => f())
  return r.outcome === 'accepted'
}
export function ouvirInstalacao(f: () => void) { ouvintes.add(f); return () => { ouvintes.delete(f) } }
