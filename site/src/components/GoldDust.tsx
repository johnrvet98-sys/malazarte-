import { useEffect, useRef } from 'react'
import { reduz } from '../lib/motion'

/** Poeira dourada flutuando num feixe de luz (leve: canvas 2D, pausa fora da tela). */
export default function GoldDust({ className = '', n = 70 }: { className?: string; n?: number }) {
  const cv = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = cv.current!
    if (reduz()) return
    const ctx = c.getContext('2d')!
    let w = 0, h = 0, raf = 0, visivel = false
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const ps = Array.from({ length: n }, () => ({ x: Math.random(), y: Math.random(), r: 0.4 + Math.random() * 1.6, v: 0.00012 + Math.random() * 0.0004, f: Math.random() * 6.28, a: 0.25 + Math.random() * 0.6 }))
    const tam = () => { w = c.clientWidth; h = c.clientHeight; c.width = w * dpr; c.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0) }
    tam()
    const ro = new ResizeObserver(tam); ro.observe(c)
    const io = new IntersectionObserver(([e]) => { visivel = e.isIntersecting; if (visivel) { cancelAnimationFrame(raf); raf = requestAnimationFrame(loop) } })
    io.observe(c)
    function loop(t: number) {
      if (!visivel) return
      ctx.clearRect(0, 0, w, h)
      for (const p of ps) {
        p.y -= p.v; if (p.y < -0.02) { p.y = 1.02; p.x = Math.random() }
        const x = (p.x + Math.sin(t / 2400 + p.f) * 0.012) * w, y = p.y * h
        const cx = Math.abs(p.x - 0.5) * 2 // mais brilho no centro do feixe
        const al = p.a * (1 - cx * 0.75) * (0.6 + 0.4 * Math.sin(t / 700 + p.f))
        const g = ctx.createRadialGradient(x, y, 0, x, y, p.r * 3)
        g.addColorStop(0, `rgba(255,236,160,${al})`); g.addColorStop(1, 'rgba(212,160,23,0)')
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, p.r * 3, 0, 6.283); ctx.fill()
      }
      raf = requestAnimationFrame(loop)
    }
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect() }
  }, [n])
  return <canvas ref={cv} className={`pointer-events-none ${className}`} aria-hidden />
}
