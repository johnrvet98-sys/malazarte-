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

  // carimbo PAGO: o combo é pago inteiro, de uma vez
  async function marcarPago(pago: boolean) {
    if (!pagar) return
    setOcupado(true)
    const { data, error } = await supabase.rpc('pagar_combo', { p_pacote: pagar.id, p_pago: pago, p_forma: pago ? forma : null })
    setOcupado(false)
    const alvo = pagar; setPagar(null)
    if (error) return toast(erroAmigavel(error), 'erro')
    const pc = data as Pacote
    setLista((l) => l.map((x) => (x.id === pc.id ? pc : x)))
    toast(pago ? `Combo de ${alvo.cliente_nome} pago · ${brl(alvo.valor)} no financeiro` : `Pagamento do combo de ${alvo.cliente_nome} desfeito`)
    atualizar()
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
                <div className="flex items-center gap-1 shrink-0">
                  <span
                    role="button" tabIndex={0} aria-label={pc.pago_em ? 'Combo pago' : 'Marcar combo como pago'}
                    onClick={(e) => { e.stopPropagation(); setForma(pc.pago_forma || 'Pix'); setPagar(pc) }}
                    className={cn('relative h-10 w-5 rounded-md mr-0.5 grid place-items-center overflow-hidden transition active:scale-95',
                      pc.pago_em ? 'bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,.45)] -rotate-3' : 'border-2 border-dashed border-ink-500')}
                  >
                    {pc.pago_em && (
                      <span className="text-[10px] font-black tracking-[.12em] text-white -rotate-90 whitespace-nowrap select-none">PAGO</span>
                    )}
                  </span>
                  {Array.from({ length: pc.total }, (_, i) => {
                    const cheia = i < usados
                    const nova = brilho === pc.id && i === usados - 1
                    return (
                      <span key={i} className={cn(
                        'h-8 w-8 rounded-full grid place-items-center border-2 transition-all duration-500',
                        cheia ? 'border-gold-500 bg-ink-950 shadow-[0_0_14px_rgba(212,175,55,.45)]' : 'border-ink-500 bg-transparent',
                        nova && 'scale-125',
                      )}>
                        {cheia && <img src="/logo-320.webp" alt="" className="h-6 w-6 rounded-full" />}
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
        icone={<img src="/logo-320.webp" alt="" className="h-16 w-16 rounded-full shadow-gold" />}
        titulo="Confirmar corte do combo?"
        texto={usar && <>{usar.cliente_nome} · corte {usar.usos.length + 1} de {usar.total}</>}
        onSim={confirmarCorte} onNao={() => setUsar(null)}
      />
      {/* Pagamento do combo (inteiro) */}
      {pagar && (
        <div className="fixed inset-0 z-[55] flex items-center justify-center p-6">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm animate-fade" onClick={() => !ocupado && setPagar(null)} />
          <div className="relative w-full max-w-sm rounded-3xl border border-gold-500/40 bg-ink-850 p-6 text-center shadow-gold animate-up">
            <Wallet className={cn('mx-auto h-11 w-11 mb-2', pagar.pago_em ? 'text-emerald-400' : 'text-gold-400')} />
            {pagar.pago_em ? (
              <>
                <p className="font-display text-xl font-bold">Combo já está pago</p>
                <p className="text-sm text-ink-300 mt-1.5">{pagar.cliente_nome} · {brl(pagar.valor)}{pagar.pago_forma ? ` no ${pagar.pago_forma}` : ''}</p>
                <p className="text-sm text-ink-300 mt-3">Desfazer o pagamento? O valor sai do financeiro.</p>
                <div className="grid grid-cols-2 gap-3 mt-5">
                  <Button variant="soft" size="lg" onClick={() => setPagar(null)} disabled={ocupado}>Não</Button>
                  <Button variant="danger" size="lg" onClick={() => marcarPago(false)} loading={ocupado}>Desfazer</Button>
                </div>
              </>
            ) : (
              <>
                <p className="font-display text-xl font-bold">O combo foi pago?</p>
                <p className="text-sm text-ink-300 mt-1.5">{pagar.cliente_nome} · {pagar.combo_nome}</p>
                <p className="font-display text-2xl font-bold gold-text mt-1">{brl(pagar.valor)}</p>
                <div className="flex flex-wrap justify-center gap-2 mt-4">
                  {FORMAS.map((f) => <button key={f} className={cn('chip !py-1 text-sm', forma === f && 'chip-on')} onClick={() => setForma(f)}>{f}</button>)}
                </div>
                <div className="grid grid-cols-2 gap-3 mt-5">
                  <Button variant="soft" size="lg" onClick={() => setPagar(null)} disabled={ocupado}>Não</Button>
                  <Button size="lg" onClick={() => marcarPago(true)} loading={ocupado}>Sim, pago</Button>
                </div>
              </>
            )}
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
