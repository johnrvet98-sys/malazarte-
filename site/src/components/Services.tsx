import { useEffect, useRef, useState } from 'react'
import { gsap, reduz } from '../lib/motion'
import { ArrowUpRight } from 'lucide-react'
import { useVitrine, cardapio, combos, preco, brl } from '../lib/dados'
import { SERVICOS_RESERVA, COMBOS_RESERVA, COMBO_REGRA } from '../config/servicos'
import { irPara } from '../lib/motion'
import { abrirAgenda } from '../lib/agendar'
import { useReveal } from '../lib/useReveal'

// cada serviço do cardápio tem a sua ferramenta
function ferramenta(nome: string) {
  const n = nome.toLowerCase()
  if (n.includes('barba') && n.includes('corte')) return '/3d/clipper.webp'
  if (n.includes('cavanhaque')) return '/3d/comb.webp'
  if (n.includes('barba')) return '/3d/bottle.webp'
  if (n.includes('pigment')) return '/3d/brush.webp'
  if (n.includes('pezinho')) return '/3d/clipper.webp'
  if (n.includes('sobrancelha')) return '/3d/comb.webp'
  if (n.includes('corte')) return '/3d/scissors.webp'
  return '/3d/pomade.webp'
}

const dur = (a: number, b: number) => (a === b ? `${a} min` : `${a} a ${b} min`)

