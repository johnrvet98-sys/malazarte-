import { useEffect, useMemo, useState } from 'react'
import { Plus, Scissors, Clock, Sparkles, Layers, BadgePercent, Check, Timer } from 'lucide-react'
import { subDays } from 'date-fns'
import { useAuth } from '../hooks/useAuth'
import { supabase, erroAmigavel } from '../lib/supabase'
import { useData } from '../hooks/useData'
import type { Servico, ServicoItem } from '../lib/types'
import { brl, cn } from '../lib/utils'
import { Button, Field, PageHeader, Segmented, Sheet, Vazio, useToast } from '../components/ui'

const SUGESTOES = [
  { nome: 'Corte', preco: 40, duracao_min: 30 },
  { nome: 'Barba', preco: 30, duracao_min: 30 },
  { nome: 'Pezinho', preco: 15, duracao_min: 15 },
  { nome: 'Sobrancelha', preco: 15, duracao_min: 15 },
  { nome: 'Pigmentação', preco: 35, duracao_min: 30 },
  { nome: 'Hidratação', preco: 30, duracao_min: 20 },
  { nome: 'Luzes / Platinado', preco: 120, duracao_min: 120 },
  { nome: 'Infantil', preco: 35, duracao_min: 30 },
]
const DURACOES = [15, 30, 45, 60, 90, 120]

const precoNum = (s: string) => Number(s.replace(/\./g, '').replace(',', '.'))
const somaPreco = (l: ServicoItem[]) => l.reduce((t, x) => t + Number(x.preco), 0)
const somaDur = (l: ServicoItem[]) => l.reduce((t, x) => t + x.duracao_min, 0)

type Aba = 'servicos' | 'combos'
type Medias = Record<string, { min: number; n: number }>

/** Tempo médio REAL de cada serviço, medido nos atendimentos finalizados (começo → fim) dos últimos 120 dias */
function useTemposMedios(): Medias {
  const { profile } = useAuth()
  const { versao } = useData()
  const [m, setM] = useState<Medias>({})
  useEffect(() => {
    if (!profile) return
    supabase.from('agendamentos').select('servicos,inicio,iniciado_em,fim')
      .eq('barbeiro_id', profile.id).eq('status', 'concluido').not('iniciado_em', 'is', null)
      .gte('inicio', subDays(new Date(), 120).toISOString())
      .then(({ data }) => {
        const acc: Record<string, number[]> = {}
        for (const a of data || []) {
          const itens = (a.servicos || []) as ServicoItem[]
          if (itens.length !== 1) continue // só atendimentos de um serviço (ou um combo) para medir certo
          const min = (new Date(a.fim).getTime() - new Date(a.iniciado_em).getTime()) / 60000
          if (min < 3 || min > 300) continue // ignora registros esquecidos abertos
          ;(acc[itens[0].id] ||= []).push(min)
        }
        const out: Medias = {}
        for (const [id, l] of Object.entries(acc)) out[id] = { min: Math.round(l.reduce((t, x) => t + x, 0) / l.length), n: l.length }
        setM(out)
      })
  }, [profile, versao])
  return m
}

function MediaReal({ m, previsto, onUsar }: { m?: { min: number; n: number }; previsto: number; onUsar?: (min: number) => void }) {
  if (!m) return <p className="text-[11px] text-ink-500 mt-2 flex items-center gap-1"><Timer className="h-3 w-3" /> Tempo real: ainda sem medições</p>
  const dif = m.min - previsto
  return (
    <p className={cn('text-[11px] mt-2 flex items-center gap-1', Math.abs(dif) <= 5 ? 'text-emerald-300' : 'text-orange-300')}>
      <Timer className="h-3 w-3 shrink-0" /> <span className="flex-1">Tempo real: {m.min} min em média ({m.n} atend.){Math.abs(dif) > 5 && ` · ${dif > 0 ? '+' : ''}${dif} min do previsto`}</span>
      {onUsar && Math.abs(dif) > 5 && m.n >= 3 && (
        <span role="button" tabIndex={0} onClick={(e) => { e.stopPropagation(); onUsar(Math.max(5, Math.round(m.min / 5) * 5)) }}
          className="shrink-0 rounded-lg border border-orange-400/40 px-2 py-0.5 font-semibold hover:bg-orange-400/10">
          Usar {Math.max(5, Math.round(m.min / 5) * 5)} min
        </span>
      )}
    </p>
  )
}

