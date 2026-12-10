import { useEffect, useState } from 'react'
import { Crown, Plus, Wallet } from 'lucide-react'
import { supabase, erroAmigavel } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { useData } from '../hooks/useData'
import { useAcoes } from './Acoes'
import type { Pacote } from '../lib/types'
import { brl, cn, FORMAS } from '../lib/utils'
import { Button, Pergunta, useToast } from './ui'

/** Clientes com combo: 4 bolinhas que ganham a coroa a cada corte confirmado */
export default function CombosAtivos() {
  const { profile } = useAuth()
  const { versao, atualizar } = useData()
  const acoes = useAcoes()
  const toast = useToast()
  const [lista, setLista] = useState<Pacote[]>([])
  const [usar, setUsar] = useState<Pacote | null>(null)
  const [pagar, setPagar] = useState<Pacote | null>(null)
  const [forma, setForma] = useState('Pix')
  const [renovar, setRenovar] = useState<Pacote | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [brilho, setBrilho] = useState<string | null>(null)

  useEffect(() => {
    if (!profile) return
    supabase.from('pacotes').select('*').eq('barbeiro_id', profile.id).in('status', ['ativo', 'completo'])
      .order('created_at').then(({ data }) => setLista((data || []) as Pacote[]))
  }, [profile, versao])

  // 1º "Confirmar corte?" → 2º "Efetuou o pagamento?"
  function confirmarCorte() {
    if (!usar) return
    setPagar(usar); setForma('Pix'); setUsar(null)
  }

  async function registrar(pago: boolean) {
    if (!pagar) return
    setOcupado(true)
    const { data, error } = await supabase.rpc('usar_combo', { p_pacote: pagar.id, p_pago: pago, p_forma: pago ? forma : null })
    setOcupado(false)
    if (error) { toast(erroAmigavel(error), 'erro'); setPagar(null); return }
    const pc = data as Pacote
    setPagar(null); setBrilho(pc.id); setTimeout(() => setBrilho(null), 1200)
    setLista((l) => l.map((x) => (x.id === pc.id ? pc : x)))
    toast(pago
      ? `Corte ${pc.usos.length}/${pc.total} confirmado · ${brl(Number(pc.valor) / pc.total)} no financeiro`
      : `Corte ${pc.usos.length}/${pc.total} do combo de ${pc.cliente_nome} confirmado`)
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
                    {completo ? 'Completo · toque para renovar' : `${usados} de ${pc.total} cortes · toque quando vier`}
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
      {/* Pagamento do corte */}
      {pagar && (
        <div className="fixed inset-0 z-[55] flex items-center justify-center p-6">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm animate-fade" onClick={() => !ocupado && setPagar(null)} />
          <div className="relative w-full max-w-sm rounded-3xl border border-gold-500/40 bg-ink-850 p-6 text-center shadow-gold animate-up">
            <Wallet className="mx-auto h-11 w-11 text-gold-400 mb-2" />
            <p className="font-display text-xl font-bold">O cliente efetuou o pagamento?</p>
            <p className="text-sm text-ink-300 mt-1.5">
              {pagar.cliente_nome} · corte {pagar.usos.length + 1} de {pagar.total}<br />
              <span className="text-gold-300 font-semibold text-base">{brl(Number(pagar.valor) / pagar.total)}</span>
              <span className="text-ink-400"> ({brl(pagar.valor)} ÷ {pagar.total})</span>
            </p>
            <div className="flex flex-wrap justify-center gap-2 mt-4">
              {FORMAS.map((f) => <button key={f} className={cn('chip !py-1 text-sm', forma === f && 'chip-on')} onClick={() => setForma(f)}>{f}</button>)}
            </div>
            <div className="grid grid-cols-2 gap-3 mt-5">
              <Button variant="soft" size="lg" onClick={() => registrar(false)} disabled={ocupado}>Não</Button>
              <Button size="lg" onClick={() => registrar(true)} loading={ocupado}>Sim</Button>
            </div>
            <p className="text-xs text-ink-400 mt-3">Não: só marca a coroa, sem somar no financeiro.</p>
          </div>
        </div>
      )}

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
