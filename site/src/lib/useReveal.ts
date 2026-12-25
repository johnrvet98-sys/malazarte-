import { useEffect } from 'react'
import { gsap, reduz } from './motion'

/** Revela .rv-line > span e [data-rv] quando a seção entra na tela. */
export function useReveal(ref: React.RefObject<HTMLElement>, deps: unknown[] = []) {
  useEffect(() => {
    const el = ref.current
    if (!el || reduz()) return
    const ctx = gsap.context(() => {
      el.querySelectorAll<HTMLElement>('[data-rv-group]').forEach(g => {
        const lines = g.querySelectorAll('.reveal-line > span')
        const itens = g.querySelectorAll('[data-rv]')
        const tl = gsap.timeline({ scrollTrigger: { trigger: g, start: 'top 82%', once: true } })
        if (lines.length) tl.from(lines, { yPercent: 108, duration: 1.05, ease: 'expo.out', stagger: 0.08 })
        if (itens.length) tl.from(itens, { y: 28, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.06 }, lines.length ? 0.2 : 0)
      })
    }, el)
    return () => ctx.revert()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}
