import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { differenceInDays, differenceInMinutes, endOfDay, startOfDay, startOfWeek, subDays } from 'date-fns'
import {
  Plus, CalendarClock, Wallet, TrendingUp, Scissors, AlertTriangle, Cake, MessageCircle, ShieldCheck,
  ChevronRight, Receipt, Coffee, UserRoundX, UserPlus2, CalendarPlus, Users, Timer, Play, Check, Crown,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { useData } from '../hooks/useData'
import { useAcoes } from '../components/Acoes'
import { useWhatsApp } from '../hooks/useWhatsApp'
import CombosAtivos from '../components/CombosAtivos'
import MetaDoMes from '../components/MetaDoMes'
import type { Agendamento, Pacote, VendaProduto } from '../lib/types'
import { ABERTOS, waLink, brl, cn, ehFolga, duracaoTexto, emAberto, fmt, hora, minutosEntre, saudacao, STATUS, totalAgendamento } from '../lib/utils'
import { Button, Carregando, Sheet } from '../components/ui'

export default function Inicio() {
  const { profile, isAdmin } = useAuth()
  const { versao, produtos, clientes } = useData()
  const acoes = useAcoes()
  const wa = useWhatsApp()
  const [hoje, setHoje] = useState<Agendamento[] | null>(null)
  const [vendasHoje, setVendasHoje] = useState<VendaProduto[]>([])
  const [semana, setSemana] = useState({ servicos: 0, produtos: 0, combos: 0, atend: 0 })
  const [combosPagos, setCombosPagos] = useState<Pacote[]>([])
  const [verCaixa, setVerCaixa] = useState(false)
  const [historico, setHistorico] = useState<Agendamento[]>([])
  const [pendentes, setPendentes] = useState(0)
  const [esquecidos, setEsquecidos] = useState<Agendamento[]>([])
  const [bloqHoje, setBloqHoje] = useState<{ inicio: string; fim: string }[]>([])
  const [verEsq, setVerEsq] = useState(false)
  const [agora, setAgora] = useState(new Date())

  useEffect(() => { const t = setInterval(() => setAgora(new Date()), 30000); return () => clearInterval(t) }, [])

  useEffect(() => {
    if (!profile) return
    const d0 = startOfDay(new Date()), d1 = endOfDay(new Date())
    const w0 = startOfWeek(new Date(), { weekStartsOn: 1 })
    Promise.all([
      supabase.from('agendamentos').select('*').eq('barbeiro_id', profile.id)
        .gte('inicio', d0.toISOString()).lte('inicio', d1.toISOString()).order('inicio'),
      supabase.from('vendas_produtos').select('*').eq('barbeiro_id', profile.id).gte('created_at', w0.toISOString()),
      supabase.from('agendamentos').select('*').eq('barbeiro_id', profile.id).eq('status', 'concluido')
        .gte('concluido_em', subDays(new Date(), 150).toISOString()).order('concluido_em', { ascending: false }),
      supabase.from('agendamentos').select('*').eq('barbeiro_id', profile.id).in('status', ABERTOS)
        .lt('inicio', d0.toISOString()).gte('inicio', subDays(d0, 60).toISOString()).order('inicio', { ascending: false }),
      supabase.from('pacotes').select('*').eq('barbeiro_id', profile.id).gte('pago_em', w0.toISOString()),
      supabase.from('bloqueios').select('inicio,fim').eq('barbeiro_id', profile.id).lt('inicio', d1.toISOString()).gt('fim', d0.toISOString()),
      isAdmin ? supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('status', 'pendente') : Promise.resolve({ count: 0 }),
    ]).then(([a, v, h, e, pc, bq, p]) => {
      const pacs = (pc.data || []) as Pacote[]
      setCombosPagos(pacs)
      setBloqHoje((bq.data || []) as { inicio: string; fim: string }[])
      setEsquecidos((e.data || []) as Agendamento[])
      setHoje((a.data || []) as Agendamento[])
      const vendas = (v.data || []) as VendaProduto[]
      setVendasHoje(vendas.filter((x) => new Date(x.created_at) >= d0))
      const hist = (h.data || []) as Agendamento[]
      setHistorico(hist)
      const daSemana = hist.filter((x) => x.concluido_em && new Date(x.concluido_em) >= w0)
      setSemana({
        servicos: daSemana.reduce((s, x) => s + totalAgendamento(x), 0),
        produtos: vendas.reduce((s, x) => s + x.quantidade * Number(x.preco_unit), 0),
        combos: pacs.reduce((s, x) => s + Number(x.valor), 0),
        atend: daSemana.filter((x) => !x.pacote_id).length,
      })
      setPendentes((p as { count: number | null }).count || 0)
    })
  }, [profile, isAdmin, versao])

  const ativos = (hoje || []).filter((a) => a.status !== 'cancelado')
  const naCadeira = ativos.find((a) => a.status === 'atendendo')
  const fila = ativos.filter((a) => a.ordem_chegada && (a.status === 'aguardando' || a.status === 'atendendo'))
    .sort((a, b) => (a.numero_chegada || 0) - (b.numero_chegada || 0))
  const proximo = naCadeira || ativos.find((a) => (a.status === 'agendado' || a.status === 'confirmado') && new Date(a.fim) > agora)
  const emAndamento = proximo && (proximo.status === 'atendendo' || new Date(proximo.inicio) <= agora)
  const d0 = startOfDay(agora)
  const combosHoje = combosPagos.filter((p) => p.pago_em && new Date(p.pago_em) >= d0)
  // caixa de hoje por forma de pagamento (atendimentos, produtos e combos recebidos hoje)
  const caixa = useMemo(() => {
    const m = new Map<string, { valor: number; n: number }>()
    const add = (f: string | null | undefined, v: number) => { if (v <= 0) return; const k = f || 'Não informado'; const x = m.get(k) || { valor: 0, n: 0 }; m.set(k, { valor: x.valor + v, n: x.n + 1 }) }
    ;(hoje || []).filter((a) => a.status === 'concluido').forEach((a) => add(a.forma_pagamento, totalAgendamento(a)))
    vendasHoje.forEach((v) => add(v.forma_pagamento, v.quantidade * Number(v.preco_unit)))
    combosHoje.forEach((p) => add(p.pago_forma, Number(p.valor)))
    return [...m.entries()].sort((a, b) => b[1].valor - a[1].valor)
  }, [hoje, vendasHoje, combosHoje])
  const faturadoHoje = ativos.filter((a) => a.status === 'concluido').reduce((s, a) => s + totalAgendamento(a), 0)
    + vendasHoje.reduce((s, v) => s + v.quantidade * Number(v.preco_unit), 0)
    + combosHoje.reduce((s, p) => s + Number(p.valor), 0)
  const previstoHoje = ativos.filter((a) => emAberto(a.status)).reduce((s, a) => s + totalAgendamento(a), 0)

  // janelas livres hoje (>= 30 min) — oportunidade de encaixe
  const janelas = useMemo(() => {
    if (!profile || !hoje || ehFolga(profile, new Date())) return []
    const [hf, mf] = profile.hora_fim.split(':').map(Number)
    const fimDia = new Date(); fimDia.setHours(hf, mf, 0, 0)
    let cursor = new Date(Math.max(agora.getTime(), (() => { const d = new Date(); const [h, m] = profile.hora_inicio.split(':').map(Number); d.setHours(h, m, 0, 0); return d.getTime() })()))
    const out: { de: Date; ate: Date }[] = []
    const ocup = [...ativos.filter((x) => x.status !== 'faltou'), ...bloqHoje].sort((x, y) => x.inicio.localeCompare(y.inicio))
    for (const a of ocup) {
      const i = new Date(a.inicio), f = new Date(a.fim)
      if (f <= cursor) continue
      if (differenceInMinutes(i, cursor) >= 30) out.push({ de: cursor, ate: i })
      if (f > cursor) cursor = f
    }
    if (differenceInMinutes(fimDia, cursor) >= 30) out.push({ de: cursor, ate: fimDia })
    return out.slice(0, 3)
  }, [hoje, bloqHoje, profile, agora]) // eslint-disable-line

  // clientes sumidos: última visita entre 30 e 150 dias
  const sumidos = useMemo(() => {
    const ultima = new Map<string, Date>()
    for (const a of historico) if (a.cliente_id && !ultima.has(a.cliente_id)) ultima.set(a.cliente_id, new Date(a.concluido_em!))
    return clientes
      .map((c) => ({ c, d: ultima.get(c.id) }))
      .filter((x) => x.d && differenceInDays(agora, x.d) >= 30)
      .sort((a, b) => a.d!.getTime() - b.d!.getTime())
      .slice(0, 4)
  }, [historico, clientes]) // eslint-disable-line

  const aniversariantes = clientes.filter((c) => {
    if (!c.aniversario) return false
    const [, m, d] = c.aniversario.split('-').map(Number)
    const a = new Date(agora.getFullYear(), m - 1, d)
    const diff = differenceInDays(a, startOfDay(agora))
    return diff >= 0 && diff <= 7
  })
  const baixos = produtos.filter((p) => p.ativo && p.quantidade <= p.estoque_minimo)

  if (!hoje) return <Carregando />

  return (
    <div className="space-y-5">
      {/* Saudação */}
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-sm text-ink-300 first-letter:uppercase">{fmt(agora, "EEEE, dd 'de' MMMM")}</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">{saudacao()}, <span className="gold-text">{profile?.nome.split(' ')[0]}</span></h1>
        </div>
      </div>

      {/* Ações rápidas */}
      <div className="grid grid-cols-2 gap-3">
        <button onClick={() => acoes.chegada()} className="gold-bg text-ink-950 shadow-gold rounded-2xl p-4 text-left active:scale-[.98] transition">
          <UserPlus2 className="h-6 w-6" />
          <p className="font-display text-lg font-bold mt-2 leading-tight">Ordem de chegada</p>
          <p className="text-xs text-ink-950/70">Cliente chegou sem hora marcada</p>
        </button>
        <button onClick={() => acoes.novo()} className="card rounded-2xl p-4 text-left hover:border-gold-500/50 active:scale-[.98] transition">
          <CalendarPlus className="h-6 w-6 text-gold-400" />
          <p className="font-display text-lg font-bold mt-2 leading-tight">Agendar horário</p>
          <p className="text-xs text-ink-400">Marcar para outro momento</p>
        </button>
        <button onClick={() => acoes.combo()} className="col-span-2 card rounded-2xl px-4 py-3.5 flex items-center gap-3 text-left border-gold-500/30 hover:border-gold-500/60 active:scale-[.99] transition">
          <span className="h-11 w-11 shrink-0 rounded-xl bg-gold-500/15 grid place-items-center"><Crown className="h-6 w-6 text-gold-400" /></span>
          <span className="flex-1">
            <span className="block font-display text-lg font-bold leading-tight">Combo</span>
            <span className="block text-xs text-ink-400">Pacote de 4 cortes pago na hora</span>
          </span>
          <ChevronRight className="h-5 w-5 text-gold-400" />
        </button>
      </div>

      {wa.configurado && wa.status !== 'conectado' && (
        <Link to="/whatsapp" className="flex items-center gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 px-4 py-3">
          <MessageCircle className="h-5 w-5 text-emerald-300" />
          <span className="flex-1 text-sm">Conecte seu WhatsApp para os lembretes saírem sozinhos</span>
          <ChevronRight className="h-4 w-4 text-emerald-300" />
        </Link>
      )}

      {isAdmin && pendentes > 0 && (
        <Link to="/equipe" className="flex items-center gap-3 rounded-2xl border border-gold-500/40 bg-gold-500/10 px-4 py-3">
          <ShieldCheck className="h-5 w-5 text-gold-400" />
          <span className="flex-1 text-sm"><b>{pendentes}</b> barbeiro{pendentes > 1 ? 's' : ''} aguardando sua aprovação</span>
          <ChevronRight className="h-4 w-4 text-gold-400" />
        </Link>
      )}

      {esquecidos.length > 0 && (
        <div className="rounded-2xl border border-amber-500/40 bg-amber-500/5">
          <button onClick={() => setVerEsq((v) => !v)} className="w-full flex items-center gap-3 px-4 py-3 text-left">
            <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0" />
            <span className="flex-1 text-sm"><b>{esquecidos.length}</b> atendimento{esquecidos.length > 1 ? 's' : ''} de dias anteriores {esquecidos.length > 1 ? 'ficaram' : 'ficou'} em aberto. Feche ou marque o que aconteceu para o financeiro ficar certo.</span>
            <ChevronRight className={cn('h-4 w-4 text-amber-400 transition', verEsq && 'rotate-90')} />
          </button>
          {verEsq && (
            <div className="border-t border-amber-500/20 divide-y divide-ink-700">
              {esquecidos.map((a) => (
                <button key={a.id} onClick={() => acoes.abrir(a)} className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-ink-800/60">
                  <span className="text-xs text-ink-400 w-20 shrink-0">{fmt(a.inicio, 'dd/MM HH:mm')}</span>
                  <span className="flex-1 min-w-0 truncate text-sm">{a.cliente_nome}<span className="text-ink-400"> · {a.servico_nome}</span></span>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-ink-800 text-ink-300 shrink-0">{STATUS[a.status]?.label || a.status}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Próximo cliente */}
      <div className="relative overflow-hidden rounded-3xl border border-gold-500/30 bg-gradient-to-br from-ink-800 via-ink-850 to-ink-950 p-5 sm:p-6">
        <img src="/logo-320.webp" alt="" className="pointer-events-none absolute -right-10 -bottom-10 h-52 w-52 opacity-[.07]" />
        {proximo ? (
          <div className="relative">
            <p className="text-xs uppercase tracking-[.2em] text-gold-400 font-semibold">
              {proximo.status === 'atendendo' && proximo.iniciado_em
                ? `Na cadeira · há ${duracaoTexto(minutosEntre(proximo.iniciado_em, agora))}`
                : emAndamento ? 'Na cadeira agora' : `Próximo · em ${tempoAte(agora, new Date(proximo.inicio))}`}
            </p>
            <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-display text-3xl font-bold">{proximo.cliente_nome}</p>
                <p className="text-ink-300 mt-0.5">{proximo.servico_nome} · {proximo.ordem_chegada ? `chegou às ${hora(proximo.inicio)}` : `${hora(proximo.inicio)}–${hora(proximo.fim)}`}</p>
              </div>
              <p className="font-display text-2xl font-bold gold-text">{brl(totalAgendamento(proximo))}</p>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button onClick={() => acoes.fechar(proximo)}><Receipt className="h-4 w-4" /> {proximo.ordem_chegada ? 'Finalizar e receber' : 'Fechar atendimento'}</Button>
              <Button variant="outline" onClick={() => acoes.abrir(proximo)}>Detalhes</Button>
              {(() => {
                const tel = clientes.find((c) => c.id === proximo.cliente_id)?.telefone
                return tel && <button onClick={() => wa.mandar(tel, `Olá ${proximo.cliente_nome.split(' ')[0]}! Seu horário na Malazarte é hoje às ${hora(proximo.inicio)}. Te esperamos! 💈`)} className="inline-flex h-11 items-center gap-2 rounded-xl px-4 text-emerald-300 border border-emerald-500/30 bg-emerald-500/10"><MessageCircle className="h-4 w-4" /> Lembrar</button>
              })()}
            </div>
          </div>
        ) : (
          <div className="relative flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[.2em] text-gold-400 font-semibold">Agenda de hoje</p>
              <p className="font-display text-2xl font-bold mt-1">{ativos.length ? 'Tudo atendido por hoje 👊' : 'Nenhum horário marcado'}</p>
            </div>
            <Button onClick={() => acoes.novo()}><Plus className="h-5 w-5" /> Novo agendamento</Button>
          </div>
        )}
      </div>

      {/* Fila da ordem de chegada */}
      {fila.length > 0 && (
        <section className="card p-4 sm:p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-lg font-semibold flex items-center gap-2"><Users className="h-5 w-5 text-gold-400" /> Fila de chegada</h2>
            <button className="text-sm text-gold-400 flex items-center gap-1" onClick={() => acoes.chegada()}><Plus className="h-4 w-4" /> Chegou mais um</button>
          </div>
          <ul className="space-y-2">
            {fila.map((a) => {
              const cadeira = a.status === 'atendendo'
              const desde = cadeira ? a.iniciado_em || a.inicio : a.inicio
              return (
                <li key={a.id} className={cn('flex items-center gap-3 rounded-2xl border p-3', cadeira ? 'border-orange-500/40 bg-orange-500/5' : 'border-ink-700 bg-ink-800/60')}>
                  <div className={cn('h-11 w-11 shrink-0 rounded-xl grid place-items-center font-display text-lg font-bold', cadeira ? 'bg-orange-500/20 text-orange-300' : 'bg-violet-500/15 text-violet-300')}>
                    {a.numero_chegada}
                  </div>
                  <button className="flex-1 min-w-0 text-left" onClick={() => acoes.abrir(a)}>
                    <p className="font-semibold truncate">{a.cliente_nome} <span className="font-normal text-ink-400">· {a.servico_nome}</span></p>
                    <p className={cn('text-xs flex items-center gap-1', cadeira ? 'text-orange-300' : 'text-ink-400')}>
                      <Timer className="h-3.5 w-3.5" />
                      {cadeira ? `Na cadeira há ${duracaoTexto(minutosEntre(desde, agora))}` : `Chegou ${hora(a.inicio)} · esperando ${duracaoTexto(minutosEntre(desde, agora))}`}
                    </p>
                  </button>
                  {cadeira ? (
                    <Button size="sm" onClick={() => acoes.fechar(a)}><Check className="h-4 w-4" /> Finalizar</Button>
                  ) : (
                    <Button size="sm" variant="outline" onClick={() => acoes.comecar(a)}><Play className="h-4 w-4" /> Começar</Button>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      )}

      <CombosAtivos />

      {/* Números */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Kpi icon={<CalendarClock />} label="Hoje" valor={`${ativos.filter((a) => a.status !== 'faltou').length}`} sub={`${ativos.filter((a) => a.status === 'concluido').length} concluídos`} />
        <button onClick={() => setVerCaixa(true)} className="text-left"><Kpi icon={<Wallet />} label="Faturado hoje" valor={brl(faturadoHoje)} sub={`+ ${brl(previstoHoje)} previsto · ver caixa`} destaque /></button>
        <Kpi icon={<TrendingUp />} label="Semana" valor={brl(semana.servicos + semana.produtos + semana.combos)} sub={`${semana.atend} atendimentos`} />
        <Kpi icon={<Scissors />} label="Ticket médio" valor={brl(semana.atend ? (semana.servicos + semana.produtos) / semana.atend : 0)} sub="nesta semana" />
      </div>

      <MetaDoMes />

      <Sheet open={verCaixa} onClose={() => setVerCaixa(false)} title="Caixa de hoje">
        <div className="space-y-4">
          <div className="rounded-2xl border border-gold-500/40 bg-gold-500/5 p-4">
            <p className="text-xs uppercase tracking-wider text-ink-300">Recebido hoje</p>
            <p className="font-display text-3xl font-bold gold-text tabular-nums">{brl(faturadoHoje)}</p>
            {previstoHoje > 0 && <p className="text-xs text-ink-400 mt-1">Ainda falta receber {brl(previstoHoje)} dos horários em aberto</p>}
          </div>
          {caixa.length === 0 ? (
            <p className="text-sm text-ink-400 text-center py-6">Nada recebido ainda hoje.</p>
          ) : (
            <div className="card divide-y divide-ink-700">
              {caixa.map(([forma, x]) => (
                <div key={forma} className="flex items-center gap-3 px-4 py-3">
                  <div className="flex-1">
                    <p className="font-medium">{forma}</p>
                    <p className="text-xs text-ink-400">{x.n} {x.n === 1 ? 'pagamento' : 'pagamentos'}</p>
                  </div>
                  <p className="font-semibold tabular-nums">{brl(x.valor)}</p>
                </div>
              ))}
            </div>
          )}
          <p className="text-xs text-ink-400">Use para conferir o dinheiro da gaveta e o Pix no fim do dia. Só você vê estes valores.</p>
        </div>
      </Sheet>

      <div className="grid lg:grid-cols-[1fr_340px] gap-5">
        {/* Linha do tempo de hoje */}
        <section className="card p-4 sm:p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-lg font-semibold">Agendamentos de hoje</h2>
            <Link to="/agenda" className="text-sm text-gold-400 flex items-center">Ver agenda <ChevronRight className="h-4 w-4" /></Link>
          </div>
          {hoje.length === 0 ? (
            <p className="text-sm text-ink-400 py-6 text-center">Sua agenda de hoje está livre.</p>
          ) : (
            <ol className="relative space-y-2 before:absolute before:left-[51px] before:top-2 before:bottom-2 before:w-px before:bg-ink-700">
              {hoje.map((a) => {
                const passou = new Date(a.fim) < agora
                return (
                  <li key={a.id}>
                    <button onClick={() => acoes.abrir(a)} className={cn('w-full flex items-center gap-3 rounded-xl p-2 text-left hover:bg-ink-800 transition', (a.status === 'cancelado' || a.status === 'faltou') && 'opacity-50')}>
                      <span className={cn('w-10 text-right text-sm tabular-nums font-semibold', passou ? 'text-ink-400' : 'text-neutral-100')}>{hora(a.inicio)}</span>
                      <span className={cn('relative z-10 h-3 w-3 rounded-full ring-4 ring-ink-850', STATUS[a.status].dot)} />
                      <span className="flex-1 min-w-0">
                        <span className="block font-medium truncate">{a.cliente_nome}</span>
                        <span className="block text-xs text-ink-400 truncate">{a.servico_nome}</span>
                      </span>
                      <span className="text-sm tabular-nums text-ink-300">{brl(totalAgendamento(a))}</span>
                    </button>
                  </li>
                )
              })}
            </ol>
          )}
        </section>

        {/* Lateral inteligente */}
        <aside className="space-y-3">
          {janelas.length > 0 && (
            <div className="card p-4">
              <p className="text-sm font-semibold flex items-center gap-2 mb-2"><Coffee className="h-4 w-4 text-gold-400" /> Horários vagos hoje</p>
              <div className="flex flex-wrap gap-2">
                {janelas.map((j) => (
                  <button key={j.de.toISOString()} className="chip" onClick={() => acoes.novo({ inicio: arred(j.de) })}>
                    {hora(arred(j.de))}–{hora(j.ate)}
                  </button>
                ))}
              </div>
              <p className="text-xs text-ink-400 mt-2">Toque para encaixar um cliente.</p>
            </div>
          )}
          {sumidos.length > 0 && (
            <div className="card p-4">
              <p className="text-sm font-semibold flex items-center gap-2 mb-2"><UserRoundX className="h-4 w-4 text-gold-400" /> Clientes sumidos</p>
              <ul className="space-y-1.5">
                {sumidos.map(({ c, d }) => {
                  return (
                    <li key={c.id} className="flex items-center justify-between text-sm">
                      <span className="truncate">{c.nome} <span className="text-ink-400">· {differenceInDays(agora, d!)} dias</span></span>
                      {c.telefone && <button aria-label="Chamar no WhatsApp" onClick={() => wa.mandar(c.telefone, `Fala ${c.nome.split(' ')[0]}! Tá na hora de dar aquele trato no visual 💈 Bora marcar na Malazarte?`)} className="text-emerald-300"><MessageCircle className="h-4 w-4" /></button>}
                    </li>
                  )
                })}
              </ul>
            </div>
          )}
          {aniversariantes.length > 0 && (
            <div className="card p-4">
              <p className="text-sm font-semibold flex items-center gap-2 mb-2"><Cake className="h-4 w-4 text-gold-400" /> Aniversários da semana</p>
              <div className="space-y-1.5">
                {aniversariantes.map((c) => {
                  const ehHoje = c.aniversario!.slice(5) === fmt(new Date(), 'MM-dd')
                  const link = waLink(c.telefone, `Feliz aniversário, ${c.nome.split(' ')[0]}! 🎉 A equipe da Malazarte Barbearia te deseja um dia incrível. Que tal comemorar com um visual novo? Me chama que eu reservo seu horário 💈`)
                  return (
                    <div key={c.id} className="flex items-center gap-2">
                      <p className="text-sm flex-1 min-w-0 truncate">{c.nome} <span className={ehHoje ? 'text-gold-300 font-semibold' : 'text-ink-400'}>· {ehHoje ? 'hoje!' : `${c.aniversario!.slice(8, 10)}/${c.aniversario!.slice(5, 7)}`}</span></p>
                      {link && <a href={link} target="_blank" rel="noreferrer" className="shrink-0 text-xs font-semibold text-emerald-300 border border-emerald-500/30 bg-emerald-500/10 rounded-lg px-2 py-1 inline-flex items-center gap-1"><MessageCircle className="h-3.5 w-3.5" /> Parabéns</a>}
                    </div>
                  )
                })}
              </div>
            </div>
          )}
          {baixos.length > 0 && (
            <Link to="/estoque" className="card p-4 block hover:border-rose-500/40">
              <p className="text-sm font-semibold flex items-center gap-2 mb-2 text-rose-300"><AlertTriangle className="h-4 w-4" /> Estoque baixo</p>
              {baixos.slice(0, 4).map((p) => (
                <p key={p.id} className="text-sm flex justify-between"><span>{p.nome}</span><span className="text-rose-300 tabular-nums">{p.quantidade} un.</span></p>
              ))}
            </Link>
          )}
        </aside>
      </div>

    </div>
  )
}

function Kpi({ icon, label, valor, sub, destaque }: { icon: React.ReactNode; label: string; valor: string; sub?: string; destaque?: boolean }) {
  return (
    <div className={cn('card p-4', destaque && 'border-gold-500/40')}>
      <div className="flex items-center gap-2 text-ink-300 text-xs uppercase tracking-wider">
        <span className="text-gold-400 [&>svg]:h-4 [&>svg]:w-4">{icon}</span>{label}
      </div>
      <p className={cn('font-display text-xl sm:text-2xl font-bold mt-1.5 tabular-nums', destaque && 'gold-text')}>{valor}</p>
      {sub && <p className="text-xs text-ink-400 mt-0.5">{sub}</p>}
    </div>
  )
}

function tempoAte(de: Date, ate: Date) {
  const m = Math.max(0, differenceInMinutes(ate, de))
  if (m < 60) return `${m} min`
  return `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`
}

/** arredonda para os próximos 15 min */
function arred(d: Date) {
  const x = new Date(d); const m = x.getMinutes()
  x.setMinutes(Math.ceil(m / 15) * 15, 0, 0)
  return x
}
