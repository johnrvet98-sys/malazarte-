import { useEffect, useState } from 'react'
import { differenceInCalendarDays, endOfMonth, startOfMonth } from 'date-fns'
import { Target, Pencil, Trophy } from 'lucide-react'
import { supabase, erroAmigavel } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { useData } from '../hooks/useData'
import { brl, cn, fmt, totalAgendamento } from '../lib/utils'
import { Button, useToast } from './ui'

/** Meta do mês do barbeiro logado: só ele vê (como o financeiro). */
export default function MetaDoMes() {
  const { profile } = useAuth()
  const { versao } = useData()
  const toast = useToast()
  const [meta, setMeta] = useState<number | null | undefined>(undefined)
  const [feito, setFeito] = useState(0)
  const [editando, setEditando] = useState(false)
  const [valor, setValor] = useState('')
  const [salvando, setSalvando] = useState(false)

  useEffect(() => {
    if (!profile) return
    const a = startOfMonth(new Date()).toISOString(), b = endOfMonth(new Date()).toISOString()
    Promise.all([
      supabase.from('metas').select('valor_mensal').eq('barbeiro_id', profile.id).maybeSingle(),
      supabase.from('agendamentos').select('valor_servico,desconto').eq('barbeiro_id', profile.id).eq('status', 'concluido').gte('concluido_em', a).lte('concluido_em', b),
      supabase.from('vendas_produtos').select('quantidade,preco_unit').eq('barbeiro_id', profile.id).gte('created_at', a).lte('created_at', b),
      supabase.from('pacotes').select('valor').eq('barbeiro_id', profile.id).gte('pago_em', a).lte('pago_em', b),
    ]).then(([m, x, y, z]) => {
      if (m.error) { setMeta(null); return }
      setMeta(m.data ? Number(m.data.valor_mensal) : null)
      setFeito(
        (x.data || []).reduce((t, g) => t + totalAgendamento(g as { valor_servico: number; desconto: number }), 0)
        + (y.data || []).reduce((t, v) => t + v.quantidade * Number(v.preco_unit), 0)
        + (z.data || []).reduce((t, p) => t + Number(p.valor), 0))
    })
  }, [profile, versao])

  async function salvar() {
    const v = Number(valor.replace(/\./g, '').replace(',', '.'))
    if (!v || v <= 0) return toast('Coloque o valor da meta', 'erro')
    setSalvando(true)
    const { error } = await supabase.from('metas').upsert({ barbeiro_id: profile!.id, valor_mensal: v, updated_at: new Date().toISOString() })
    setSalvando(false)
    if (error) return toast(erroAmigavel(error), 'erro')
    setMeta(v); setEditando(false); toast('Meta salva')
  }

  if (meta === undefined) return null
  const mes = fmt(new Date(), 'MMMM')

  if (editando || meta === null) {
    if (!editando) return (
      <button onClick={() => { setValor(''); setEditando(true) }} className="w-full flex items-center gap-3 rounded-2xl border border-dashed border-ink-600 px-4 py-3 text-left text-ink-300 hover:border-gold-500/60 hover:text-gold-300">
        <Target className="h-5 w-5" /> <span className="flex-1 text-sm">Defina sua meta de {mes} e acompanhe aqui</span>
      </button>
    )
    return (
      <div className="card p-4 space-y-3">
        <p className="text-sm font-semibold flex items-center gap-2"><Target className="h-4 w-4 text-gold-400" /> Sua meta de faturamento em {mes}</p>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400 text-sm">R$</span>
            <input autoFocus inputMode="decimal" className="input pl-10" placeholder="Ex.: 8.000" value={valor} onChange={(e) => setValor(e.target.value.replace(/[^\d.,]/g, ''))} onKeyDown={(e) => e.key === 'Enter' && salvar()} />
          </div>
          <Button onClick={salvar} loading={salvando}>Salvar</Button>
        </div>
        <div className="flex items-center justify-between">
          <p className="text-xs text-ink-400">Só você vê a sua meta.</p>
          {meta !== null && <button className="text-xs text-ink-300" onClick={() => setEditando(false)}>Cancelar</button>}
        </div>
      </div>
    )
  }

  const pct = Math.min(100, Math.round((feito / meta) * 100))
  const falta = Math.max(0, meta - feito)
  const diasRest = differenceInCalendarDays(endOfMonth(new Date()), new Date()) + 1
  const batida = feito >= meta
  return (
    <div className={cn('card p-4', batida && 'border-emerald-500/40')}>
      <div className="flex items-center gap-2">
        {batida ? <Trophy className="h-4 w-4 text-emerald-300" /> : <Target className="h-4 w-4 text-gold-400" />}
        <p className="text-sm font-semibold flex-1">Meta de {mes}</p>
        <button onClick={() => { setValor(String(meta).replace('.', ',')); setEditando(true) }} className="p-1.5 -m-1.5 text-ink-400 hover:text-neutral-100" aria-label="Mudar meta"><Pencil className="h-4 w-4" /></button>
      </div>
      <div className="flex items-baseline justify-between mt-2">
        <p className="font-display text-xl font-bold tabular-nums">{brl(feito)} <span className="text-sm font-normal text-ink-400">de {brl(meta)}</span></p>
        <p className={cn('font-semibold tabular-nums', batida ? 'text-emerald-300' : 'text-gold-300')}>{pct}%</p>
      </div>
      <div className="h-2.5 rounded-full bg-ink-800 mt-2 overflow-hidden">
        <div className={cn('h-full rounded-full transition-all', batida ? 'bg-emerald-400' : 'gold-bg')} style={{ width: `${Math.max(2, pct)}%` }} />
      </div>
      <p className="text-xs text-ink-400 mt-2">
        {batida ? 'Meta batida! Tudo que entrar agora é extra.' : `Faltam ${brl(falta)} · cerca de ${brl(falta / diasRest)} por dia nos ${diasRest} dias que restam`}
      </p>
    </div>
  )
}