export default function Servicos() {
  const { servicos, atualizar } = useData()
  async function usarTempo(sv: Servico, min: number) {
    if (!confirm(`Mudar o tempo de "${sv.nome}" de ${sv.duracao_min} para ${min} min? Vale para os próximos agendamentos.`)) return
    const { error } = await supabase.from('servicos').update({ duracao_min: min }).eq('id', sv.id)
    if (error) return toast(erroAmigavel(error), 'erro')
    toast(`${sv.nome}: agora ${min} min`); atualizar()
  }
  const toast = useToast()
  const [aba, setAba] = useState<Aba>('servicos')
  const [form, setForm] = useState<Partial<Servico> | null>(null)
  const [combo, setCombo] = useState<Partial<Servico> | null>(null)
  const medias = useTemposMedios()

  const simples = servicos.filter((s) => !s.combo_itens)
  const combos = servicos.filter((s) => s.combo_itens)

  async function addSugestao(s: typeof SUGESTOES[number]) {
    const { error } = await supabase.from('servicos').insert(s)
    if (error) return toast(erroAmigavel(error), 'erro')
    toast(`${s.nome} adicionado — toque nele para ajustar o preço`); atualizar()
  }
  const faltando = SUGESTOES.filter((s) => !simples.some((x) => x.nome.toLowerCase() === s.nome.toLowerCase()))

  return (
    <div>
      <PageHeader titulo="Meus serviços" sub="O que você cadastrar aqui aparece na hora de agendar"
        acao={
          <Button onClick={() => (aba === 'servicos' ? setForm({ duracao_min: 30, ativo: true }) : setCombo({ ativo: true, combo_itens: [] }))}>
            <Plus className="h-5 w-5" /> <span className="hidden sm:inline">{aba === 'servicos' ? 'Novo serviço' : 'Novo combo'}</span>
          </Button>
        } />

      <div className="mb-5">
        <Segmented<Aba> value={aba} onChange={setAba} options={[
          { value: 'servicos', label: <><Scissors className="h-4 w-4" /> Serviços</> },
          { value: 'combos', label: <><Layers className="h-4 w-4" /> Combos {combos.length > 0 && <span className="text-xs opacity-70">({combos.length})</span>}</> },
        ]} />
      </div>

      {aba === 'servicos' ? (
        <>
          {simples.length === 0 && <Vazio icon={<Scissors />} titulo="Monte seu cardápio" texto="Crie seus serviços com preço e tempo. Comece pelas sugestões abaixo." />}
          {simples.length > 0 && (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {simples.map((s) => (
                <button key={s.id} onClick={() => setForm(s)} className={cn('card p-4 text-left hover:border-gold-500/50 transition', !s.ativo && 'opacity-50')}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="h-10 w-10 rounded-xl bg-gold-500/10 text-gold-400 grid place-items-center"><Scissors className="h-5 w-5" /></div>
                    {!s.ativo && <span className="text-[10px] uppercase tracking-wider text-ink-400 border border-ink-600 rounded-full px-2 py-0.5">pausado</span>}
                  </div>
                  <p className="font-display text-lg font-semibold mt-3">{s.nome}</p>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-sm text-ink-300 flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {s.duracao_min} min</span>
                    <span className="font-display text-xl font-bold gold-text">{brl(s.preco)}</span>
                  </div>
                  <MediaReal m={medias[s.id]} previsto={s.duracao_min} onUsar={(min) => usarTempo(s, min)} />
                </button>
              ))}
            </div>
          )}
          {faltando.length > 0 && (
            <div className="mt-6">
              <p className="label flex items-center gap-1.5"><Sparkles className="h-3.5 w-3.5 text-gold-400" /> Adicionar rápido</p>
              <div className="flex flex-wrap gap-2">
                {faltando.map((s) => (
                  <button key={s.nome} className="chip" onClick={() => addSugestao(s)}><Plus className="h-3.5 w-3.5 text-gold-400" /> {s.nome}</button>
                ))}
              </div>
            </div>
          )}
        </>
      ) : (
        <>
          {combos.length === 0 ? (
            <Vazio
              icon={<Layers />} titulo="Nenhum combo ainda"
              texto={simples.length < 2 ? 'Cadastre pelo menos 2 serviços para montar um combo.' : 'Junte serviços num pacote com preço especial — ex.: Corte + Barba + Sobrancelha.'}
              acao={simples.length >= 2 && <Button onClick={() => setCombo({ ativo: true, combo_itens: [] })}>Criar combo</Button>}
            />
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {combos.map((c) => {
                const normal = somaPreco(c.combo_itens || [])
                const eco = normal - Number(c.preco)
                return (
                  <button key={c.id} onClick={() => setCombo(c)} className={cn('relative card p-4 text-left border-gold-500/30 hover:border-gold-500/70 transition overflow-hidden', !c.ativo && 'opacity-50')}>
                    {eco > 0 && (
                      <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full gold-bg text-ink-950 text-[11px] font-bold px-2 py-0.5">
                        <BadgePercent className="h-3.5 w-3.5" /> -{brl(eco)}
                      </span>
                    )}
                    <div className="h-10 w-10 rounded-xl bg-gold-500/15 text-gold-300 grid place-items-center"><Layers className="h-5 w-5" /></div>
                    <p className="font-display text-lg font-semibold mt-3">{c.nome}</p>
                    <p className="text-xs text-ink-300 mt-0.5">{(c.combo_itens || []).map((i) => i.nome).join(' + ')}</p>
                    <div className="flex items-end justify-between mt-2">
                      <span className="text-sm text-ink-300 flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {c.duracao_min} min</span>
                      <span className="text-right">
                        {eco > 0 && <span className="block text-xs text-ink-400 line-through">{brl(normal)}</span>}
                        <span className="font-display text-xl font-bold gold-text">{brl(c.preco)}</span>
                      </span>
                    </div>
                    <MediaReal m={medias[c.id]} previsto={c.duracao_min} onUsar={(min) => usarTempo(c, min)} />
                  </button>
                )
              })}
            </div>
          )}
        </>
      )}

      <FormServico valor={form} media={form?.id ? medias[form.id] : undefined} onClose={() => setForm(null)} />
      <FormCombo valor={combo} media={combo?.id ? medias[combo.id] : undefined} servicos={simples.filter((s) => s.ativo)} onClose={() => setCombo(null)} />
    </div>
  )
}

