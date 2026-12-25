import { useRef } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { useVitrine } from '../lib/dados'
import { SITE } from '../config/site'
import { abrirAgenda } from '../lib/agendar'
import { useReveal } from '../lib/useReveal'

const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']

export default function Barbers() {
  const raiz = useRef<HTMLElement>(null)
  const { vitrine, erro } = useVitrine()
  const lista = vitrine?.barbeiros ?? []
  useReveal(raiz, [lista.length])

  return (
    <section id="barbeiros" ref={raiz} className="relative bg-noir text-paper py-24 md:py-36 overflow-hidden grain">
      <div className="wrap relative">
        <div className="grid12 gap-y-6" data-rv-group>
          <div className="col-span-12 md:col-span-8">
            <p data-rv className="eyebrow text-mute mb-6 flex items-center gap-3"><span className="w-8 metal-line" />Barbeiros</p>
            <h2 className="h-big">
              <span className="reveal-line"><span className="thin">Cada cadeira tem</span></span>
              <span className="reveal-line"><span className="bold">um especialista.</span></span>
            </h2>
          </div>
          <p data-rv className="col-span-12 md:col-span-4 self-end text-[15px] leading-[1.55] text-paper/60 max-w-[34ch]">
            Escolha com quem você quer cortar. Cada um tem a própria agenda, e você vê os horários livres na hora.
          </p>
        </div>

        <div className={`mt-14 md:mt-20 grid sm:grid-cols-2 ${lista.length > 2 ? 'lg:grid-cols-3' : ''} gap-4 md:gap-6`} data-rv-group>
          {!vitrine && !erro && [0, 1].map(i => <div key={i} className="aspect-[4/5] rounded-[24px] bg-carbon animate-pulse" />)}
          {erro && <p className="text-paper/60">Não foi possível carregar a equipe agora. Tente de novo em instantes.</p>}
          {lista.map((b, i) => {
            const foto = SITE.fotosBarbeiros[b.id]
            const nServ = vitrine!.servicos.filter(s => s.barbeiro_id === b.id && !s.combo).length
            return (
              <article data-rv key={b.id} className="group relative rounded-[24px] overflow-hidden bg-carbon border border-white/[.07] flex flex-col">
                <div className={`relative overflow-hidden ${lista.length > 2 ? 'aspect-[4/4.2]' : 'aspect-[4/4.2] lg:aspect-[16/10]'}`}>
                  {foto ? (
                    <img src={foto} alt={b.nome} className="absolute inset-0 w-full h-full object-cover grayscale contrast-[1.1] group-hover:scale-[1.04] transition-transform duration-[1.2s]" />
                  ) : (
                    <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(circle_at_50%_40%,#1d1d1d,#0b0b0b_70%)]">
                      <span className="text-[clamp(140px,20vw,240px)] font-bold tracking-[-0.08em] leading-none text-transparent [-webkit-text-stroke:1.5px_rgba(212,160,23,.75)] group-hover:[-webkit-text-stroke:1.5px_#FFD326] transition-all duration-700 group-hover:scale-105">
                        {b.nome.trim()[0]}
                      </span>
                    </div>
                  )}
                  <span className="absolute left-5 top-5 text-[12px] font-semibold tabular-nums text-gold">{String(i + 1).padStart(2, '0')}</span>
                </div>
                <div className="p-6 md:p-7 flex flex-col gap-4 flex-1">
                  <div>
                    <h3 className="text-[28px] md:text-[34px] font-semibold tracking-[-0.045em] leading-none">{b.nome}</h3>
                    <p className="mt-3 text-[14px] text-paper/55">
                      Atende das {b.hora_inicio} às {b.hora_fim}
                      {b.dias_folga.length > 0 && <> · folga {b.dias_folga.map(d => DIAS[d]).join(', ')}</>}
                      {nServ > 0 && <> · {nServ} serviços na agenda</>}
                    </p>
                  </div>
                  <button onClick={() => abrirAgenda({ barbeiro: b.id })} className="btn-cap btn-light self-start mt-auto">
                    Agendar com {b.nome.split(' ')[0]} <span className="ball"><ArrowUpRight size={18} /></span>
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
