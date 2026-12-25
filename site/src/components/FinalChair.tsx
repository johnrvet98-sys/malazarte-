import { useEffect, useRef } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { gsap, reduz } from '../lib/motion'
import { abrirAgenda } from '../lib/agendar'
import { useReveal } from '../lib/useReveal'
import ChairSequence, { ChairHandle } from './ChairSequence'

export default function FinalChair() {
  const raiz = useRef<HTMLElement>(null)
  const cad = useRef<ChairHandle>(null)
  useReveal(raiz)

  useEffect(() => {
    if (reduz()) { cad.current?.set(0.35); return }
    const ctx = gsap.context(() => {
      gsap.fromTo('.fc-chair', { scale: 0.86, yPercent: 10 }, {
        scale: 1, yPercent: 0, ease: 'none',
        scrollTrigger: { trigger: raiz.current, start: 'top bottom', end: 'bottom bottom', scrub: 0.6, onUpdate: s => cad.current?.set(1 - s.progress * 0.75) },
      })
    }, raiz)
    return () => ctx.revert()
  }, [])

  return (
    <section ref={raiz} className="relative bg-paper text-noir overflow-hidden pt-24 md:pt-32" aria-label="Agende seu horário">
      <div className="wrap grid12 gap-y-6 relative z-10" data-rv-group>
        <div className="col-span-12 md:col-span-7">
          <h2 className="h-mega">
            <span className="reveal-line"><span className="thin">Sua cadeira</span></span>
            <span className="reveal-line"><span className="bold">está esperando<span className="metal-text">.</span></span></span>
          </h2>
        </div>
        <div className="col-span-12 md:col-span-4 md:col-start-9 self-end" data-rv>
          <p className="text-[16px] md:text-[18px] leading-[1.5] text-noir/65 max-w-[34ch]">Escolha o serviço, o barbeiro e o horário. Leva menos de um minuto.</p>
          <button onClick={() => abrirAgenda()} className="btn-cap btn-dark !min-h-[58px] !pl-7 mt-7">
            Agendar meu corte <span className="ball !w-11 !h-11"><ArrowUpRight size={20} /></span>
          </button>
        </div>
      </div>
      <div className="relative flex justify-center mt-2 md:-mt-6 lg:justify-end lg:pr-[10vw]">
        <div className="absolute bottom-[6%] left-1/2 -translate-x-1/2 w-[70%] md:w-[38%] h-10 rounded-[50%] bg-black/25 blur-2xl" aria-hidden />
        <ChairSequence ref={cad} inicial={1} className="fc-chair relative w-[min(100vw,760px)] h-auto aspect-square origin-bottom" />
      </div>
    </section>
  )
}