function FormServico({ valor, media, onClose }: { valor: Partial<Servico> | null; media?: { min: number; n: number }; onClose: () => void }) {
  const { atualizar } = useData()
  const toast = useToast()
  const [s, setS] = useState<Partial<Servico>>({})
  const [preco, setPreco] = useState('')
  const [salvando, setSalvando] = useState(false)
  useEffect(() => { if (valor) { setS(valor); setPreco(valor.preco != null ? String(valor.preco).replace('.', ',') : '') } }, [valor])

  async function salvar() {
    if (!s.nome?.trim()) return toast('Dê um nome ao serviço', 'erro')
    const p = precoNum(preco)
    if (isNaN(p)) return toast('Preço inválido', 'erro')
    setSalvando(true)
    const dados = { nome: s.nome.trim(), preco: p, duracao_min: s.duracao_min || 30, ativo: s.ativo ?? true }
    const { error } = s.id ? await supabase.from('servicos').update(dados).eq('id', s.id) : await supabase.from('servicos').insert(dados)
    setSalvando(false)
    if (error) return toast(erroAmigavel(error), 'erro')
    toast('Serviço salvo'); atualizar(); onClose()
  }
  async function apagar() {
    if (!s.id || !confirm('Apagar este serviço? Agendamentos antigos não mudam.')) return
    const { error } = await supabase.from('servicos').delete().eq('id', s.id)
    if (error) return toast(erroAmigavel(error), 'erro')
    toast('Serviço apagado'); atualizar(); onClose()
  }

  return (
    <Sheet open={!!valor} onClose={onClose} title={s.id ? 'Editar serviço' : 'Novo serviço'}
      footer={<Button className="w-full" size="lg" onClick={salvar} loading={salvando}>Salvar</Button>}>
      <div className="space-y-4">
        <Field label="Nome"><input className="input" placeholder="Ex.: Corte degradê" value={s.nome || ''} onChange={(e) => setS({ ...s, nome: e.target.value })} /></Field>
        <Field label="Preço (R$)"><input className="input text-lg font-semibold" inputMode="decimal" placeholder="0,00" value={preco} onChange={(e) => setPreco(e.target.value)} /></Field>
        <div>
          <span className="label">Duração</span>
          <div className="flex flex-wrap gap-2">
            {[...new Set([...DURACOES, ...(s.duracao_min ? [s.duracao_min] : [])])].sort((a, b) => a - b).map((d) => (
              <button key={d} className={cn('chip', s.duracao_min === d && 'chip-on')} onClick={() => setS({ ...s, duracao_min: d })}>{d} min</button>
            ))}
          </div>
          {media && media.min !== s.duracao_min && (
            <button className="mt-2 text-sm text-orange-300 flex items-center gap-1.5" onClick={() => setS({ ...s, duracao_min: Math.max(5, media.min) })}>
              <Timer className="h-4 w-4" /> Usar o tempo real medido: {media.min} min ({media.n} atend.)
            </button>
          )}
        </div>
        <label className="flex items-center justify-between rounded-xl bg-ink-800 px-4 py-3">
          <span className="text-sm">Disponível para agendar</span>
          <input type="checkbox" className="h-5 w-5 accent-[#D4AF37]" checked={s.ativo ?? true} onChange={(e) => setS({ ...s, ativo: e.target.checked })} />
        </label>
        {s.id && <button onClick={apagar} className="text-sm text-rose-300/80">Apagar serviço</button>}
      </div>
    </Sheet>
  )
}