export default function Services() {
  const raiz = useRef<HTMLElement>(null)
  const { vitrine } = useVitrine()
  const lista = vitrine ? cardapio(vitrine.servicos) : SERVICOS_RESERVA
  const pacotes = vitrine ? combos(vitrine.servicos) : COMBOS_RESERVA
  useReveal(raiz, [lista.length])
  const [ativo, setAtivo] = useState(-1)
  const [naLista, setNaLista] = useState(false)
  const ol = useRef<HTMLOListElement>(null)
  const seguidor = useRef<HTMLDivElement>(null)
  const fino = typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches
  const ferramentas = [...new Set(lista.map(s => ferramenta(s.nome)))]
  const ferAtiva = ativo >= 0 && lista[ativo] ? ferramenta(lista[ativo].nome) : null

  // computador: a ferramenta segue a seta do mouse sobre a lista
  useEffect(() => {
    if (!fino || reduz()) return
    const el = ol.current!, f = seguidor.current!
    const qx = gsap.quickTo(f, 'x', { duration: 0.55, ease: 'power3.out' })
    const qy = gsap.quickTo(f, 'y', { duration: 0.55, ease: 'power3.out' })
    const qr = gsap.quickTo(f, 'rotate', { duration: 0.8, ease: 'power3.out' })
    let ultimo = 0
    const mover = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      qx(e.clientX - r.left); qy(e.clientY - r.top)
      qr(Math.max(-22, Math.min(22, (e.clientX - ultimo) * 0.8))); ultimo = e.clientX
    }
    const entrar = () => setNaLista(true)
    const sair = () => { setNaLista(false); setAtivo(-1) }
    el.addEventListener('pointermove', mover); el.addEventListener('pointerenter', entrar); el.addEventListener('pointerleave', sair)
    return () => { el.removeEventListener('pointermove', mover); el.removeEventListener('pointerenter', entrar); el.removeEventListener('pointerleave', sair) }
  }, [fino])

  // celular: ao rolar com o dedo, o serviço que passa no meio da tela acende e mostra a ferramenta
  useEffect(() => {
    if (fino) return
    const rows = ol.current!.querySelectorAll<HTMLElement>('[data-row]')
    const io = new IntersectionObserver(es => {
      es.forEach(e => { if (e.isIntersecting) setAtivo(Number((e.target as HTMLElement).dataset.row)) })
    }, { rootMargin: '-46% 0px -46% 0px' })
    rows.forEach(r => io.observe(r))
    const io2 = new IntersectionObserver(([e]) => { setNaLista(e.isIntersecting); if (!e.isIntersecting) setAtivo(-1) }, { rootMargin: '-40% 0px -40% 0px' })
    io2.observe(ol.current!)
    return () => { io.disconnect(); io2.disconnect() }
  }, [fino, lista.length])

  // combos abrem em leque enquanto rola
  useEffect(() => {
    if (reduz()) return
    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>('.cb-card')
      if (!cards.length) return
      const mid = (cards.length - 1) / 2
      if (window.innerWidth < 768) {
        cards.forEach(c => gsap.fromTo(c, { y: 70, scale: 0.92, opacity: 0.3 }, { y: 0, scale: 1, opacity: 1, ease: 'none', scrollTrigger: { trigger: c, start: 'top 98%', end: 'top 70%', scrub: 0.6 } }))
        return
      }
      cards.forEach((c, i) => {
        const d = i - mid
        gsap.fromTo(c, { xPercent: -d * 100, y: 80 + Math.abs(d) * 40, rotate: 0, scale: 0.9 }, {
          xPercent: 0, y: d === 0 ? -14 : 0, rotate: d * 3, scale: 1, ease: 'none',
          scrollTrigger: { trigger: '.cb-grid', start: 'top 95%', end: 'top 45%', scrub: 0.7 },
        })
      })
    }, raiz)
    return () => ctx.revert()
  }, [pacotes.length])

  return (
    <section id="servicos" ref={raiz} className="relative bg-paper text-noir py-24 md:py-36 overflow-hidden">
      <img src="/3d/comb.webp" alt="" aria-hidden className="absolute right-[-6%] md:right-[3%] top-10 md:top-20 w-[42vw] md:w-[22vw] max-w-[340px] rotate-[-8deg] opacity-95 pointer-events-none" />
      <img src="/3d/scissors.webp" alt="" aria-hidden className="hidden md:block absolute left-[44%] top-24 w-[12vw] max-w-[190px] rotate-[18deg] pointer-events-none" />
      <div className="wrap relative">
        <div className="grid12 gap-y-8" data-rv-group>
          <div className="col-span-12 md:col-span-8">
            <p data-rv className="eyebrow text-noir/55 mb-6 flex items-center gap-3"><span className="w-8 metal-line" />Serviços</p>
            <h2 className="h-big">
              <span className="reveal-line"><span className="thin">Todo estilo</span></span>
              <span className="reveal-line"><span className="bold">tem seu corte.</span></span>
            </h2>
          </div>
          <p data-rv className="col-span-12 md:col-span-4 md:col-start-9 self-end text-[15px] leading-[1.55] text-noir/65 max-w-[34ch]">
            Valores e tempos direto da agenda da barbearia. Toque no serviço para ver os horários livres.
          </p>
        </div>

        <ol ref={ol} className="relative mt-14 md:mt-20 border-t border-noir/15" data-rv-group>
          {/* ferramenta que segue o mouse (computador) */}
          {fino && (
            <div ref={seguidor} className="pointer-events-none absolute left-0 top-0 z-20 w-0 h-0" aria-hidden>
              <div className={`absolute -translate-x-1/2 -translate-y-1/2 w-[200px] h-[200px] transition-[opacity,transform] duration-500 ${naLista && ferAtiva ? 'opacity-100 scale-100' : 'opacity-0 scale-50'}`}>
                {ferramentas.map(src => (
                  <img key={src} src={src} alt="" className={`absolute inset-0 m-auto max-w-full max-h-full object-contain drop-shadow-[0_25px_30px_rgba(0,0,0,.45)] transition-all duration-500 ease-[cubic-bezier(.2,.8,.2,1)] ${src === ferAtiva ? 'opacity-100 scale-100 rotate-0' : 'opacity-0 scale-75 -rotate-12'}`} />
                ))}
              </div>
            </div>
          )}
          {lista.map((s, i) => (
            <li key={s.nome} data-rv data-row={i} onPointerEnter={() => fino && setAtivo(i)}>
              <button onClick={() => abrirAgenda({ servico: s.nome })} data-on={ativo === i}
                className="group relative w-full text-left grid grid-cols-[44px_1fr_auto] md:grid-cols-12 items-center gap-x-3 md:gap-x-6 py-5 md:py-7 border-b border-noir/15 min-h-[64px]">
                <span className="absolute inset-0 bg-noir origin-bottom scale-y-0 group-hover:scale-y-100 group-data-[on=true]:scale-y-100 group-focus-visible:scale-y-100 transition-transform duration-500 ease-[cubic-bezier(.76,0,.24,1)]" aria-hidden />
                <span className="relative md:col-span-1 text-[13px] md:text-[15px] font-semibold tabular-nums num-gold group-hover:text-gold group-data-[on=true]:text-gold transition-colors">{String(i + 1).padStart(2, '0')}</span>
                <span className="relative md:col-span-6 text-[24px] md:text-[44px] font-semibold tracking-[-0.045em] leading-[1.02] group-hover:text-paper group-data-[on=true]:text-paper transition-[color,transform] duration-500 md:group-hover:translate-x-3 md:group-data-[on=true]:translate-x-3 group-data-[on=true]:translate-x-3">{s.nome}</span>
                <span className="relative hidden md:block md:col-span-2 text-[14px] text-noir/55 group-hover:text-paper/60 group-data-[on=true]:text-paper/60 transition-colors">{dur(s.durMin, s.durMax)}</span>
                <span className="relative md:col-span-3 flex items-center justify-end gap-3 md:gap-5">
                  <span className="text-[17px] md:text-[24px] font-medium tracking-[-0.03em] tabular-nums group-hover:text-paper group-data-[on=true]:text-paper transition-colors whitespace-nowrap">{preco(s.min, s.max)}</span>
                  <span className="hidden md:grid w-11 h-11 rounded-full place-items-center border border-noir/20 group-hover:border-transparent group-data-[on=true]:border-transparent group-hover:bg-gold group-data-[on=true]:bg-gold transition-all duration-500 group-hover:rotate-[-45deg] group-data-[on=true]:rotate-[-45deg]"><ArrowUpRight size={18} /></span>
                </span>
                {!fino && (
                  <img src={ferramenta(s.nome)} alt="" aria-hidden
                    className={`absolute z-10 right-[24%] top-1/2 h-[150%] w-auto -translate-y-1/2 pointer-events-none drop-shadow-[0_12px_16px_rgba(0,0,0,.5)] transition-all duration-500 ease-[cubic-bezier(.2,.8,.2,1)] ${ativo === i && naLista ? 'opacity-100 scale-100 rotate-[-10deg]' : 'opacity-0 scale-50 rotate-12'}`} />
                )}
                <span className="relative col-start-2 md:hidden text-[12px] text-noir/50 group-hover:text-paper/60 group-data-[on=true]:text-paper/60 -mt-0.5">{dur(s.durMin, s.durMax)}</span>
              </button>
            </li>
          ))}
        </ol>

        {pacotes.length > 0 && (
          <div className="mt-16 md:mt-24" data-rv-group>
            <div data-rv className="flex items-end justify-between gap-6 flex-wrap">
              <h3 className="text-[30px] md:text-[44px] tracking-[-0.05em] leading-none"><span className="thin">Combos </span><span className="bold">semanais</span></h3>
              <p className="text-[14px] text-noir/55">{COMBO_REGRA.atendimentos} atendimentos · {COMBO_REGRA.frequencia} · {COMBO_REGRA.pagamento}</p>
            </div>
            <ul className="cb-grid mt-6 grid md:grid-cols-3 gap-3 [perspective:1000px]">
              {pacotes.map((c, i) => (
                <li key={c.nome} className="cb-card">
                  <button onClick={() => irPara('planos')} className="group w-full text-left rounded-[20px] bg-noir text-paper p-6 min-h-[150px] flex flex-col relative overflow-hidden shadow-[0_30px_50px_-25px_rgba(0,0,0,.55)] transition-transform duration-500 hover:-translate-y-2">
                    <span className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 bg-[radial-gradient(circle_at_90%_0%,rgba(212,160,23,.28),transparent_60%)]" aria-hidden />
                    <span className="relative text-[12px] font-semibold text-gold tabular-nums">C{i + 1}</span>
                    <span className="relative mt-2 text-[20px] font-semibold tracking-[-0.035em] leading-tight">{c.nome}</span>
                    <span className="relative mt-auto pt-5 flex items-end justify-between">
                      <span className="text-[30px] font-bold tracking-[-0.05em] leading-none metal-text">{preco(c.min, c.max)}</span>
                      <span className="text-[12px] text-paper/50">{brl(c.min / COMBO_REGRA.atendimentos)} por vez</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-10 flex items-center gap-5" data-rv-group>
          <img data-rv src="/3d/clipper.webp" alt="" aria-hidden className="w-12 md:w-16 -rotate-12" />
          <img data-rv src="/3d/brush.webp" alt="" aria-hidden className="w-14 md:w-20 rotate-6" />
          <p data-rv className="text-[13px] text-noir/55 max-w-[40ch]">O tempo pode mudar um pouco de barbeiro para barbeiro. Na hora de agendar, você vê o de quem escolheu.</p>
        </div>
      </div>
    </section>
  )
}
