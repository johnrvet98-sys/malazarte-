import { useEffect, useRef } from 'react'
import { ArrowUpRight } from 'lucide-react'
import Instagram from '../lib/Insta'
import { SITE, instaUrl } from '../config/site'
import { useReveal } from '../lib/useReveal'
import { gsap, reduz } from '../lib/motion'

const CARTAS = [
  { src: '/3d/scissors.webp', r: -9, x: '-4%' },
  { src: '/3d/clipper.webp', r: 3, x: '0%' },
  { src: '/3d/brush.webp', r: 11, x: '4%' },
]

export default function Gallery() {
  const raiz = useRef<HTMLElement>(null)
  useReveal(raiz)
  const fotos = SITE.galeria

  useEffect(() => {
    if (reduz() || fotos.length) return
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.gl-card').forEach((c, i) => {
        gsap.fromTo(c, { y: 120 + i * 40, rotate: 0 }, {
          y: 0, rotate: CARTAS[i].r, ease: 'none',
          scrollTrigger: { trigger: '.gl-stack', start: 'top bottom', end: 'center 55%', scrub: 0.8 },
        })
      })
    }, raiz)
    return () => ctx.revert()
  }, [fotos.length])

  return (
    <section id="galeria" ref={raiz} className="bg-paper text-noir py-24 md:py-36 overflow-hidden">
      <div className="wrap">
        <div className="grid12 gap-y-6" data-rv-group>
          <div className="col-span-12 md:col-span-8">
            <p data-rv className="eyebrow text-noir/55 mb-6 flex items-center gap-3"><span className="w-8 metal-line" />Galeria</p>
            <h2 className="h-big">
              <span className="reveal-line"><span className="thin">O resultado</span></span>
              <span className="reveal-line"><span className="bold">fala por si.</span></span>
            </h2>
          </div>
        </div>

        {fotos.length > 0 ? (
          <div className="mt-14 columns-2 md:columns-3 gap-3 md:gap-5 [&>*]:mb-3 md:[&>*]:mb-5" data-rv-group>
            {fotos.map(f => (
              <img data-rv key={f.src} src={f.src} alt={f.alt} loading="lazy" className="w-full rounded-[18px] grayscale hover:grayscale-0 transition-[filter] duration-700" />
            ))}
          </div>
        ) : (
          <div className="mt-12 md:mt-16 grid12 gap-y-12 items-center">
            <div className="gl-stack col-span-12 md:col-span-7 relative h-[360px] md:h-[520px] flex items-center justify-center">
              {CARTAS.map((c, i) => (
                <div key={c.src} className="absolute w-[38%] md:w-[38%] aspect-[4/5]" style={{ transform: `translateX(${(i - 1) * 58}%)`, zIndex: i === 1 ? 2 : 1 }}>
                  <div className="gl-card w-full h-full rounded-[22px] bg-noir shadow-[0_30px_60px_-20px_rgba(0,0,0,.45)] grid place-items-center overflow-hidden relative" style={{ transform: `rotate(${c.r}deg)` }}>
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(212,160,23,.22),transparent_65%)]" />
                    <img src={c.src} alt="" aria-hidden className="relative w-[62%] h-auto" loading="lazy" />
                  </div>
                </div>
              ))}
            </div>
            <div className="col-span-12 md:col-span-5 md:col-start-8 lg:col-span-4 lg:col-start-9" data-rv-group>
              <p data-rv className="text-[17px] md:text-[19px] leading-[1.5] text-noir/70">
                Os cortes mais recentes saem da cadeira direto para o nosso Instagram. Dá uma olhada antes de escolher o seu.
              </p>
              <a data-rv href={instaUrl} target="_blank" rel="noreferrer" className="btn-cap btn-dark mt-8">
                <Instagram size={18} /> @{SITE.instagram} <span className="ball"><ArrowUpRight size={18} /></span>
              </a>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
