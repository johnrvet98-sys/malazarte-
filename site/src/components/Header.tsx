import { useEffect, useState } from 'react'
import { Menu, X, ArrowUpRight } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { NAV, SITE, instaUrl } from '../config/site'
import { irPara, pararScroll } from '../lib/motion'
import { abrirAgenda } from '../lib/agendar'

export default function Header() {
  const [solido, setSolido] = useState(false)
  const [aberto, setAberto] = useState(false)

  useEffect(() => {
    const f = () => setSolido(window.scrollY > 40)
    f(); window.addEventListener('scroll', f, { passive: true })
    return () => window.removeEventListener('scroll', f)
  }, [])
  useEffect(() => {
    pararScroll(aberto)
    if (!aberto) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setAberto(false)
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [aberto])

  const ir = (id: string) => { setAberto(false); setTimeout(() => irPara(id), aberto ? 280 : 0) }
  const claro = !solido // texto escuro sobre o topo claro

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-50 transition-[background-color,backdrop-filter,color,border-color] duration-500 border-b ${
          solido ? 'bg-[rgba(5,5,5,.92)] backdrop-blur-[12px] text-paper border-white/[.06]' : 'bg-transparent text-noir border-transparent'
        }`}
      >
        <div className="wrap h-[68px] md:h-[78px] flex items-center justify-between gap-4">
          <button onClick={() => ir('inicio')} className="flex items-center gap-3 min-h-[44px] group" aria-label="Barbearia Malazarte, voltar ao início">
            <img src="/logo-160.webp" alt="" width={40} height={40} className="w-10 h-10 md:w-11 md:h-11 rounded-full ring-1 ring-black/10" />
            <span className="leading-none text-left">
              <span className="block font-bold tracking-[-0.04em] text-[19px] md:text-[21px]">{SITE.nome.toUpperCase()}</span>
              <span className={`hidden min-[420px]:block eyebrow !text-[9px] mt-1 ${claro ? 'text-noir/55' : 'text-mute'}`}>Barbearia</span>
            </span>
          </button>

          <nav className="hidden lg:flex items-center gap-1" aria-label="Seções">
            {NAV.map(n => (
              <button key={n.id} onClick={() => ir(n.id)}
                className={`relative px-3.5 min-h-[44px] text-[14px] font-medium tracking-[-0.01em] transition-colors ${claro ? 'text-noir/70 hover:text-noir' : 'text-paper/70 hover:text-paper'} after:absolute after:left-3.5 after:right-3.5 after:bottom-2.5 after:h-px after:bg-gold after:scale-x-0 hover:after:scale-x-100 after:origin-left after:transition-transform after:duration-300`}>
                {n.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button onClick={() => abrirAgenda()}
              className={`btn-cap !min-h-[44px] !pl-5 !pr-1.5 max-[400px]:!pr-5 max-[400px]:!pl-4 !text-[11px] md:!text-[12px] ${claro ? 'btn-dark' : 'btn-light'}`}>
              Agendar <span className="ball !w-8 !h-8 max-[400px]:!hidden"><ArrowUpRight size={16} strokeWidth={2.2} /></span>
            </button>
            <button onClick={() => setAberto(true)} className="lg:hidden grid place-items-center w-11 h-11 rounded-full" aria-label="Abrir menu" aria-expanded={aberto}>
              <Menu size={24} />
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {aberto && (
          <motion.div className="fixed inset-0 z-[60] lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <button className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setAberto(false)} aria-label="Fechar menu" />
            <motion.aside role="dialog" aria-label="Menu"
              className="absolute left-0 top-0 bottom-0 w-[min(86vw,380px)] bg-noir text-paper flex flex-col px-6 pt-5 pb-8 border-r border-white/10"
              initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ type: 'tween', ease: [0.76, 0, 0.24, 1], duration: 0.5 }}>
              <div className="flex items-center justify-between">
                <img src="/logo-160.webp" alt="Malazarte" className="w-12 h-12 rounded-full" />
                <button onClick={() => setAberto(false)} className="grid place-items-center w-11 h-11 rounded-full border border-white/15" aria-label="Fechar menu"><X size={20} /></button>
              </div>
              <nav className="mt-10 flex flex-col" aria-label="Seções">
                {NAV.map((n, i) => (
                  <motion.button key={n.id} onClick={() => ir(n.id)}
                    initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.12 + i * 0.05, duration: 0.45 }}
                    className="flex items-baseline gap-4 py-3 text-left border-b border-white/[.07] min-h-[52px]">
                    <span className="text-[11px] num-gold font-semibold tabular-nums w-6">{String(i + 1).padStart(2, '0')}</span>
                    <span className="text-[30px] font-semibold tracking-[-0.045em] leading-none">{n.label}</span>
                  </motion.button>
                ))}
              </nav>
              <div className="mt-auto space-y-3">
                <button onClick={() => { setAberto(false); abrirAgenda() }} className="btn-cap btn-light w-full justify-between">
                  Agendar meu corte <span className="ball"><ArrowUpRight size={18} /></span>
                </button>
                <a href={instaUrl} target="_blank" rel="noreferrer" className="block text-center text-sm text-mute py-3">@{SITE.instagram}</a>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
