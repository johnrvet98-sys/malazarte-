import { useRef } from 'react'
import { ArrowUpRight, Star } from 'lucide-react'
import { SITE, instaUrl } from '../config/site'
import { useReveal } from '../lib/useReveal'

export default function RatingSection() {
  const raiz = useRef<HTMLElement>(null)
  useReveal(raiz)
  const av = SITE.avaliacao

  return (
    <section ref={raiz} className="bg-paper text-noir pb-24 md:pb-36" aria-label="Avaliações">
      <div className="wrap grid12 gap-y-6 items-stretch" data-rv-group>
        <div className="col-span-12 lg:col-span-7 border-t border-noir/15 pt-8 md:pt-10">
          {av ? (
            <>
              <div data-rv className="font-bold tracking-[-0.08em] leading-[.8] text-[clamp(120px,22vw,320px)]">{av.nota}</div>
              <p data-rv className="mt-6 text-[17px] text-noir/65">Nota no Google · {av.total} avaliações</p>
            </>
          ) : (
            <>
              <p data-rv className="eyebrow text-noir/55 mb-6 flex items-center gap-3"><span className="w-8 metal-line" />Avaliações</p>
              <h2 className="h-big">
                <span className="reveal-line"><span className="thin">Sua opinião</span></span>
                <span className="reveal-line"><span className="bold">vale <span className="metal-text">ouro.</span></span></span>
              </h2>
              <p data-rv className="mt-7 text-[16px] md:text-[18px] leading-[1.5] text-noir/65 max-w-[42ch]">
                Cortou com a gente? Conta como foi no Google. É assim que mais gente de Ouro Branco encontra a Malazarte.
              </p>
            </>
          )}
        </div>
        <div data-rv className="col-span-12 lg:col-span-5 relative bg-noir text-paper rounded-[28px] p-7 md:p-10 overflow-hidden flex flex-col min-h-[320px]">
          <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full opacity-30 blur-3xl metal-bg" aria-hidden />
          <div className="relative flex gap-1.5 text-gold" aria-hidden>{[0, 1, 2, 3, 4].map(i => <Star key={i} size={20} fill="currentColor" strokeWidth={0} />)}</div>
          <p className="relative mt-6 text-[26px] md:text-[32px] font-semibold tracking-[-0.04em] leading-[1.05]">Veja o que os clientes dizem e deixe a sua avaliação.</p>
          <div className="relative mt-auto pt-10 flex flex-wrap gap-3">
            <a href={SITE.googleUrl} target="_blank" rel="noreferrer" className="btn-cap btn-light">Ver avaliações no Google <span className="ball"><ArrowUpRight size={18} /></span></a>
            <a href={instaUrl} target="_blank" rel="noreferrer" className="inline-flex items-center min-h-[48px] px-4 text-[14px] text-paper/70 hover:text-paper underline decoration-gold underline-offset-[6px]">@{SITE.instagram}</a>
          </div>
        </div>
      </div>

      {SITE.depoimentos.length > 0 && (
        <div className="wrap mt-10 md:mt-14" data-rv-group>
          <ul className="-mx-[var(--gutter)] px-[var(--gutter)] flex gap-4 overflow-x-auto snap-x snap-mandatory pb-2 [scrollbar-width:none]">
            {SITE.depoimentos.map(d => (
              <li data-rv key={d.nome + d.texto.slice(0, 12)} className="snap-start shrink-0 w-[82vw] sm:w-[420px] rounded-[24px] bg-white/70 border border-noir/10 p-7 flex flex-col">
                <div className="flex gap-1 text-gold" aria-label={`${d.estrelas} estrelas`}>{Array.from({ length: d.estrelas }).map((_, i) => <Star key={i} size={16} fill="currentColor" strokeWidth={0} />)}</div>
                <p className="mt-5 text-[17px] leading-[1.5] tracking-[-0.01em] text-noir/80">“{d.texto}”</p>
                <p className="mt-auto pt-6 text-[13px] text-noir/55">{d.nome}{d.quando ? ` · ${d.quando}` : ''} · Google</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
