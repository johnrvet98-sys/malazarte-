import { useEffect, useState } from 'react'
import { Plus, Scissors, Clock, Sparkles } from 'lucide-react'
import { supabase, erroAmigavel } from '../lib/supabase'
import { useData } from '../hooks/useData'
import type { Servico } from '../lib/types'
import { brl, cn } from '../lib/utils'
import { Button, Field, PageHeader, Sheet, Vazio, useToast } from '../components/ui'

const SUGESTOES = [
  { nome: 'Corte', preco: 40, duracao_min: 30 },
  { nome: 'Barba', preco: 30, duracao_min: 30 },
  { nome: 'Corte + Barba', preco: 65, duracao_min: 60 },
  { nome: 'Pezinho', preco: 15, duracao_min: 15 },
  { nome: 'Sobrancelha', preco: 15, duracao_min: 15 },
  { nome: 'Pigmentação', preco: 35, duracao_min: 30 },
  { nome: 'Luzes / Platinado', preco: 120, duracao_min: 120 },
  { nome: 'Infantil', preco: 35, duracao_min: 30 },
]
const DURACOES = [15, 30, 45, 60, 90, 120]

export default function Servicos() {
  const { servicos, atualizar } = useData()
  const toast = useToast()
  const [form, setForm] = useState<Partial<Servico> | null>(null)

  async function addSugestao(s: typeof SUGESTOES[number]) {
    const { error } = await supabase.from('servicos').insert(s)
    if (error) return toast(erroAmigavel(error), 'erro')
    toast(`${s.nome} adicionado — toque nele para ajustar o preço`); atualizar()
  }

  const faltando = SUGESTOES.filter((s) => !servicos.some((x) => x.nome.toLowerCase() === s.nome.toLowerCase()))

  return (
    <div>
      <PageHeader titulo="Meus serviços" sub="O que você cadastrar aqui aparece na hora de agendar"
        acao={<Button onClick={() => setForm({ duracao_min: 30, ativo: true })}><Plus className="h-5 w-5" /> <span className="hidden sm:inline">Novo serviço</span></Button>} />

      {servicos.length === 0 && (
        <Vazio icon={<Scissors />} titulo="Monte seu cardápio" texto="Crie seus serviços com preço e tempo. Comece pelas sugestões abaixo." />
      )}

      {servicos.length > 0 && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {servicos.map((s) => (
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

      <FormServico valor={form} onClose={() => setForm(null)} />
    </div>
  )
}

function FormServico({ valor, onClose }: { valor: Partial<Servico> | null; onClose: () => void }) {
  const { atualizar } = useData()
  const toast = useToast()
  const [s, setS] = useState<Partial<Servico>>({})
  const [preco, setPreco] = useState('')
  const [salvando, setSalvando] = useState(false)
  useEffect(() => { if (valor) { setS(valor); setPreco(valor.preco != null ? String(valor.preco).replace('.', ',') : '') } }, [valor])

  async function salvar() {
    if (!s.nome?.trim()) return toast('Dê um nome ao serviço', 'erro')
    const p = Number(preco.replace(/\./g, '').replace(',', '.'))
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
            {DURACOES.map((d) => (
              <button key={d} className={cn('chip', s.duracao_min === d && 'chip-on')} onClick={() => setS({ ...s, duracao_min: d })}>{d} min</button>
            ))}
          </div>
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
