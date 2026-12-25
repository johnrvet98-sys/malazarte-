import { useEffect, useRef } from 'react'
import { gsap, reduz } from '../lib/motion'
import { ArrowUpRight, Crown } from 'lucide-react'
import { useVitrine, combos, brl, preco } from '../lib/dados'
import { COMBOS_RESERVA, COMBO_REGRA } from '../config/servicos'
import { waUrl } from '../config/site'
import { useReveal } from '../lib/useReveal'

export default function Plans() {
  const raiz = useRef<HTMLElement>(null)
  const { vitrine } = useVitrine()
  const lista = vitrine ? combos(vitrine.servicos) : COMBOS_RESERVA
  useReveal(raiz, [lista.length])

  // cartões em leque com perspectiva: o do meio sobe, os lados giram, como na referência
  useEffect(() => {
    if (reduz()) return
    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>('.pl-card')
      const mid = (cards.length - 1) / 2
      if (window.innerWidth < 768) {
        cards.forEach(c => gsap.fromTo(c, { y: 90, scale: 0.9, rotateX: 18 }, { y: 0, scale: 1, rotateX: 0, ease: 'none', scrollTrigger: { trigger: c, start: 'top bottom', end: 'top 65%', scrub: 0.6 } }))
        return
      }
      cards.forEach((c, i) => {
        const d = i - mid
        gsap.fromTo(c, { xPercent: -d * 104, y: 140, rotateY: 0, rotateZ: 0, scale: 0.86 }, {
          xPercent: 0, y: d === 0 ? -26 : 10, rotateY: -d * 14, rotateZ: d * 2, scale: 1, ease: 'none',
          scrollTrigger: { trigger: '.pl-grid', start: 'top 95%', end: 'top 35%', scrub: 0.8 },
        })
      })
    }, raiz)
    return () => ctx.revert()
  }, [lista.length])

  return (
    <section id="planos" ref={raiz} className="bg-paper text-noir py-24 md:py-36 overflow-hidden">
      <div className="wrap">
        <div className="grid12 gap-y-6" data-rv-group>
          <div className="col-span-12 md:col-span-8">
            <p data-rv className="eyebrow text-noir/55 mb-6 flex items-center gap-3"><span className="w-8 metal-line" />Planos e combos</p>
            <h2 className="h-big">
              <span className="reveal-line"><span className="thin">Seu estilo em dia.</span></span>
              <span className="reveal-line"><span className="bold">Sempre<span className="metal-text">.</span></span></span>
            </h2>
          </div>
          <p data-rv className="col-span-12 md:col-span-4 self-end text-[15px] leading-[1.55] text-noir/65 max-w-[34ch]">
            {COMBO_REGRA.atendimentos} atendimentos, {COMBO_REGRA.frequencia}, {COMBO_REGRA.pagamento}. Cada vez que você vem, uma coroa do seu cartão é marcada.
          </p>
        </div>

        <div className="pl-grid mt-14 md:mt-24 grid md:grid-cols-3 gap-4 md:gap-5 [perspective:1400px]">
          {lista.map((c, i) => {
            const escuro = i === Math.floor(lista.length / 2)
            return (
              <article key={c.nome} style={{ transformStyle: 'preserve-3d', zIndex: i === Math.floor(lista.length / 2) ? 2 : 1 }}
                className={`pl-card relative rounded-[26px] p-7 md:p-8 flex flex-col md:min-h-[420px] overflow-hidden border ${escuro ? 'bg-noir text-paper border-transparent' : 'bg-white/60 border-noir/10'}`}>
                {escuro && <div className="absolute -right-20 -top-20 w-72 h-72 rounded-full opacity-25 blur-3xl metal-bg" aria-hidden />}
                <div className="relative flex items-center justify-between">
                  <span className={`text-[12px] font-semibold tabular-nums ${escuro ? 'text-gold' : 'num-gold'}`}>{String(i + 1).padStart(2, '0')}</span>
                  <div className="flex gap-1.5" aria-label={`${COMBO_REGRA.atendimentos} atendimentos`}>
                    {Array.from({ length: COMBO_REGRA.atendimentos }).map((_, k) => (
                      <span key={k} className={`grid place-items-center w-8 h-8 rounded-full border ${escuro ? 'border-gold/50 text-gold' : 'border-noir/20 text-[#8C6100]'}`}><Crown size={14} /></span>
                    ))}
                  </div>
                </div>
                <h3 className="relative mt-10 text-[28px] md:text-[32px] font-semibold tracking-[-0.045em] leading-[1.02]">{c.nome}</h3>
                <p className={`relative mt-3 text-[14px] ${escuro ? 'text-paper/55' : 'text-noir/55'}`}>Combo semanal · {COMBO_REGRA.atendimentos} vezes</p>
                <div className="relative mt-auto pt-10">
                  <div className="text-[46px] md:text-[54px] font-bold tracking-[-0.06em] leading-none tabular-nums">{preco(c.min, c.max)}</div>
                  <p className={`mt-2 text-[13px] ${escuro ? 'text-paper/55' : 'text-noir/55'}`}>sai a {brl(c.min / COMBO_REGRA.atendimentos)} por atendimento</p>
                  <a href={waUrl(`Olá! Tenho interesse no combo semanal ${c.nome}.`)} target="_blank" rel="noreferrer"
                    className={`btn-cap mt-7 w-full justify-between ${escuro ? 'btn-light' : 'btn-dark'}`}>
                    Quero esse combo <span className="ball"><ArrowUpRight size={18} /></span>
                  </a>
                </div>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
