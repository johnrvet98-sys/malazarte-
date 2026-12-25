import { useRef, useState } from 'react'
import { Plus, ArrowUpRight } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { waUrl, SITE } from '../config/site'
import { COMBO_REGRA } from '../config/servicos'
import { useReveal } from '../lib/useReveal'
import { abrirAgenda } from '../lib/agendar'

// Respostas só com o que a barbearia já faz. Nada de regra inventada.
const PERGUNTAS = [
  { q: 'Preciso agendar antes de ir?', a: 'Agendar garante a sua vez no horário que você escolheu. Se preferir chegar sem hora marcada, a equipe também atende por ordem de chegada quando sobra espaço na agenda.' },
  { q: 'Posso escolher meu barbeiro?', a: 'Pode. No agendamento você escolhe o barbeiro e vê só os horários livres da agenda dele.' },
  { q: 'Quais formas de pagamento são aceitas?', a: `Pergunte ao seu barbeiro na hora de agendar ou pelo WhatsApp ${SITE.whatsappTexto}. Ele confirma as opções disponíveis para você.` },
  { q: 'Como faço para remarcar?', a: 'Chame o seu barbeiro no WhatsApp com o dia e o horário novo. Ele confere a agenda e confirma a troca com você.' },
  { q: 'Posso cancelar meu horário?', a: 'Pode. Avise pelo WhatsApp assim que souber, para o horário ficar livre para outro cliente.' },
  { q: 'Como funcionam os planos mensais?', a: `São combos semanais: ${COMBO_REGRA.atendimentos} atendimentos, ${COMBO_REGRA.frequencia}, ${COMBO_REGRA.pagamento}. A cada visita, uma coroa do seu cartão é marcada. Os valores estão na seção de planos.` },
]

export default function FAQ() {
  const raiz = useRef<HTMLElement>(null)
  const [aberta, setAberta] = useState<number | null>(0)
  useReveal(raiz)

  return (
    <section id="duvidas" ref={raiz} className="bg-noir text-paper py-24 md:py-36">
      <div className="wrap grid12 gap-y-12">
        <div className="col-span-12 lg:col-span-4" data-rv-group>
          <p data-rv className="eyebrow text-mute mb-6 flex items-center gap-3"><span className="w-8 metal-line" />Dúvidas</p>
          <h2 className="h-big">
            <span className="reveal-line"><span className="thin">Ainda tem</span></span>
            <span className="reveal-line"><span className="bold">alguma dúvida?</span></span>
          </h2>
          <a data-rv href={waUrl('Olá! Tenho uma dúvida sobre a Malazarte.')} target="_blank" rel="noreferrer" className="btn-cap btn-light mt-9">
            Falar no WhatsApp <span className="ball"><ArrowUpRight size={18} /></span>
          </a>
        </div>

        <ul className="col-span-12 lg:col-span-7 lg:col-start-6 border-t border-white/10" data-rv-group>
          {PERGUNTAS.map((p, i) => {
            const on = aberta === i
            return (
              <li data-rv key={p.q} className="border-b border-white/10">
                <h3>
                  <button onClick={() => setAberta(on ? null : i)} aria-expanded={on} aria-controls={`faq-${i}`}
                    className="w-full flex items-center gap-4 md:gap-6 py-6 md:py-7 text-left min-h-[64px] group">
                    <span className="text-[12px] font-semibold tabular-nums text-gold w-6 shrink-0">{String(i + 1).padStart(2, '0')}</span>
                    <span className="flex-1 text-[19px] md:text-[26px] font-semibold tracking-[-0.035em] leading-[1.15] group-hover:text-gold-pale transition-colors">{p.q}</span>
                    <span className={`grid place-items-center w-10 h-10 shrink-0 rounded-full border transition-all duration-500 ${on ? 'metal-bg text-noir border-transparent rotate-45' : 'border-white/20'}`}><Plus size={18} /></span>
                  </button>
                </h3>
                <AnimatePresence initial={false}>
                  {on && (
                    <motion.div id={`faq-${i}`} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.45, ease: [0.76, 0, 0.24, 1] }} className="overflow-hidden">
                      <p className="pl-10 md:pl-12 pr-14 pb-7 text-[15px] md:text-[17px] leading-[1.6] text-paper/65 max-w-[60ch]">{p.a}</p>
                      {i === 0 && <button onClick={() => abrirAgenda()} className="ml-10 md:ml-12 mb-7 min-h-[44px] text-[14px] underline decoration-gold underline-offset-[6px]">Ver horários livres</button>}
                    </motion.div>
                  )}
                </AnimatePresence>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
