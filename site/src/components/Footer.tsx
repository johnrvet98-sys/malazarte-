import { ArrowUpRight, MapPin, MessageCircle, CalendarClock } from 'lucide-react'
import Instagram from '../lib/Insta'
import { SITE, mapsUrl, instaUrl, waUrl } from '../config/site'
import { abrirAgenda } from '../lib/agendar'
import { irPara } from '../lib/motion'

export default function Footer() {
  const ano = new Date().getFullYear()
  return (
    <footer className="relative bg-noir text-paper pt-20 md:pt-28 pb-10 overflow-hidden">
      <div className="wrap">
        <div className="grid12 gap-y-10">
          <div className="col-span-12 md:col-span-4">
            <img src="/logo-360.webp" alt="Logo Barbearia Malazarte" width={120} height={120} className="w-24 md:w-28 rounded-full" loading="lazy" />
          </div>
          <div className="col-span-6 md:col-span-3">
            <p className="eyebrow text-mute mb-4">Endereço</p>
            <a href={mapsUrl} target="_blank" rel="noreferrer" className="group text-[16px] leading-[1.5] hover:text-gold-pale inline-flex gap-2">
              <MapPin size={18} className="mt-0.5 text-gold shrink-0" />
              <span>{SITE.endereco.linha1}<br />{SITE.endereco.linha2}<br /><span className="text-[13px] text-mute group-hover:text-gold">Abrir no mapa</span></span>
            </a>
          </div>
          <div className="col-span-6 md:col-span-2">
            <p className="eyebrow text-mute mb-4">Horários</p>
            {SITE.horarios ? (
              <ul className="text-[16px] leading-[1.5]">{SITE.horarios.map(h => <li key={h.dias}>{h.dias}: {h.horas}</li>)}</ul>
            ) : (
              <button onClick={() => abrirAgenda()} className="text-left text-[16px] leading-[1.5] inline-flex gap-2 hover:text-gold-pale min-h-[44px]">
                <CalendarClock size={18} className="mt-0.5 text-gold shrink-0" />Ver horários livres na agenda
              </button>
            )}
          </div>
          <div className="col-span-12 md:col-span-3">
            <p className="eyebrow text-mute mb-4">Contato</p>
            <ul className="space-y-1 text-[16px]">
              <li><a href={waUrl('Olá! Vim pelo site da Malazarte.')} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 min-h-[44px] hover:text-gold-pale"><MessageCircle size={18} className="text-gold" />{SITE.whatsappTexto}</a></li>
              <li><a href={instaUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 min-h-[44px] hover:text-gold-pale"><Instagram size={18} className="text-gold" />@{SITE.instagram}</a></li>
            </ul>
          </div>
        </div>

        <button onClick={() => abrirAgenda()} className="group mt-16 md:mt-24 w-full text-left block" aria-label="Agendar meu corte">
          <span className="block metal-line mb-8" />
          <span className="block font-bold tracking-[-0.07em] leading-[.86] text-[clamp(52px,12.6vw,200px)]">
            MALAZARTE<span className="metal-text">.</span>
          </span>
          <span className="mt-4 flex flex-wrap items-center justify-between gap-6">
            <span className="thin tracking-[-0.05em] leading-none text-[clamp(26px,5vw,72px)] text-paper/85">Seu estilo, sua coroa.</span>
            <span className="btn-cap btn-light pointer-events-none">Agendar <span className="ball group-hover:rotate-[-45deg]"><ArrowUpRight size={18} /></span></span>
          </span>
        </button>

        <div className="mt-16 pt-6 border-t border-white/10 flex flex-wrap gap-4 justify-between text-[12px] text-mute">
          <span>© {ano} {SITE.nomeCompleto} · Ouro Branco, MG</span>
          <button onClick={() => irPara('inicio')} className="hover:text-paper min-h-[44px]">Voltar ao topo</button>
        </div>
      </div>
    </footer>
  )
}
