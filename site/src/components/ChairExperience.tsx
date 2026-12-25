import { useEffect, useRef } from 'react'
import { gsap, reduz } from '../lib/motion'
import ChairSequence, { ChairHandle } from './ChairSequence'
import GoldDust from './GoldDust'

const FRASES = ['Uma cadeira.', 'Uma experiência.', 'Seu estilo.']

export default function ChairExperience() {
  const raiz = useRef<HTMLElement>(null)
  const cad = useRef<ChairHandle>(null)

  useEffect(() => {
    const el = raiz.current!
    if (reduz()) { cad.current?.set(0.5); return }
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: el, start: 'top top', end: 'bottom bottom', scrub: 0.6,
          onUpdate: s => cad.current?.set(s.progress),
        },
      })
      tl.fromTo('.cx-chair', { yPercent: 38, scale: 0.78 }, { yPercent: 0, scale: 1, duration: 1 }, 0)
        .fromTo('.cx-glow', { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1.15, duration: 0.7 }, 0)
        .fromTo('.cx-beam', { opacity: 0 }, { opacity: 1, duration: 0.35 }, 0.05)
      FRASES.forEach((_, i) => {
        tl.fromTo(`.cx-f${i}`, { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.14, ease: 'power2.out' }, 0.08 + i * 0.24)
      })
      tl.fromTo('.cx-rule', { scaleX: 0 }, { scaleX: 1, duration: 0.9 }, 0.05)
        .fromTo('.cx-foot', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.15 }, 0.78)
    }, el)
    return () => ctx.revert()
  }, [])

  return (
    <section id="experiencia" ref={raiz} className="relative bg-noir text-paper h-[260vh] md:h-[300vh]" aria-label="Uma cadeira. Uma experiência. Seu estilo.">
      <div className="sticky top-0 h-[100svh] overflow-hidden grain">
        {/* feixe de luz de cima */}
        <div className="cx-beam absolute right-[-10%] md:right-[6vw] top-0 w-[120vw] md:w-[52vw] h-full pointer-events-none"
          style={{ background: 'conic-gradient(from 180deg at 50% -8%, transparent 160deg, rgba(255,226,140,.10) 172deg, rgba(255,236,170,.16) 180deg, rgba(255,226,140,.10) 188deg, transparent 200deg)' }} />
        <GoldDust className="absolute right-0 md:right-[6vw] top-0 w-full md:w-[52vw] h-full" />
        <div className="absolute inset-x-0 bottom-0 h-[22%] bg-gradient-to-t from-black via-black/60 to-transparent z-[1] pointer-events-none" />
        <div className="absolute left-1/2 md:left-auto md:right-[16vw] bottom-[7%] md:bottom-[8%] w-[70vw] md:w-[34vw] h-px metal-bg opacity-50 blur-[1px] z-[1] -translate-x-1/2 md:translate-x-0" aria-hidden />
        <div className="cx-glow absolute left-1/2 md:left-auto md:right-[8vw] top-[58%] -translate-x-1/2 md:translate-x-0 -translate-y-1/2 w-[120vw] md:w-[70vw] aspect-square rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(closest-side, rgba(212,160,23,.24), rgba(212,160,23,.07) 45%, transparent 72%)' }} />

        <div className="wrap relative h-full grid12 content-between pt-[96px] md:pt-[120px] pb-8 md:pb-12">
          <div className="col-span-12 md:col-span-7 relative z-10">
            <p className="eyebrow text-mute mb-6 flex items-center gap-3"><span className="w-8 metal-line" />A experiência</p>
            <h2 className="h-big">
              {FRASES.map((f, i) => (
                <span key={f} className="reveal-line">
                  <span className={`cx-f${i} ${i === 1 ? 'thin' : 'bold'} ${i === 2 ? 'metal-text' : ''}`}>{f}</span>
                </span>
              ))}
            </h2>
          </div>
          <div className="cx-foot hidden md:block col-span-12 md:col-start-9 md:col-span-4 relative z-10 self-end">
            <div className="cx-rule metal-line origin-left mb-5" />
            <p className="text-[15px] md:text-[16px] leading-[1.55] text-paper/65 max-w-[36ch]">
              Cada atendimento começa na cadeira e termina no espelho. O resto é detalhe, e é no detalhe que a gente trabalha.
            </p>
          </div>
        </div>

        <div className="absolute inset-x-0 bottom-[7%] md:bottom-[8%] top-[30%] md:top-[14%] flex justify-center md:justify-end md:pr-[3vw] pointer-events-none">
          <ChairSequence ref={cad} inicial={0} className="cx-chair h-full w-auto max-w-[118vw] aspect-square object-contain origin-bottom [-webkit-box-reflect:below_-2%_linear-gradient(transparent_72%,rgba(255,255,255,.16))]" />
        </div>
      </div>
    </section>
  )
}
