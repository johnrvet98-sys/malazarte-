import { useEffect, useState } from 'react'
import { Crown, Plus } from 'lucide-react'
import { supabase, erroAmigavel } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { useData } from '../hooks/useData'
import { useAcoes } from './Acoes'
import type { Pacote } from '../lib/types'
import { cn, fmt } from '../lib/utils'
import { Pergunta, useToast } from './ui'

/** Clientes com combo: 4 bolinhas que ganham a coroa a cada corte confirmado */
export default function CombosAtivos() {
  const { profile } = useAuth()
  const { versao, atualizar } = useData()
  const acoes = useAcoes()
  const toast = useToast()
  const [lista, setLista] = useState<Pacote[]>([])
  const [usar, setUsar] = useState<Pacote | null>(null)
  const [renovar, setRenovar] = useState<Pacote | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [brilho, setBrilho] = useState<string | null>(null)

  useEffect(() => {
    if (!profile) return
    supabase.from('pacotes').select('*').eq('barbeiro_id', profile.id).in('status', ['ativo', 'completo'])
      .order('created_at').then(({ data }) => setLista((data || []) as Pacote[]))
  }, [profile, versao])

  async function confirmarCorte() {
    if (!usar) return
    setOcupado(true)
    const { data, error } = await supabase.rpc('usar_combo', { p_pacote: usar.id })
    setOcupado(false)
    if (error) { toast(erroAmigavel(error), 'erro'); setUsar(null); return }
    const pc = data as Pacote
    setUsar(null); setBrilho(pc.id); setTimeout(() => setBrilho(null), 1200)
    setLista((l) => l.map((x) => (x.id === pc.id ? pc : x)))
    toast(`Corte ${pc.usos.length}/${pc.total} do combo de ${pc.cliente_nome} confirmado`)
    atualizar()
    if (pc.status === 'completo') setTimeout(() => setRenovar(pc), 700)
  }

  async function encerrar(pc: Pacote) {
    setOcupado(true)
    const { error } = await supabase.from('pacotes').update({ status: 'encerrado' }).eq('id', pc.id)
    setOcupado(false); setRenovar(null)
    if (error) return toast(erroAmigavel(error), 'erro')
    setLista((l) => l.filter((x) => x.id !== pc.id))
    toast(`Combo de ${pc.cliente_nome} encerrado`)
  }

  if (!lista.length) return null

  const proximaData = (pc: Pacote) => {
    const c = pc.cortes[pc.usos.length]
    return c?.data ? fmt(c.data + 'T12:00:00', 'EEE dd/MM') + (c.hora ? ` às ${c.hora.slice(0, 5)}` : '') : null
  }

  return (
    <section className="card p-4 sm:p-5">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-display text-lg font-semibold flex items-center gap-2"><Crown className="h-5 w-5 text-gold-400" /> Combos</h2>
        <button className="text-sm text-gold-400 flex items-center gap-1" onClick={() => acoes.combo()}><Plus className="h-4 w-4" /> Novo combo</button>
      </div>
      <ul className="space-y-2">
        {lista.map((pc) => {
          const usados = pc.usos.length
          const completo = pc.status === 'completo'
          const prox = proximaData(pc)
          return (
            <li key={pc.id}>
              <button
                onClick={() => (completo ? setRenovar(pc) : setUsar(pc))}
                className={cn('w-full flex items-center gap-3 rounded-2xl border p-3 text-left transition active:scale-[.99]',
                  completo ? 'border-gold-500/60 bg-gold-500/10' : 'border-ink-700 bg-ink-800/60 hover:border-gold-500/40')}
              >
                <div className="flex-1 min-w-0">
                  <p className="font-semibold truncate">{pc.cliente_nome}</p>
                  <p className="text-xs text-ink-400 truncate">{pc.combo_nome}</p>
                  <p className={cn('text-xs truncate', completo ? 'text-gold-300 font-semibold' : 'text-ink-300')}>
                    {completo ? 'Completo · toque para renovar' : prox ? `Próximo: ${prox}` : `${usados}/${pc.total} cortes`}
                  </p>
                </div>
                <div className="flex gap-1.5 shrink-0">
                  {Array.from({ length: pc.total }, (_, i) => {
                    const cheia = i < usados
                    const nova = brilho === pc.id && i === usados - 1
                    return (
                      <span key={i} className={cn(
                        'h-9 w-9 rounded-full grid place-items-center border-2 transition-all duration-500',
                        cheia ? 'border-gold-500 bg-ink-950 shadow-[0_0_14px_rgba(212,175,55,.45)]' : 'border-ink-500 bg-transparent',
                        nova && 'scale-125',
                      )}>
                        {cheia && <img src="/logo.png" alt="" className="h-7 w-7 rounded-full" />}
                      </span>
                    )
                  })}
                </div>
              </button>
            </li>
          )
        })}
      </ul>

      <Pergunta
        open={!!usar} carregando={ocupado}
        icone={<img src="/logo.png" alt="" className="h-16 w-16 rounded-full shadow-gold" />}
        titulo="Confirmar corte do combo?"
        texto={usar && <>{usar.cliente_nome} · corte {usar.usos.length + 1} de {usar.total}</>}
        onSim={confirmarCorte} onNao={() => setUsar(null)}
      />
      <Pergunta
        open={!!renovar} carregando={ocupado}
        icone={<Crown className="h-12 w-12 text-gold-400" />}
        titulo="Renovar combo?"
        texto={renovar && <>{renovar.cliente_nome} usou os {renovar.total} cortes do {renovar.combo_nome}.</>}
        onSim={() => { const pc = renovar!; setRenovar(null); acoes.combo({ renova: pc }) }}
        onNao={() => renovar && encerrar(renovar)}
        onFechar={() => setRenovar(null)}
      />
    </section>
  )
}
