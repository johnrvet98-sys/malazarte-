import { useEffect, useMemo, useState } from 'react'
import {
  addMonths, addWeeks, subMonths, subWeeks, subDays, eachDayOfInterval, endOfMonth, endOfWeek, isSameDay, startOfMonth, startOfWeek,
} from 'date-fns'
import { ChevronLeft, ChevronRight, Download, TrendingUp, TrendingDown, Scissors, ShoppingBag, Users, Receipt, Lock, Crown } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { useData } from '../hooks/useData'
import type { Agendamento, Pacote, VendaProduto } from '../lib/types'
import { baixarCSV, brl, cn, fmt, totalAgendamento } from '../lib/utils'
import { Button, Carregando, Segmented } from '../components/ui'

type Periodo = 'semana' | 'mes'

interface Lanc { data: Date; cliente: string; descricao: string; tipo: 'Serviço' | 'Produto' | 'Combo'; forma: string; valor: number }

export default function Financeiro() {
  const { profile } = useAuth()
  const { versao } = useData()
  const [periodo, setPeriodo] = useState<Periodo>('semana')
  const [ref, setRef] = useState(new Date())
  const [ags, setAgs] = useState<Agendamento[] | null>(null)
  const [vendas, setVendas] = useState<VendaProduto[]>([])
  const [pacotes, setPacotes] = useState<Pacote[]>([])
  const [anterior, setAnterior] = useState<number | null>(null)

  const ini = periodo === 'semana' ? startOfWeek(ref, { weekStartsOn: 1 }) : startOfMonth(ref)
  const fim = periodo === 'semana' ? endOfWeek(ref, { weekStartsOn: 1 }) : endOfMonth(ref)

  useEffect(() => {
    if (!profile) return
    setAgs(null)
    Promise.all([
      supabase.from('agendamentos').select('*').eq('barbeiro_id', profile.id).eq('status', 'concluido')
        .gte('concluido_em', ini.toISOString()).lte('concluido_em', fim.toISOString()).order('concluido_em'),
      supabase.from('vendas_produtos').select('*').eq('barbeiro_id', profile.id)
        .gte('created_at', ini.toISOString()).lte('created_at', fim.toISOString()).order('created_at'),
      supabase.from('pacotes').select('*').eq('barbeiro_id', profile.id).gte('created_at', subDays(ini, 400).toISOString()),
    ]).then(([a, v, p]) => { setAgs((a.data || []) as Agendamento[]); setVendas((v.data || []) as VendaProduto[]); setPacotes((p.data || []) as Pacote[]) })
  }, [profile, versao, ini.getTime(), fim.getTime()]) // eslint-disable-line

  // comparação com o período anterior (até o mesmo ponto, se o período atual ainda está em andamento)
  const emAndamento = new Date() < fim
  useEffect(() => {
    if (!profile) return
    setAnterior(null)
    const volta = (d: Date) => (periodo === 'semana' ? subWeeks(d, 1) : subMonths(d, 1))
    const a = volta(ini).toISOString(), b = volta(emAndamento ? new Date() : fim).toISOString()
    Promise.all([
      supabase.from('agendamentos').select('valor_servico,desconto').eq('barbeiro_id', profile.id).eq('status', 'concluido').gte('concluido_em', a).lte('concluido_em', b),
      supabase.from('vendas_produtos').select('quantidade,preco_unit').eq('barbeiro_id', profile.id).gte('created_at', a).lte('created_at', b),
      supabase.from('pacotes').select('valor').eq('barbeiro_id', profile.id).gte('pago_em', a).lte('pago_em', b),
    ]).then(([x, y, z]) => {
      if (x.error || y.error || z.error) return
      setAnterior(
        (x.data || []).reduce((t, g) => t + totalAgendamento(g as { valor_servico: number; desconto: number }), 0)
        + (y.data || []).reduce((t, v) => t + v.quantidade * Number(v.preco_unit), 0)
        + (z.data || []).reduce((t, p) => t + Number(p.valor), 0))
    })
  }, [profile, versao, periodo, ini.getTime(), fim.getTime()]) // eslint-disable-line

  const r = useMemo(() => {
    const lista = ags || []
    const lanc: Lanc[] = [
      ...lista.map((a) => ({ data: new Date(a.concluido_em!), cliente: a.cliente_nome, descricao: a.servico_nome, tipo: 'Serviço' as const, forma: a.forma_pagamento || 'Não informado', valor: totalAgendamento(a) })),
      // combos pagos (valor inteiro, na data do pagamento)
      ...pacotes.filter((p) => p.pago_em && new Date(p.pago_em) >= ini && new Date(p.pago_em) <= fim)
        .map((p) => ({ data: new Date(p.pago_em!), cliente: p.cliente_nome, descricao: `Combo ${p.total} cortes: ${p.combo_nome}`, tipo: 'Combo' as const, forma: p.pago_forma || 'Não informado', valor: Number(p.valor) })),
      // (antigo) cortes de combo pagos um a um
      ...pacotes.flatMap((p) => p.usos.map((u, i) => ({ p, u, i })))
        .filter(({ u }) => u.pago && new Date(u.em) >= ini && new Date(u.em) <= fim)
        .map(({ p, u, i }) => ({ data: new Date(u.em), cliente: p.cliente_nome, descricao: `Combo ${p.combo_nome} · corte ${i + 1}/${p.total}`, tipo: 'Combo' as const, forma: u.forma || 'Não informado', valor: Number(u.valor || 0) })),
      ...vendas.map((v) => ({ data: new Date(v.created_at), cliente: v.cliente_nome || 'Balcão', descricao: `${v.quantidade}× ${v.produto_nome}`, tipo: 'Produto' as const, forma: v.forma_pagamento || 'Não informado', valor: v.quantidade * Number(v.preco_unit) })),
    ].sort((a, b) => b.data.getTime() - a.data.getTime())
    const servicos = lista.reduce((s, a) => s + totalAgendamento(a), 0)
    const produtos = vendas.reduce((s, v) => s + v.quantidade * Number(v.preco_unit), 0)
    const lancCombos = lanc.filter((l) => l.tipo === 'Combo')
    const combos = lancCombos.reduce((s, l) => s + l.valor, 0)
    const pagos = lista.filter((a) => !a.pacote_id).length
    const dias = eachDayOfInterval({ start: ini, end: fim }).map((d) => ({
      d,
      serv: lanc.filter((l) => l.tipo !== 'Produto' && isSameDay(l.data, d)).reduce((s, l) => s + l.valor, 0),
      prod: lanc.filter((l) => l.tipo === 'Produto' && isSameDay(l.data, d)).reduce((s, l) => s + l.valor, 0),
    }))
    const formas = new Map<string, number>()
    lanc.filter((l) => l.valor > 0).forEach((l) => formas.set(l.forma, (formas.get(l.forma) || 0) + l.valor))
    const servMap = new Map<string, { n: number; v: number }>()
    lista.forEach((a) => a.servicos.forEach((s) => {
      const x = servMap.get(s.nome) || { n: 0, v: 0 }; servMap.set(s.nome, { n: x.n + 1, v: x.v + Number(s.preco) })
    }))
    const prodMap = new Map<string, { n: number; v: number }>()
    vendas.forEach((v) => { const x = prodMap.get(v.produto_nome) || { n: 0, v: 0 }; prodMap.set(v.produto_nome, { n: x.n + v.quantidade, v: x.v + v.quantidade * Number(v.preco_unit) }) })
    const clientesUnicos = new Set(lista.map((a) => a.cliente_id || a.cliente_nome)).size
    return {
      lanc, servicos, produtos, combos, total: servicos + produtos + combos, atend: lista.length, clientesUnicos,
      ticket: pagos ? (servicos + produtos) / pagos : 0, nCombos: lancCombos.length,
      dias, formas: [...formas.entries()].sort((a, b) => b[1] - a[1]),
      topServ: [...servMap.entries()].sort((a, b) => b[1].v - a[1].v).slice(0, 5),
      topProd: [...prodMap.entries()].sort((a, b) => b[1].v - a[1].v).slice(0, 5),
    }
  }, [ags, vendas, pacotes]) // eslint-disable-line

  const max = Math.max(...r.dias.map((d) => d.serv + d.prod), 1)
  const titulo = periodo === 'semana'
    ? `${fmt(ini, 'dd/MM')} a ${fmt(fim, 'dd/MM/yyyy')}`
    : fmt(ini, "MMMM 'de' yyyy")
  const mover = (n: number) => setRef(periodo === 'semana' ? addWeeks(ref, n) : addMonths(ref, n))

  function exportar() {
    baixarCSV(`malazarte-${periodo}-${fmt(ini, 'yyyy-MM-dd')}.csv`, [
      ['Data', 'Cliente', 'Descrição', 'Tipo', 'Pagamento', 'Valor'],
      ...r.lanc.map((l) => [fmt(l.data, 'dd/MM/yyyy HH:mm'), l.cliente, l.descricao, l.tipo, l.forma, l.valor.toFixed(2).replace('.', ',')]),
      [], ['', '', '', '', 'TOTAL', r.total.toFixed(2).replace('.', ',')],
    ])
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">Meu financeiro</h1>
          <p className="text-sm text-ink-300 flex items-center gap-1.5"><Lock className="h-3.5 w-3.5" /> Só você vê estes valores</p>
        </div>
        <Segmented<Periodo> value={periodo} onChange={(p) => { setPeriodo(p); setRef(new Date()) }} options={[
          { value: 'semana', label: 'Semanal' }, { value: 'mes', label: 'Mensal' },
        ]} />
      </div>

      <div className="flex items-center justify-between card px-2 py-1.5">
        <button className="p-2 rounded-lg hover:bg-ink-700" onClick={() => mover(-1)} aria-label="Anterior"><ChevronLeft className="h-5 w-5" /></button>
        <p className="font-medium first-letter:uppercase">{titulo}</p>
        <button className="p-2 rounded-lg hover:bg-ink-700" onClick={() => mover(1)} aria-label="Próximo"><ChevronRight className="h-5 w-5" /></button>
      </div>

      {!ags ? <Carregando /> : (
        <>
          {/* Total */}
          <div className="relative overflow-hidden rounded-3xl border border-gold-500/30 bg-gradient-to-br from-ink-800 to-ink-950 p-5">
            <p className="text-xs uppercase tracking-[.2em] text-gold-400 font-semibold">Total {periodo === 'semana' ? 'da semana' : 'do mês'}</p>
            <p className="font-display text-4xl sm:text-5xl font-bold gold-text mt-1 tabular-nums">{brl(r.total)}</p>
            {anterior !== null && (anterior > 0 || r.total > 0) && (() => {
              const quem = periodo === 'semana' ? 'semana passada' : 'mês passado'
              const comp = emAndamento ? `o mesmo ponto da ${periodo === 'semana' ? 'semana passada' : 'do mês passado'}`.replace('da do', 'do') : quem
              if (anterior === 0) return <p className="text-xs text-ink-400 mt-1">Sem faturamento em {comp} para comparar</p>
              const pct = Math.round(((r.total - anterior) / anterior) * 100)
              const sobe = pct >= 0
              return (
                <p className={cn('text-sm mt-1 flex flex-wrap items-center gap-x-1.5', sobe ? 'text-emerald-300' : 'text-rose-300')}>
                  {sobe ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                  {sobe ? '+' : ''}{pct}% <span className="text-ink-400">vs {comp} ({brl(anterior)})</span>
                </p>
              )
            })()}
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              <Info icon={<Scissors />} label="Serviços" valor={brl(r.servicos)} />
              <Info icon={<ShoppingBag />} label="Produtos" valor={brl(r.produtos)} />
              <Info icon={<Crown />} label="Combos" valor={`${brl(r.combos)}${r.nCombos ? ` · ${r.nCombos}` : ''}`} />
              <Info icon={<Receipt />} label="Atendimentos" valor={`${r.atend} · ${brl(r.ticket)} médio`} />
              <Info icon={<Users />} label="Clientes" valor={String(r.clientesUnicos)} />
            </div>
          </div>

          {/* Gráfico por dia */}
          <div className="card p-4 sm:p-5">
            <div className="flex items-center justify-between mb-3">
              <p className="font-display font-semibold">Por dia</p>
              <div className="flex gap-3 text-xs text-ink-300">
                <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-gold-500" /> Serviços</span>
                <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-gold-200/60" /> Produtos</span>
              </div>
            </div>
            <div className="flex items-end gap-1 h-44">
              {r.dias.map(({ d, serv, prod }) => {
                const t = serv + prod
                return (
                  <div key={d.toISOString()} className="group flex-1 h-full flex flex-col justify-end items-center gap-1 min-w-0">
                    <span className="text-[10px] text-gold-300 opacity-0 group-hover:opacity-100 tabular-nums whitespace-nowrap">{t ? brl(t) : ''}</span>
                    <div className="w-full max-w-[38px] flex flex-col justify-end rounded-t-md overflow-hidden" style={{ height: `${(t / max) * 100}%`, minHeight: t ? 3 : 0 }}>
                      <div className="bg-gold-200/60" style={{ height: `${t ? (prod / t) * 100 : 0}%` }} />
                      <div className="bg-gold-500 flex-1" />
                    </div>
                    <span className={cn('text-[10px] text-ink-400', periodo === 'mes' && Number(fmt(d, 'd')) % 5 !== 1 && 'invisible sm:visible')}>
                      {periodo === 'semana' ? fmt(d, 'EEEEEE') : fmt(d, 'd')}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-3">
            <Ranking titulo="Formas de pagamento" itens={r.formas.map(([n, v]) => ({ nome: n, valor: v }))} total={r.total} />
            <Ranking titulo="Serviços que mais renderam" itens={r.topServ.map(([n, x]) => ({ nome: `${n} (${x.n})`, valor: x.v }))} total={r.servicos} />
            <Ranking titulo="Produtos vendidos" itens={r.topProd.map(([n, x]) => ({ nome: `${n} (${x.n})`, valor: x.v }))} total={r.produtos} />
          </div>

          {/* Extrato */}
          <div className="card">
            <div className="flex items-center justify-between px-4 py-3 border-b border-ink-700">
              <p className="font-display font-semibold">Extrato</p>
              <Button size="sm" variant="outline" onClick={exportar} disabled={!r.lanc.length}><Download className="h-4 w-4" /> Planilha</Button>
            </div>
            {r.lanc.length === 0 ? (
              <p className="text-sm text-ink-400 text-center py-8">Nenhum atendimento fechado neste período.</p>
            ) : (
              <ul className="divide-y divide-ink-700">
                {r.lanc.map((l, i) => (
                  <li key={i} className="flex items-center gap-3 px-4 py-2.5">
                    <div className={cn('h-8 w-8 rounded-lg grid place-items-center', l.tipo === 'Produto' ? 'bg-ink-700 text-gold-200' : 'bg-gold-500/15 text-gold-400')}>
                      {l.tipo === 'Serviço' ? <Scissors className="h-4 w-4" /> : l.tipo === 'Combo' ? <Crown className="h-4 w-4" /> : <ShoppingBag className="h-4 w-4" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{l.cliente} <span className="text-ink-400 font-normal">· {l.descricao}</span></p>
                      <p className="text-xs text-ink-400">{fmt(l.data, "dd/MM 'às' HH:mm")} · {l.forma}</p>
                    </div>
                    <p className="text-sm font-semibold tabular-nums">{brl(l.valor)}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  )
}

function Info({ icon, label, valor }: { icon: React.ReactNode; label: string; valor: string }) {
  return (
    <div className="rounded-xl bg-black/30 p-3">
      <p className="text-[11px] uppercase tracking-wider text-ink-400 flex items-center gap-1.5 [&>svg]:h-3.5 [&>svg]:w-3.5 [&>svg]:text-gold-400">{icon}{label}</p>
      <p className="font-semibold mt-0.5 tabular-nums text-sm sm:text-base">{valor}</p>
    </div>
  )
}

function Ranking({ titulo, itens, total }: { titulo: string; itens: { nome: string; valor: number }[]; total: number }) {
  return (
    <div className="card p-4">
      <p className="font-display font-semibold text-sm mb-3">{titulo}</p>
      {itens.length === 0 ? <p className="text-sm text-ink-400">—</p> : (
        <ul className="space-y-2.5">
          {itens.map((i) => (
            <li key={i.nome}>
              <div className="flex justify-between text-sm"><span className="truncate pr-2">{i.nome}</span><span className="tabular-nums text-ink-300">{brl(i.valor)}</span></div>
              <div className="h-1.5 rounded-full bg-ink-700 mt-1"><div className="h-full rounded-full gold-bg" style={{ width: `${total ? (i.valor / total) * 100 : 0}%` }} /></div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
