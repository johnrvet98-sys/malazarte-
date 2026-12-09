import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  Home, CalendarDays, Users, Wallet, Menu, Scissors, Package, ShieldCheck, UserCog, LogOut, MessageCircle,
} from 'lucide-react'
import { useWhatsApp } from '../hooks/useWhatsApp'
import { useAuth } from '../hooks/useAuth'
import { Avatar, Sheet } from './ui'
import { cn } from '../lib/utils'

const principais = [
  { to: '/', label: 'Início', icon: Home, end: true },
  { to: '/agenda', label: 'Agenda', icon: CalendarDays },
  { to: '/clientes', label: 'Clientes', icon: Users },
  { to: '/financeiro', label: 'Financeiro', icon: Wallet },
]
const extras = [
  { to: '/servicos', label: 'Serviços', icon: Scissors },
  { to: '/estoque', label: 'Estoque', icon: Package },
  { to: '/whatsapp', label: 'WhatsApp', icon: MessageCircle },
]

export default function Layout() {
  const { profile, isAdmin, sair } = useAuth()
  const [menu, setMenu] = useState(false)
  const nav = useNavigate()
  const wa = useWhatsApp()
  const ponto = (to: string) => to === '/whatsapp' && wa.configurado && (
    <span className={cn('ml-auto h-2 w-2 rounded-full', wa.status === 'conectado' ? 'bg-emerald-400' : 'bg-ink-500')} />
  )
  const todos = [
    ...principais, ...extras,
    ...(isAdmin ? [{ to: '/equipe', label: 'Equipe', icon: ShieldCheck }] : []),
  ]

  return (
    <div className="min-h-full lg:pl-64">
      {/* Sidebar PC */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-64 flex-col border-r border-ink-700 bg-ink-950/80 backdrop-blur">
        <div className="flex items-center gap-3 px-5 py-6">
          <img src="/logo.png" alt="Malazarte" className="h-12 w-12 rounded-full" />
          <div>
            <p className="font-display text-lg font-bold gold-text leading-tight">MALAZARTE</p>
            <p className="text-[11px] tracking-[.3em] text-ink-300">BARBEARIA</p>
          </div>
        </div>
        <nav className="flex-1 px-3 space-y-1">
          {todos.map((i) => (
            <NavLink
              key={i.to} to={i.to} end={i.to === '/'}
              className={({ isActive }) => cn(
                'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[15px] transition',
                isActive ? 'bg-gold-500/12 text-gold-300 shadow-[inset_2px_0_0_#D4AF37]' : 'text-ink-300 hover:bg-ink-800 hover:text-neutral-100',
              )}
            >
              <i.icon className="h-5 w-5" /> {i.label} {ponto(i.to)}
            </NavLink>
          ))}
        </nav>
        <div className="p-3 border-t border-ink-700">
          <button onClick={() => nav('/perfil')} className="w-full flex items-center gap-3 rounded-xl p-2.5 hover:bg-ink-800 text-left">
            <Avatar nome={profile?.nome || ''} cor={profile?.cor} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium truncate">{profile?.nome}</p>
              <p className="text-xs text-ink-400">{isAdmin ? 'Administrador' : 'Barbeiro'}</p>
            </div>
            <UserCog className="h-4 w-4 text-ink-400" />
          </button>
        </div>
      </aside>

      {/* Topo celular */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 h-14 bg-ink-900/85 backdrop-blur border-b border-ink-800">
        <div className="flex items-center gap-2.5">
          <img src="/logo.png" alt="" className="h-8 w-8 rounded-full" />
          <span className="font-display font-bold tracking-wide gold-text">MALAZARTE</span>
        </div>
        <button onClick={() => nav('/perfil')} aria-label="Meu perfil">
          <Avatar nome={profile?.nome || ''} cor={profile?.cor} size={32} />
        </button>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6 pt-5 pb-28 lg:pb-10">
        <Outlet />
      </main>

      {/* Barra inferior celular */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-ink-950/95 backdrop-blur border-t border-ink-800 pb-safe">
        <div className="grid grid-cols-5">
          {principais.map((i) => (
            <NavLink
              key={i.to} to={i.to} end={i.end}
              className={({ isActive }) => cn('flex flex-col items-center gap-1 py-2.5 text-[11px]', isActive ? 'text-gold-400' : 'text-ink-400')}
            >
              <i.icon className="h-[22px] w-[22px]" /> {i.label}
            </NavLink>
          ))}
          <button onClick={() => setMenu(true)} className="flex flex-col items-center gap-1 py-2.5 text-[11px] text-ink-400">
            <Menu className="h-[22px] w-[22px]" /> Mais
          </button>
        </div>
      </nav>

      <Sheet open={menu} onClose={() => setMenu(false)} title="Mais opções">
        <div className="grid grid-cols-2 gap-3">
          {[...extras, ...(isAdmin ? [{ to: '/equipe', label: 'Equipe', icon: ShieldCheck }] : []), { to: '/perfil', label: 'Meu perfil', icon: UserCog }].map((i) => (
            <button
              key={i.to}
              onClick={() => { setMenu(false); nav(i.to) }}
              className="card p-4 flex flex-col items-start gap-3 hover:border-gold-500/50 text-left"
            >
              <i.icon className="h-6 w-6 text-gold-400" />
              <span className="font-medium">{i.label}</span>
            </button>
          ))}
          <button onClick={sair} className="card p-4 flex flex-col items-start gap-3 text-rose-300 text-left">
            <LogOut className="h-6 w-6" />
            <span className="font-medium">Sair</span>
          </button>
        </div>
      </Sheet>
    </div>
  )
}
