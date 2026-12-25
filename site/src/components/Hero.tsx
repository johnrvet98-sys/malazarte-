import { useEffect, useRef } from 'react'
import { ArrowUpRight, ArrowDown } from 'lucide-react'
import { gsap, reduz, irPara } from '../lib/motion'
import { abrirAgenda } from '../lib/agendar'
import { SITE, instaUrl, mapsUrl } from '../config/site'

const OBJ = [
  { src: '/3d/clock.webp', w: 441, h: 547, cls: 'hero-clock', d: 1.4 },
  { src: '/3d/bottle.webp', w: 279, h: 555, cls: 'hero-bottle', d: 0.8 },
  { src: '/3d/pomade.webp', w: 438, h: 401, cls: 'hero-pomade', d: 1.1 },
  { src: '/3d/clipper.webp', w: 211, h: 497, cls: 'hero-clipper', d: 1.7 },
]

export default function Hero({ pronto }: { pronto: boolean }) {
  const raiz = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!pronto) return
    const el = raiz.current!
    if (reduz()) { gsap.set(el.querySelectorAll('.h-in, .h-obj'), { opacity: 1 }); return }
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'expo.out' } })
      tl.from('.reveal-line > span', { yPercent: 110, duration: 1.25, stagger: 0.09 })
        .to('.h-in', { opacity: 1, y: 0, duration: 1, stagger: 0.08 }, 0.45)
        .fromTo('.h-obj', { opacity: 0, scale: 0.7, y: 60, rotate: (i: number) => [-14, 10, -8, 16][i] },
          { opacity: 1, scale: 1, y: 0, rotate: 0, duration: 1.5, stagger: 0.1 }, 0.25)
      // flutuação contínua
      gsap.utils.toArray<HTMLElement>('.h-float').forEach((f, i) => {
        gsap.to(f, { y: i % 2 ? 14 : -14, rotate: i % 2 ? 2.5 : -2.5, duration: 3.2 + i * 0.4, ease: 'sine.inOut', yoyo: true, repeat: -1 })
      })
      // saída no scroll
      gsap.to('.h-objs', { yPercent: -18, ease: 'none', scrollTrigger: { trigger: el, start: 'top top', end: 'bottom top', scrub: true } })
      gsap.to('.h-title', { yPercent: -10, opacity: 0.25, ease: 'none', scrollTrigger: { trigger: el, start: 'center center', end: 'bottom top', scrub: true } })
    }, el)

    // parallax com o cursor
    const fino = window.matchMedia('(pointer: fine)').matches
    const mover = (e: PointerEvent) => {
      const x = e.clientX / window.innerWidth - 0.5, y = e.clientY / window.innerHeight - 0.5
      el.querySelectorAll<HTMLElement>('.h-par').forEach(p => {
        const d = Number(p.dataset.d || 1)
        gsap.to(p, { x: x * 46 * d, y: y * 34 * d, rotateY: x * 10 * d, rotateX: -y * 8 * d, duration: 1.1, ease: 'power3.out', overwrite: 'auto' })
      })
    }
    if (fino) window.addEventListener('pointermove', mover)
    return () => { ctx.revert(); window.removeEventListener('pointermove', mover) }
  }, [pronto])

  return (
    <section id="inicio" ref={raiz} className="relative bg-paper text-noir overflow-hidden min-h-[100svh] flex flex-col">
      <style>{`
        .hero-clock{right:4%;top:15%;width:clamp(150px,17vw,280px)}
        .hero-bottle{right:24%;top:46%;width:clamp(84px,9vw,150px)}
        .hero-pomade{right:3%;bottom:7%;width:clamp(150px,17vw,270px)}
        .hero-clipper{right:27%;top:12%;width:clamp(60px,6vw,100px)}
        @media (max-width:1023px){
          .hero-clock{right:auto;left:3%;top:auto;bottom:10%;width:31vw}
          .hero-bottle{right:auto;left:36%;top:auto;bottom:22%;width:13vw}
          .hero-pomade{right:3%;top:auto;bottom:8%;width:30vw}
          .hero-clipper{right:auto;top:auto;left:52%;bottom:3%;width:10vw}
        }
        @media (min-width:768px) and (max-width:1023px){
          .hero-clock{width:22vw;left:8%} .hero-pomade{width:22vw;right:8%} .hero-bottle{width:10vw;left:38%} .hero-clipper{width:7vw}
        }
      `}</style>

      {/* luz e marca d'água */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden
        style={{ background: 'radial-gradient(60% 70% at 82% 45%, rgba(212,160,23,.16), transparent 60%), radial-gradient(40% 40% at 10% 0%, rgba(255,255,255,.7), transparent 70%)' }} />
      <div className="absolute -bottom-[3vw] left-0 right-0 text-center font-bold tracking-[-0.08em] leading-none text-[26vw] text-transparent [-webkit-text-stroke:1px_rgba(5,5,5,.06)] select-none pointer-events-none" aria-hidden>MALAZARTE</div>
      <div className="absolute inset-x-0 top-0 h-px metal-bg opacity-60" aria-hidden />

      {/* objetos 3D */}
      <div className="h-objs absolute inset-x-0 bottom-0 h-[64vw] md:h-[40vw] lg:inset-0 lg:h-auto pointer-events-none [perspective:900px]" aria-hidden>
        {OBJ.map(o => (
          <div key={o.cls} className={`absolute ${o.cls}`}>
            <div className="h-par" data-d={o.d}>
              <div className="h-float">
                <img src={o.src} width={o.w} height={o.h} alt="" className="h-obj w-full h-auto opacity-0 drop-shadow-[0_30px_40px_rgba(0,0,0,.22)]" decoding="async" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="wrap relative flex-1 flex flex-col pt-[104px] md:pt-[136px] lg:pt-[150px] pb-[64vw] md:pb-[40vw] lg:pb-10">
        <div className="h-in opacity-0 translate-y-3 flex items-center gap-3 mb-7 md:mb-10">
          <span className="w-8 metal-line" />
          <span className="eyebrow text-noir/60">Barbearia · Centro de Ouro Branco</span>
        </div>

        <h1 className="h-title h-mega max-w-[13.5ch] lg:max-w-[12.6ch] text-noir">
          <span className="sr-only">Ninguém merece ficar esperando uma resposta para marcar seu corte.</span>
          <span aria-hidden className="hidden md:block">
            <span className="reveal-line"><span className="thin">Ninguém merece</span></span>
            <span className="reveal-line"><span className="bold">ficar esperando</span></span>
            <span className="reveal-line"><span className="thin">uma resposta para</span></span>
            <span className="reveal-line"><span className="bold">marcar seu corte<span className="metal-text">.</span></span></span>
          </span>
          <span aria-hidden className="md:hidden">
            <span className="reveal-line"><span className="thin">Ninguém merece</span></span>
            <span className="reveal-line"><span className="bold">ficar esperando</span></span>
            <span className="reveal-line"><span className="thin">uma resposta</span></span>
            <span className="reveal-line"><span className="thin">para&nbsp;</span><span className="bold">marcar</span></span>
            <span className="reveal-line"><span className="bold">seu corte<span className="metal-text">.</span></span></span>
          </span>
        </h1>

        <div className="mt-8 md:mt-12 grid lg:grid-cols-12 gap-6 items-end">
          <p className="h-in opacity-0 translate-y-3 lg:col-span-4 text-[17px] md:text-[19px] leading-[1.45] tracking-[-0.015em] text-noir/70 max-w-[34ch]">
            Seu próximo horário na Malazarte está a poucos toques de distância.
          </p>
          <div className="h-in opacity-0 translate-y-3 lg:col-span-5 flex flex-wrap items-center gap-4">
            <button onClick={() => abrirAgenda()} className="btn-cap btn-dark !min-h-[58px] !pl-7 !text-[13px]">
              Agendar meu corte <span className="ball !w-11 !h-11"><ArrowUpRight size={20} strokeWidth={2.2} /></span>
            </button>
            <button onClick={() => irPara('servicos')} className="min-h-[44px] px-2 text-[14px] font-medium underline decoration-gold underline-offset-[6px] text-noir/80 hover:text-noir">
              Ver serviços
            </button>
          </div>
        </div>

        <div className="h-in opacity-0 translate-y-3 hidden lg:flex mt-auto pt-14 items-end justify-between text-[12px] text-noir/55 max-w-[52%]">
          <a href={mapsUrl} target="_blank" rel="noreferrer" className="hover:text-noir">{SITE.endereco.linha1}<br />{SITE.endereco.linha2}</a>
          <a href={instaUrl} target="_blank" rel="noreferrer" className="hover:text-noir">@{SITE.instagram}</a>
          <button onClick={() => irPara('experiencia')} className="flex items-center gap-2 hover:text-noir min-h-[44px]">Role <ArrowDown size={14} /></button>
        </div>
      </div>
    </section>
  )
}
