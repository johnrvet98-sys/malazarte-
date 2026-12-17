import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Home, CalendarDays, Users, Wallet, Menu, Scissors, Package, ShieldCheck, UserCog, LogOut, MessageCircle, X, Download, Share, SquarePlus,
} from 'lucide-react'
import { ehIphone, instalado, ouvirInstalacao, pedirInstalacao, podePedir } from '../lib/instalar'
import { useAuth } from '../hooks/useAuth'
import { useWhatsApp } from '../hooks/useWhatsApp'
import { Avatar, Sheet } from './ui'
import { cn } from '../lib/utils'

const ITENS = [
  { to: '/', label: 'Início', icon: Home },
  { to: '/agenda', label: 'Agenda', icon: CalendarDays },
  { to: '/clientes', label: 'Clientes', icon: Users },
  { to: '/servicos', label: 'Serviços e combos', icon: Scissors },
  { to: '/estoque', label: 'Estoque', icon: Package },
  { to: '/financeiro', label: 'Financeiro', icon: Wallet },
  { to: '/whatsapp', label: 'WhatsApp', icon: MessageCircle },
]

/** Conteúdo do menu lateral (igual no PC e na gaveta do celular) */
function Navegacao({ onNavegar }: { onNavegar?: () => void }) {
  const { profile, isAdmin, sair } = useAuth()
  const wa = useWhatsApp()
  const nav = useNavigate()
  const [, refazer] = useState(0)
  const [ajudaIphone, setAjudaIphone] = useState(false)
  useEffect(() => ouvirInstalacao(() => refazer((n) => n + 1)), [])
  const mostrarInstalar = !instalado() && (podePedir() || ehIphone())
  const itens = [
    ...ITENS,
    ...(isAdmin ? [{ to: '/equipe', label: 'Equipe', icon: ShieldCheck }] : []),
    { to: '/perfil', label: 'Meu perfil', icon: UserCog },
  ]

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-5 pt-6 pb-5">
        <img src="/logo-320.webp" alt="Malazarte" className="h-12 w-12 rounded-full" />
        <div>
          <p className="font-display text-lg font-bold gold-text leading-tight">MALAZARTE</p>
          <p className="text-[11px] tracking-[.3em] text-ink-300">BARBEARIA</p>
        </div>
      </div>

      <button
        onClick={() => { nav('/perfil'); onNavegar?.() }}
        className="mx-3 mb-3 flex items-center gap-3 rounded-2xl border border-ink-700 bg-ink-850 p-3 text-left hover:border-gold-500/40"
      >
        <Avatar nome={profile?.nome || ''} cor={profile?.cor} size={40} />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold truncate">{profile?.nome}</p>
          <p className="text-xs text-ink-400">{isAdmin ? 'Administrador' : 'Barbeiro'}</p>
        </div>
      </button>

      <nav className="flex-1 overflow-y-auto px-3 space-y-1">
        {itens.map((i) => (
          <NavLink
            key={i.to} to={i.to} end={i.to === '/'} onClick={onNavegar}
            className={({ isActive }) => cn(
              'flex items-center gap-3 rounded-xl px-3.5 py-3 text-[15px] transition',
              isActive ? 'bg-gold-500/10 text-gold-300 shadow-[inset_3px_0_0_#D4AF37]' : 'text-ink-300 hover:bg-ink-800 hover:text-neutral-100',
            )}
          >
            <i.icon className="h-5 w-5" />
            <span className="flex-1">{i.label}</span>
            {i.to === '/whatsapp' && wa.configurado && (
              <span className={cn('h-2 w-2 rounded-full', wa.status === 'conectado' ? 'bg-emerald-400' : 'bg-ink-500')} />
            )}
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-t border-ink-700 pb-safe space-y-1">
        {mostrarInstalar && (
          <button onClick={() => (podePedir() ? pedirInstalacao() : setAjudaIphone(true))} className="w-full flex items-center gap-3 rounded-xl px-3.5 py-3 text-[15px] text-gold-300 hover:bg-gold-500/10">
            <Download className="h-5 w-5" /> Instalar o app no celular
          </button>
        )}
        <button onClick={sair} className="w-full flex items-center gap-3 rounded-xl px-3.5 py-3 text-[15px] text-rose-300 hover:bg-rose-500/10">
          <LogOut className="h-5 w-5" /> Sair
        </button>
      </div>
      <Sheet open={ajudaIphone} onClose={() => setAjudaIphone(false)} title="Instalar no iPhone">
        <ol className="space-y-3 text-[15px]">
          <li className="flex gap-3"><span className="grid place-items-center h-7 w-7 rounded-full gold-bg text-ink-950 font-bold text-sm shrink-0">1</span><span>Abra este app no <b>Safari</b>.</span></li>
          <li className="flex gap-3"><span className="grid place-items-center h-7 w-7 rounded-full gold-bg text-ink-950 font-bold text-sm shrink-0">2</span><span>Toque em <b>Compartilhar</b> <Share className="inline h-4 w-4 text-sky-400" /> na barra de baixo.</span></li>
          <li className="flex gap-3"><span className="grid place-items-center h-7 w-7 rounded-full gold-bg text-ink-950 font-bold text-sm shrink-0">3</span><span>Escolha <b>Adicionar à Tela de Início</b> <SquarePlus className="inline h-4 w-4" /> e confirme.</span></li>
        </ol>
        <p className="text-sm text-ink-400 mt-4">Pronto: a Malazarte vira um ícone no celular e abre em tela cheia, como um app.</p>
      </Sheet>
    </div>
  )
}

export default function Layout() {
  const { profile } = useAuth()
  const [aberto, setAberto] = useState(false)
  const loc = useLocation()
  const nav = useNavigate()
  const atual = [...ITENS, { to: '/equipe', label: 'Equipe' }, { to: '/perfil', label: 'Meu perfil' }]
    .find((i) => (i.to === '/' ? loc.pathname === '/' : loc.pathname.startsWith(i.to)))

  // fecha a gaveta ao trocar de página e trava a rolagem quando aberta
  useEffect(() => setAberto(false), [loc.pathname])
  useEffect(() => {
    document.body.style.overflow = aberto ? 'hidden' : ''
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setAberto(false)
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [aberto])

  return (
    <div className="min-h-full lg:pl-72">
      {/* Menu fixo no PC */}
      <aside className="hidden lg:block fixed inset-y-0 left-0 w-72 border-r border-ink-700 bg-ink-950/80 backdrop-blur">
        <Navegacao />
      </aside>

      {/* Topo no celular: logo à esquerda, menu no canto superior direito */}
      <header className="lg:hidden sticky top-0 z-30 bg-ink-900/90 backdrop-blur border-b border-ink-800 pt-safe-top">
        <div className="flex items-center justify-between gap-3 px-4 h-14">
        <button onClick={() => nav('/')} className="flex items-center gap-2.5 min-w-0">
          <img src="/logo-320.webp" alt="" className="h-8 w-8 rounded-full" />
          <span className="font-display font-bold tracking-wide gold-text">MALAZARTE</span>
          {atual && atual.to !== '/' && <span className="text-sm text-ink-400 truncate">· {atual.label}</span>}
        </button>
        <button
          onClick={() => setAberto(true)}
          className="h-10 w-10 -mr-1 grid place-items-center rounded-xl text-neutral-100 hover:bg-ink-800 active:scale-95"
          aria-label="Abrir menu"
        >
          <Menu className="h-6 w-6" />
        </button>
        </div>
      </header>

      {/* Gaveta que abre pela esquerda */}
      <div className={cn('lg:hidden fixed inset-0 z-50', aberto ? 'pointer-events-auto' : 'pointer-events-none')}>
        <div
          className={cn('absolute inset-0 bg-black/70 backdrop-blur-sm transition-opacity duration-200', aberto ? 'opacity-100' : 'opacity-0')}
          onClick={() => setAberto(false)}
        />
        <aside
          className={cn(
            'absolute inset-y-0 left-0 w-[84%] max-w-xs bg-ink-900 border-r border-ink-700 shadow-2xl transition-transform duration-200 ease-out pt-safe-top',
            aberto ? 'translate-x-0' : '-translate-x-full',
          )}
          aria-hidden={!aberto}
        >
          <button onClick={() => setAberto(false)} className="absolute right-3 top-[calc(env(safe-area-inset-top)+1.5rem)] h-9 w-9 grid place-items-center rounded-lg text-ink-300 hover:bg-ink-800" aria-label="Fechar menu">
            <X className="h-5 w-5" />
          </button>
          <Navegacao onNavegar={() => setAberto(false)} />
        </aside>
      </div>

      <main className="mx-auto max-w-6xl px-4 sm:px-6 pt-5 pb-24 lg:pb-10">
        <Outlet key={profile?.id} />
      </main>
    </div>
  )
}
