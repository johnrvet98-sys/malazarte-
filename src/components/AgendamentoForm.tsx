import { useEffect, useMemo, useState } from 'react'
import { addMinutes, endOfDay, format, isSameDay, isToday, startOfDay } from 'date-fns'
import { Search, UserPlus, Clock, Check, RotateCcw } from 'lucide-react'
import { supabase, erroAmigavel } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { useData } from '../hooks/useData'
import type { Agendamento, Cliente, ServicoItem } from '../lib/types'
import { brl, cn, mascaraTelefone, minutosDe } from '../lib/utils'
import { Button, Field, Sheet, useToast } from './ui'

export interface NovoOpts {
  inicio?: Date
  cliente?: Cliente
  editar?: Agendamento
}

export default function AgendamentoForm({ opts, onClose }: { opts: NovoOpts | null; onClose: () => void }) {
  const { profile } = useAuth()
  const { servicos, clientes, atualizar } = useData()
  const toast = useToast()
  const ed = opts?.editar

  const [busca, setBusca] = useState('')
  const [cliente, setCliente] = useState<Cliente | null>(null)
  const [novoCli, setNovoCli] = useState(false)
  const [nomeNovo, setNomeNovo] = useState('')
  const [telNovo, setTelNovo] = useState('')
  const [sel, setSel] = useState<ServicoItem[]>([])
  const [dia, setDia] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [horaSel, setHoraSel] = useState('')
  const [obs, setObs] = useState('')
  const [ocupados, setOcupados] = useState<{ ini: number; fim: number; rotulo: string }[]>([])
  const [salvando, setSalvando] = useState(false)

  // reset ao abrir
  useEffect(() => {
    if (!opts) return
    const base = ed ? new Date(ed.inicio) : opts.inicio || new Date()
    setDia(format(base, 'yyyy-MM-dd'))
    setHoraSel(ed || opts.inicio ? format(base, 'HH:mm') : '')
    setSel(ed ? ed.servicos : [])
    setObs(ed?.observacoes || '')
    setBusca('')
    setNovoCli(false); setNomeNovo(''); setTelNovo('')
    const c = opts.cliente || (ed?.cliente_id ? clientes.find((x) => x.id === ed.cliente_id) : null) || null
    setCliente(c)
    if (ed && !c) { setNovoCli(true); setNomeNovo(ed.cliente_nome) }
  }, [opts]) // eslint-disable-line

  // horários ocupados do dia (só os meus)
  useEffect(() => {
    if (!opts || !profile) return
    const d = new Date(dia + 'T12:00:00')
    const d0 = startOfDay(d).toISOString(), d1 = endOfDay(d).toISOString()
    const minDe = (x: string) => { const t = new Date(x); return isSameDay(t, d) ? t.getHours() * 60 + t.getMinutes() : t < d ? 0 : 24 * 60 }
    Promise.all([
      supabase.from('agendamentos').select('id,inicio,fim,status,cliente_nome')
        .eq('barbeiro_id', profile.id).gte('inicio', d0).lte('inicio', d1)
        .in('status', ['agendado', 'confirmado', 'aguardando', 'atendendo', 'concluido']),
      supabase.from('bloqueios').select('inicio,fim,motivo').eq('barbeiro_id', profile.id).lt('inicio', d1).gt('fim', d0),
    ]).then(([a, b]) => {
      setOcupados([
        ...(a.data || []).filter((x) => x.id !== ed?.id).map((x) => ({ ini: minDe(x.inicio), fim: minDe(x.fim), rotulo: `o horário de ${x.cliente_nome}` })),
        ...(b.data || []).map((x) => ({ ini: minDe(x.inicio), fim: minDe(x.fim), rotulo: `seu bloqueio (${x.motivo})` })),
      ])
    })
  }, [dia, opts, profile, ed])

  const duracao = sel.reduce((s, x) => s + x.duracao_min, 0) || 30
  const valor = sel.reduce((s, x) => s + Number(x.preco), 0)

  const livres = useMemo(() => {
    if (!profile) return []
    const ini = minutosDe(profile.hora_inicio), fim = minutosDe(profile.hora_fim)
    const d = new Date(dia + 'T12:00:00')
    const agora = new Date()
    const minAgora = isToday(d) ? agora.getHours() * 60 + agora.getMinutes() : -1
    const out: string[] = []
    for (let t = ini; t + duracao <= fim; t += 15) {
      if (t < minAgora) continue
      if (ocupados.some((o) => t < o.fim && t + duracao > o.ini)) continue
      out.push(`${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`)
    }
    return out
  }, [profile, dia, duracao, ocupados])

  const choque = useMemo(() => {
    if (!horaSel) return null
    const [h, m] = horaSel.split(':').map(Number); const t = h * 60 + m
    return ocupados.find((o) => t < o.fim && t + duracao > o.ini) || null
  }, [horaSel, ocupados, duracao])

  const filtrados = busca
    ? clientes.filter((c) => c.nome.toLowerCase().includes(busca.toLowerCase()) || (c.telefone || '').includes(busca))
    : clientes.slice(0, 6)

  // "o de sempre": serviços do último atendimento do cliente, com preço e tempo de hoje
  const [deSempre, setDeSempre] = useState<ServicoItem[]>([])
  useEffect(() => {
    setDeSempre([])
    if (!opts || ed || !cliente || !profile) return
    supabase.from('agendamentos').select('servicos').eq('barbeiro_id', profile.id).eq('cliente_id', cliente.id)
      .eq('status', 'concluido').is('pacote_id', null).order('concluido_em', { ascending: false }).limit(1)
      .then(({ data }) => {
        const ult = ((data?.[0]?.servicos || []) as ServicoItem[])
        const atuais = ult.map((x) => servicos.find((s) => s.ativo && (s.id === x.id || s.nome.toLowerCase() === x.nome.toLowerCase())))
          .filter((s): s is NonNullable<typeof s> => !!s)
          .map((s) => ({ id: s.id, nome: s.nome, preco: Number(s.preco), duracao_min: s.duracao_min }))
        setDeSempre(atuais.length === ult.length ? atuais : [])
      })
  }, [cliente?.id, opts]) // eslint-disable-line

  const toggleServ = (s: ServicoItem) =>
    setSel((l) => (l.some((x) => x.id === s.id) ? l.filter((x) => x.id !== s.id) : [...l, s]))

  async function salvar() {
    if (!profile) return
    if (!cliente && !nomeNovo.trim()) return toast('Escolha ou cadastre o cliente', 'erro')
    if (!sel.length) return toast('Escolha pelo menos um serviço', 'erro')
    if (!horaSel) return toast('Escolha o horário', 'erro')
    setSalvando(true)
    try {
      let cli = cliente
      if (!cli && nomeNovo.trim()) {
        const { data, error } = await supabase.from('clientes')
          .insert({ nome: nomeNovo.trim(), telefone: telNovo || null }).select().single()
        if (error) throw error
        cli = data as Cliente
      }
      const inicio = new Date(`${dia}T${horaSel}:00`)
      const fim = addMinutes(inicio, duracao)
      const payload = {
        cliente_id: cli?.id ?? null,
        cliente_nome: cli?.nome ?? nomeNovo.trim(),
        servicos: sel,
        servico_nome: sel.map((s) => s.nome).join(' + '),
        valor_servico: valor,
        inicio: inicio.toISOString(),
        fim: fim.toISOString(),
        observacoes: obs || null,
      }
      const { error } = ed
        ? await supabase.from('agendamentos').update(payload).eq('id', ed.id)
        : await supabase.from('agendamentos').insert(payload)
      if (error) throw error
      toast(ed ? 'Agendamento atualizado' : `Agendado: ${payload.cliente_nome} às ${horaSel}`)
      atualizar()
      onClose()
    } catch (e) {
      toast(erroAmigavel(e), 'erro')
    } finally {
      setSalvando(false)
    }
  }

  const ativos = servicos.filter((s) => s.ativo)

  return (
    <Sheet
      open={!!opts} onClose={onClose} title={ed ? 'Editar agendamento' : 'Novo agendamento'}
      footer={
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <p className="text-xs text-ink-400">{duracao} min</p>
            <p className="font-display text-xl font-bold gold-text">{brl(valor)}</p>
          </div>
          <Button size="lg" onClick={salvar} loading={salvando}>
            <Check className="h-5 w-5" /> {ed ? 'Salvar' : 'Agendar'}
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Cliente */}
        <section>
          <span className="label">Cliente</span>
          {cliente ? (
            <div className="flex items-center justify-between rounded-xl border border-gold-500/40 bg-gold-500/10 px-3.5 py-2.5">
              <div>
                <p className="font-medium">{cliente.nome}</p>
                {cliente.telefone && <p className="text-xs text-ink-300">{cliente.telefone}</p>}
              </div>
              <button className="text-sm text-gold-300" onClick={() => setCliente(null)}>Trocar</button>
            </div>
          ) : novoCli ? (
            <div className="space-y-2">
              <input className="input" placeholder="Nome do cliente" value={nomeNovo} onChange={(e) => setNomeNovo(e.target.value)} autoFocus />
              <input className="input" placeholder="WhatsApp (opcional)" inputMode="tel" value={telNovo} onChange={(e) => setTelNovo(mascaraTelefone(e.target.value))} />
              <button className="text-sm text-ink-300" onClick={() => setNovoCli(false)}>← Buscar cliente cadastrado</button>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400" />
                <input className="input pl-9" placeholder="Buscar por nome ou telefone" value={busca} onChange={(e) => setBusca(e.target.value)} />
              </div>
              <div className="flex flex-wrap gap-2">
                {filtrados.map((c) => (
                  <button key={c.id} className="chip" onClick={() => setCliente(c)}>{c.nome}</button>
                ))}
                <button className="chip border-dashed text-gold-300" onClick={() => { setNovoCli(true); setNomeNovo(busca) }}>
                  <UserPlus className="h-4 w-4" /> Novo cliente
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Serviços e combos */}
        <section className="space-y-3">
          {deSempre.length > 0 && sel.length === 0 && (
            <button onClick={() => setSel(deSempre)} className="w-full flex items-center gap-3 rounded-2xl border border-gold-500/50 bg-gold-500/10 px-4 py-3 text-left hover:bg-gold-500/15">
              <RotateCcw className="h-5 w-5 text-gold-400 shrink-0" />
              <span className="flex-1 min-w-0">
                <span className="block text-xs text-gold-300">O de sempre de {cliente?.nome.split(' ')[0]}</span>
                <span className="block font-semibold truncate">{deSempre.map((x) => x.nome).join(' + ')}</span>
              </span>
              <span className="text-sm text-ink-300 tabular-nums shrink-0">{brl(deSempre.reduce((t, x) => t + x.preco, 0))}</span>
            </button>
          )}
          {ativos.length === 0 ? (
            <>
              <span className="label">Serviços</span>
              <p className="text-sm text-ink-300">Cadastre seus serviços na aba <b>Serviços</b> primeiro.</p>
            </>
          ) : (
            <>
              {ativos.some((s) => s.combo_itens) && (
                <div>
                  <span className="label">Combos</span>
                  <div className="grid grid-cols-2 gap-2">
                    {ativos.filter((s) => s.combo_itens).map((s) => {
                      const on = sel.some((x) => x.id === s.id)
                      const normal = (s.combo_itens || []).reduce((t, x) => t + Number(x.preco), 0)
                      return (
                        <button
                          key={s.id}
                          onClick={() => toggleServ({ id: s.id, nome: s.nome, preco: Number(s.preco), duracao_min: s.duracao_min })}
                          className={cn('rounded-xl border p-3 text-left transition', on ? 'border-gold-500 bg-gold-500/15' : 'border-gold-500/30 bg-ink-800')}
                        >
                          <p className={cn('font-medium text-sm', on && 'text-gold-300')}>{s.nome}</p>
                          <p className="text-xs text-ink-300 mt-0.5">
                            {normal > Number(s.preco) && <span className="line-through text-ink-500 mr-1">{brl(normal)}</span>}
                            <span className="text-gold-300">{brl(s.preco)}</span> · {s.duracao_min} min
                          </p>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
              <div>
                <span className="label">Serviços</span>
                <div className="grid grid-cols-2 gap-2">
                  {ativos.filter((s) => !s.combo_itens).map((s) => {
                    const on = sel.some((x) => x.id === s.id)
                    return (
                      <button
                        key={s.id}
                        onClick={() => toggleServ({ id: s.id, nome: s.nome, preco: Number(s.preco), duracao_min: s.duracao_min })}
                        className={cn('rounded-xl border p-3 text-left transition', on ? 'border-gold-500 bg-gold-500/10' : 'border-ink-600 bg-ink-800')}
                      >
                        <p className={cn('font-medium text-sm', on && 'text-gold-300')}>{s.nome}</p>
                        <p className="text-xs text-ink-300 mt-0.5">{brl(s.preco)} · {s.duracao_min} min</p>
                      </button>
                    )
                  })}
                </div>
              </div>
            </>
          )}
        </section>

        {/* Data e hora */}
        <section className="space-y-3">
          <Field label="Dia">
            <input type="date" className="input" value={dia} onChange={(e) => { setDia(e.target.value); setHoraSel('') }} />
          </Field>
          <div>
            <div className="flex items-center justify-between">
              <span className="label">Horários livres</span>
              <label className="flex items-center gap-1.5 text-xs text-ink-300 mb-1.5">
                <Clock className="h-3.5 w-3.5" /> Encaixe:
                <input type="time" step={300} className="bg-transparent text-gold-300 outline-none" value={horaSel} onChange={(e) => setHoraSel(e.target.value)} />
              </label>
            </div>
            {choque && (
              <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-2 mb-2">
                Atenção: {horaSel} bate com {choque.rotulo}. Dá para agendar assim mesmo, se for encaixe.
              </p>
            )}
            {livres.length === 0 ? (
              <p className="text-sm text-ink-300">Sem horários livres nesse dia. Use o encaixe manual.</p>
            ) : (
              <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto no-scrollbar">
                {livres.map((h) => (
                  <button key={h} className={cn('chip tabular-nums', horaSel === h && 'chip-on')} onClick={() => setHoraSel(h)}>{h}</button>
                ))}
              </div>
            )}
          </div>
        </section>

        <Field label="Observação">
          <textarea className="input min-h-[70px]" placeholder="Ex.: degradê navalhado, barba na régua…" value={obs} onChange={(e) => setObs(e.target.value)} />
        </Field>
      </div>
    </Sheet>
  )
}
