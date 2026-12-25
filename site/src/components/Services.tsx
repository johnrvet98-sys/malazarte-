import { useRef } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { useVitrine, cardapio, preco } from '../lib/dados'
import { SERVICOS_RESERVA } from '../config/servicos'
import { abrirAgenda } from '../lib/agendar'
import { useReveal } from '../lib/useReveal'

const dur = (a: number, b: number) => (a === b ? `${a} min` : `${a} a ${b} min`)

export default function Services() {
  const raiz = useRef<HTMLElement>(null)
  const { vitrine } = useVitrine()
  const lista = vitrine ? cardapio(vitrine.servicos) : SERVICOS_RESERVA
  useReveal(raiz, [lista.length])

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

        <ol className="mt-14 md:mt-20 border-t border-noir/15" data-rv-group>
          {lista.map((s, i) => (
            <li key={s.nome} data-rv>
              <button onClick={() => abrirAgenda({ servico: s.nome })}
                className="group relative w-full text-left grid grid-cols-[44px_1fr_auto] md:grid-cols-12 items-center gap-x-3 md:gap-x-6 py-5 md:py-7 border-b border-noir/15 min-h-[64px] overflow-hidden">
                <span className="absolute inset-0 bg-noir origin-bottom scale-y-0 group-hover:scale-y-100 group-focus-visible:scale-y-100 transition-transform duration-500 ease-[cubic-bezier(.76,0,.24,1)]" aria-hidden />
                <span className="relative md:col-span-1 text-[13px] md:text-[15px] font-semibold tabular-nums num-gold group-hover:text-gold transition-colors">{String(i + 1).padStart(2, '0')}</span>
                <span className="relative md:col-span-6 text-[24px] md:text-[44px] font-semibold tracking-[-0.045em] leading-[1.02] group-hover:text-paper transition-[color,transform] duration-500 md:group-hover:translate-x-3">{s.nome}</span>
                <span className="relative hidden md:block md:col-span-2 text-[14px] text-noir/55 group-hover:text-paper/60 transition-colors">{dur(s.durMin, s.durMax)}</span>
                <span className="relative md:col-span-3 flex items-center justify-end gap-3 md:gap-5">
                  <span className="text-[17px] md:text-[24px] font-medium tracking-[-0.03em] tabular-nums group-hover:text-paper transition-colors whitespace-nowrap">{preco(s.min, s.max)}</span>
                  <span className="hidden md:grid w-11 h-11 rounded-full place-items-center border border-noir/20 group-hover:border-transparent group-hover:bg-gold transition-all duration-500 group-hover:rotate-[-45deg]"><ArrowUpRight size={18} /></span>
                </span>
                <span className="relative col-start-2 md:hidden text-[12px] text-noir/50 group-hover:text-paper/60 -mt-0.5">{dur(s.durMin, s.durMax)}</span>
              </button>
            </li>
          ))}
        </ol>

        <div className="mt-10 flex items-center gap-5" data-rv-group>
          <img data-rv src="/3d/clipper.webp" alt="" aria-hidden className="w-12 md:w-16 -rotate-12" />
          <img data-rv src="/3d/brush.webp" alt="" aria-hidden className="w-14 md:w-20 rotate-6" />
          <p data-rv className="text-[13px] text-noir/55 max-w-[40ch]">O tempo pode mudar um pouco de barbeiro para barbeiro. Na hora de agendar, você vê o de quem escolheu.</p>
        </div>
      </div>
    </section>
  )
}
