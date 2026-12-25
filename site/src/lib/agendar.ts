export type Preset = { servico?: string; barbeiro?: string }
const EV = 'malazarte:agendar'
export const abrirAgenda = (p: Preset = {}) => window.dispatchEvent(new CustomEvent(EV, { detail: p }))
export const ouvirAgenda = (fn: (p: Preset) => void) => {
  const h = (e: Event) => fn((e as CustomEvent).detail || {})
  window.addEventListener(EV, h)
  return () => window.removeEventListener(EV, h)
}
