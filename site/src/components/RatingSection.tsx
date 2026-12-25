import { useRef } from 'react'
import { ArrowUpRight, Star } from 'lucide-react'
import { SITE, instaUrl } from '../config/site'
import { useReveal } from '../lib/useReveal'
import { CardFanCarousel, type CardItem } from './CardFanCarousel'
import { cartaoAvaliacao, cartaoNota, cartaoConvite } from '../lib/cartaoAvaliacao'

export default function RatingSection() {
  const raiz = useRef<HTMLElement>(null)
  useReveal(raiz)
  const av = SITE.avaliacao
  const cartoes: CardItem[] = [
    ...SITE.depoimentos.map(d => ({ imgUrl: cartaoAvaliacao(d.nome, d.texto, d.estrelas), alt: `${d.estrelas} estrelas, ${d.nome}: ${d.texto}`, linkUrl: SITE.googleUrl })),
    ...(av ? [{ imgUrl: cartaoNota(av.nota, av.total), alt: `Nota ${av.nota} no Google, ${av.total} avaliações`, linkUrl: SITE.googleUrl }] : []),
    { imgUrl: cartaoConvite(), alt: 'Cortou com a gente? Deixe a sua avaliação no Google', linkUrl: SITE.googleUrl },
  ]

  return (
    <section ref={raiz} className="bg-paper text-noir pb-24 md:pb-36" aria-label="Avaliações">
      <div className="wrap grid12 gap-y-6 items-stretch" data-rv-group>
        <div className="col-span-12 lg:col-span-5 border-t border-noir/15 pt-8 md:pt-10">
          {av ? (
            <>
              <div data-rv className="font-bold tracking-[-0.08em] leading-[.8] text-[clamp(110px,15vw,230px)]">{av.nota}</div>
              <p data-rv className="mt-6 text-[17px] text-noir/65">Nota no Google · {av.total} avaliações</p>
              <p data-rv className="mt-3 text-[15px] leading-[1.55] text-noir/55 max-w-[36ch]">Cortou com a gente? Conta como foi no Google. É assim que mais gente de Ouro Branco encontra a Malazarte.</p>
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
        <div data-rv className="col-span-12 lg:col-span-7 relative bg-noir text-paper rounded-[28px] p-7 md:p-10 overflow-hidden flex flex-col min-h-[320px]">
          <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full opacity-30 blur-3xl metal-bg" aria-hidden />
          <div className="relative flex gap-1.5 text-gold" aria-hidden>{[0, 1, 2, 3, 4].map(i => <Star key={i} size={20} fill="currentColor" strokeWidth={0} />)}</div>
          <p className="relative mt-6 text-[26px] md:text-[32px] font-semibold tracking-[-0.04em] leading-[1.05]">Veja o que os clientes dizem e deixe a sua avaliação.</p>
          <div className="relative mt-auto pt-10 flex flex-wrap gap-3">
            <a href={SITE.googleUrl} target="_blank" rel="noreferrer" className="btn-cap btn-light">Ver avaliações no Google <span className="ball"><ArrowUpRight size={18} /></span></a>
            <a href={instaUrl} target="_blank" rel="noreferrer" className="inline-flex items-center min-h-[48px] px-4 text-[14px] text-paper/70 hover:text-paper underline decoration-gold underline-offset-[6px]">@{SITE.instagram}</a>
          </div>
          <div className="mz-fan relative -mx-7 md:-mx-10 mt-8 md:mt-10" aria-label="Avaliações reais da Malazarte no Google">
            <CardFanCarousel cards={cartoes} theme="dark" visible={3} autoplay={4200} />
          </div>
        </div>
      </div>

    </section>
  )
}
