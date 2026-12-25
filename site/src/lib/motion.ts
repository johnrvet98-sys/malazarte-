import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger)
export { gsap, ScrollTrigger }

export const reduz = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

let lenis: Lenis | null = null
export function iniciarLenis() {
  if (reduz() || lenis) return lenis
  lenis = new Lenis({ lerp: 0.1, smoothWheel: true })
  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add(t => lenis?.raf(t * 1000))
  gsap.ticker.lagSmoothing(0)
  return lenis
}
export const pararScroll = (s: boolean) => { if (!lenis) { document.documentElement.style.overflow = s ? 'hidden' : ''; return } s ? lenis.stop() : lenis.start() }

export function irPara(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  if (lenis) lenis.scrollTo(el, { offset: id === 'inicio' ? 0 : -72, duration: 1.4 })
  else el.scrollIntoView({ behavior: reduz() ? 'auto' : 'smooth' })
}
