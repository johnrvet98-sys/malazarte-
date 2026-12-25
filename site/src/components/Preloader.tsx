import { useEffect, useRef, useState } from 'react'
import { gsap, reduz, pararScroll } from '../lib/motion'

export default function Preloader({ onFim }: { onFim: () => void }) {
  const raiz = useRef<HTMLDivElement>(null)
  const [vivo, setVivo] = useState(true)
  const fimRef = useRef(onFim)
  fimRef.current = onFim

  useEffect(() => {
    const onFim = () => fimRef.current()
    const el = raiz.current!
    if (reduz()) { setVivo(false); onFim(); return }
    pararScroll(true)
    const img = el.querySelector('img') as HTMLImageElement
    const go = () => {
      const tl = gsap.timeline({
        onComplete: () => { pararScroll(false); setVivo(false) },
      })
      tl.fromTo('.pl-logo', { opacity: 0, scale: 0.94, filter: 'blur(10px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.75, ease: 'power3.out' })
        .fromTo('.pl-shine', { xPercent: -130 }, { xPercent: 130, duration: 0.7, ease: 'power2.inOut' }, 0.35)
        .fromTo('.pl-bar', { scaleX: 0 }, { scaleX: 1, duration: 1, ease: 'power2.inOut' }, 0.1)
        .to('.pl-word', { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out' }, 0.55)
        .add(() => onFim(), 1.15)
        .to(el, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.75, ease: 'expo.inOut' }, 1.2)
        .to('.pl-inner', { yPercent: -18, duration: 0.75, ease: 'expo.inOut' }, 1.2)
    }
    if (img.complete) go(); else { img.onload = go; img.onerror = go }
    const seg = setTimeout(() => { pararScroll(false); setVivo(false); onFim() }, 5000)
    return () => clearTimeout(seg)
  }, [])

  if (!vivo) return null
  return (
    <div ref={raiz} className="fixed inset-0 z-[100] bg-noir grid place-items-center" style={{ clipPath: 'inset(0% 0% 0% 0%)' }} aria-hidden>
      <div className="pl-inner flex flex-col items-center gap-7">
        <div className="pl-logo relative w-[min(46vw,210px)] aspect-square rounded-full overflow-hidden opacity-0">
          <img src="/logo-360.webp" alt="" className="w-full h-full object-cover" />
          <div className="pl-shine absolute inset-0 mix-blend-screen" style={{ background: 'linear-gradient(105deg, transparent 35%, rgba(255,241,166,.55) 50%, transparent 65%)' }} />
        </div>
        <div className="w-[140px] h-px bg-white/10 overflow-hidden"><div className="pl-bar h-full metal-bg origin-left" /></div>
        <div className="pl-word eyebrow text-mute opacity-0 translate-y-2">Barbearia · Ouro Branco</div>
      </div>
    </div>
  )
}
