import { useEffect, useRef } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { waUrl } from '../config/site'
import { useReveal } from '../lib/useReveal'
import { gsap, reduz } from '../lib/motion'

export default function GiftCard() {
  const raiz = useRef<HTMLElement>(null)
  const card = useRef<HTMLDivElement>(null)
  useReveal(raiz)

  useEffect(() => {
    const el = card.current!
    if (reduz()) return
    const ctx = gsap.context(() => {
      gsap.fromTo(el, { rotateX: 28, rotateY: -22, y: 80 }, {
        rotateX: 8, rotateY: -12, y: 0, ease: 'none',
        scrollTrigger: { trigger: raiz.current, start: 'top bottom', end: 'center center', scrub: 0.8 },
      })
    })
    const alvo = raiz.current!
    const mover = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      const x = (e.clientX - (r.left + r.width / 2)) / r.width, y = (e.clientY - (r.top + r.height / 2)) / r.height
      gsap.to(el, { rotateY: x * 26, rotateX: -y * 20, duration: 0.6, ease: 'power3.out', overwrite: 'auto' })
      el.style.setProperty('--gx', `${50 + x * 60}%`)
      el.style.setProperty('--gy', `${50 + y * 60}%`)
    }
    const sair = () => gsap.to(el, { rotateY: -12, rotateX: 8, duration: 1, ease: 'power3.out' })
    if (window.matchMedia('(pointer: fine)').matches) { alvo.addEventListener('pointermove', mover); alvo.addEventListener('pointerleave', sair) }
    return () => { ctx.revert(); alvo.removeEventListener('pointermove', mover); alvo.removeEventListener('pointerleave', sair) }
  }, [])

  return (
    <section ref={raiz} className="relative bg-carbon text-paper py-24 md:py-36 overflow-hidden" aria-label="Cartão-presente">
      <div className="wrap grid12 gap-y-16 items-center">
        <div className="col-span-12 lg:col-span-5" data-rv-group>
          <p data-rv className="eyebrow text-mute mb-6 flex items-center gap-3"><span className="w-8 metal-line" />Presente</p>
          <h2 className="h-big">
            <span className="reveal-line"><span className="thin">Uma cadeira.</span></span>
            <span className="reveal-line"><span className="bold">Um presente.</span></span>
          </h2>
          <p data-rv className="mt-7 text-[16px] md:text-[18px] leading-[1.5] text-paper/60 max-w-[38ch]">
            Aniversário, Dia dos Pais ou só porque sim. Chama a gente no WhatsApp e monta o presente com o serviço que ele merece.
          </p>
          <a data-rv href={waUrl('Olá! Quero dar um corte na Malazarte de presente. Como funciona?')} target="_blank" rel="noreferrer" className="btn-cap btn-light mt-9">
            Presentear alguém <span className="ball"><ArrowUpRight size={18} /></span>
          </a>
        </div>

        <div className="col-span-12 lg:col-span-6 lg:col-start-7 [perspective:1200px] flex justify-center">
          <div ref={card} className="relative w-[min(88vw,520px)] aspect-[1.586] rounded-[22px] [transform-style:preserve-3d]" style={{ transform: 'rotateX(8deg) rotateY(-12deg)' }}>
            <div className="absolute -inset-px rounded-[23px] metal-bg" aria-hidden />
            <div className="absolute inset-[1.5px] rounded-[21px] bg-[#0a0a0a] overflow-hidden">
              <div className="absolute inset-0 opacity-70" style={{ background: 'radial-gradient(circle at var(--gx,30%) var(--gy,20%), rgba(255,241,166,.22), transparent 45%)' }} />
              <div className="absolute inset-0 opacity-[.07]" style={{ backgroundImage: 'repeating-linear-gradient(115deg, #fff 0 1px, transparent 1px 9px)' }} />
              <div className="relative h-full p-[6%] flex flex-col justify-between">
                <div className="flex items-start justify-between">
                  <img src="/logo-160.webp" alt="Logo Malazarte" className="w-[18%] rounded-full" />
                  <span className="eyebrow !text-[10px] text-paper/50">Cartão-presente</span>
                </div>
                <div>
                  <div className="text-[clamp(30px,6.4vw,50px)] font-bold tracking-[-0.06em] leading-[.9] metal-text">MALAZARTE</div>
                  <div className="mt-3 flex items-end justify-between text-[11px] md:text-[12px] text-paper/45 tracking-[0.12em] uppercase">
                    <span>Seu estilo, sua coroa</span>
                    <span>Ouro Branco · MG</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="absolute inset-x-[8%] -bottom-10 h-10 rounded-[50%] bg-black/60 blur-2xl [transform:translateZ(-60px)]" aria-hidden />
          </div>
        </div>
      </div>
    </section>
  )
}