function FormCombo({ valor, media, servicos, onClose }: { valor: Partial<Servico> | null; media?: { min: number; n: number }; servicos: Servico[]; onClose: () => void }) {
  const { atualizar } = useData()
  const toast = useToast()
  const [nome, setNome] = useState('')
  const [itens, setItens] = useState<ServicoItem[]>([])
  const [preco, setPreco] = useState('')
  const [dur, setDur] = useState<number | null>(null)
  const [ativo, setAtivo] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const editando = valor?.id

  useEffect(() => {
    if (!valor) return
    setNome(valor.nome || '')
    setItens(valor.combo_itens || [])
    setPreco(valor.preco != null ? String(valor.preco).replace('.', ',') : '')
    setDur(valor.id ? valor.duracao_min ?? null : null)
    setAtivo(valor.ativo ?? true)
  }, [valor])

  const normal = somaPreco(itens)
  const durSoma = somaDur(itens)
  const duracao = dur ?? durSoma
  const p = precoNum(preco)
  const eco = !isNaN(p) && preco ? normal - p : 0
  const nomeSugerido = useMemo(() => itens.map((i) => i.nome).join(' + '), [itens])

  const toggle = (s: Servico) => setItens((l) =>
    l.some((x) => x.id === s.id) ? l.filter((x) => x.id !== s.id) : [...l, { id: s.id, nome: s.nome, preco: Number(s.preco), duracao_min: s.duracao_min }])

  // desconto rápido
  const aplicar = (pct: number) => setPreco(String(Math.round(normal * (1 - pct / 100))).replace('.', ','))

  async function salvar() {
    if (itens.length < 2) return toast('Escolha pelo menos 2 serviços', 'erro')
    if (!preco || isNaN(p)) return toast('Informe o preço do combo', 'erro')
    setSalvando(true)
    const dados = { nome: (nome.trim() || nomeSugerido), preco: p, duracao_min: Math.max(5, Math.min(480, duracao || 30)), ativo, combo_itens: itens }
    const { error } = editando ? await supabase.from('servicos').update(dados).eq('id', editando) : await supabase.from('servicos').insert(dados)
    setSalvando(false)
    if (error) return toast(erroAmigavel(error), 'erro')
    toast(editando ? 'Combo salvo' : `Combo "${dados.nome}" criado`); atualizar(); onClose()
  }
  async function apagar() {
    if (!editando || !confirm('Apagar este combo? Agendamentos antigos não mudam.')) return
    const { error } = await supabase.from('servicos').delete().eq('id', editando)
    if (error) return toast(erroAmigavel(error), 'erro')
    toast('Combo apagado'); atualizar(); onClose()
  }

  return (
    <Sheet open={!!valor} onClose={onClose} title={editando ? 'Editar combo' : 'Novo combo'}
      footer={
        <div className="flex items-center gap-3">
          <div className="flex-1">
            {normal > 0 && <p className="text-xs text-ink-400">Separado: <span className="line-through">{brl(normal)}</span></p>}
            <p className="font-display text-xl font-bold gold-text">{preco && !isNaN(p) ? brl(p) : '—'}</p>
          </div>
          <Button size="lg" onClick={salvar} loading={salvando}><Check className="h-5 w-5" /> Salvar combo</Button>
        </div>
      }>
      <div className="space-y-5">
        <div>
          <span className="label">Serviços do combo</span>
          {servicos.length < 2 ? (
            <p className="text-sm text-ink-300">Cadastre pelo menos 2 serviços na aba Serviços.</p>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {servicos.map((s) => {
                const on = itens.some((x) => x.id === s.id)
                return (
                  <button key={s.id} onClick={() => toggle(s)} className={cn('rounded-xl border p-3 text-left transition', on ? 'border-gold-500 bg-gold-500/10' : 'border-ink-600 bg-ink-800')}>
                    <p className={cn('font-medium text-sm', on && 'text-gold-300')}>{on && '✓ '}{s.nome}</p>
                    <p className="text-xs text-ink-300 mt-0.5">{brl(s.preco)} · {s.duracao_min} min</p>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        <Field label="Nome do combo">
          <input className="input" placeholder={nomeSugerido || 'Ex.: Combo Completo'} value={nome} onChange={(e) => setNome(e.target.value)} />
        </Field>

        <div>
          <Field label="Preço do combo (R$)">
            <input className="input text-lg font-semibold" inputMode="decimal" placeholder={normal ? String(normal).replace('.', ',') : '0,00'} value={preco} onChange={(e) => setPreco(e.target.value)} />
          </Field>
          {normal > 0 && (
            <div className="flex flex-wrap items-center gap-2 mt-2">
              <span className="text-xs text-ink-400">Desconto rápido:</span>
              {[5, 10, 15, 20].map((d) => <button key={d} className="chip !py-1 text-xs" onClick={() => aplicar(d)}>-{d}%</button>)}
            </div>
          )}
          {eco > 0 && <p className="text-sm text-emerald-300 mt-2">O cliente economiza {brl(eco)} ({Math.round((eco / normal) * 100)}%)</p>}
          {eco < 0 && <p className="text-sm text-rose-300 mt-2">O combo está mais caro que os serviços separados.</p>}
        </div>

        <div>
          <span className="label">Duração {durSoma > 0 && <span className="normal-case text-ink-400">(soma: {durSoma} min)</span>}</span>
          <div className="flex flex-wrap gap-2">
            {[...new Set([durSoma, ...DURACOES, ...(dur ? [dur] : [])])].filter(Boolean).sort((a, b) => a - b).map((d) => (
              <button key={d} className={cn('chip', duracao === d && 'chip-on')} onClick={() => setDur(d)}>{d} min</button>
            ))}
          </div>
          {media && media.min !== duracao && (
            <button className="mt-2 text-sm text-orange-300 flex items-center gap-1.5" onClick={() => setDur(Math.max(5, media.min))}>
              <Timer className="h-4 w-4" /> Usar o tempo real medido: {media.min} min ({media.n} atend.)
            </button>
          )}
        </div>

        <label className="flex items-center justify-between rounded-xl bg-ink-800 px-4 py-3">
          <span className="text-sm">Disponível para agendar</span>
          <input type="checkbox" className="h-5 w-5 accent-[#D4AF37]" checked={ativo} onChange={(e) => setAtivo(e.target.checked)} />
        </label>
        {editando && <button onClick={apagar} className="text-sm text-rose-300/80">Apagar combo</button>}
      </div>
    </Sheet>
  )
}
