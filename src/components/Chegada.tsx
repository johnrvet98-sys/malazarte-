import { useEffect, useState } from 'react'
import { UserPlus2, Layers, X, Phone, UserCheck } from 'lucide-react'
import { supabase, erroAmigavel } from '../lib/supabase'
import { useData } from '../hooks/useData'
import type { Agendamento, Cliente, ServicoItem } from '../lib/types'
import { brl, cn, hora, mascaraTelefone, soDigitos } from '../lib/utils'
import { Button, Sheet, useToast } from './ui'
import { useDeSempre, BotaoDeSempre } from './DeSempre'

/**
 * Ordem de chegada: o cliente chegou sem hora marcada.
 * Escolhe o serviço → entra na agenda como "Cliente N" na hora em que chegou (sem trava de horário).
 */
export default function Chegada({ open, onClose, onCriado }: { open: boolean; onClose: () => void; onCriado?: (a: Agendamento) => void }) {
  const { servicos, clientes, atualizar } = useData()
  const toast = useToast()
  const [sel, setSel] = useState<ServicoItem[]>([])
  const [salvando, setSalvando] = useState(false)
  const [nome, setNome] = useState('')
  const [tel, setTel] = useState('')
  const [cliente, setCliente] = useState<Cliente | null>(null)

  const deSempre = useDeSempre(cliente, open)
  useEffect(() => { if (open) { setSel([]); setNome(''); setTel(''); setCliente(null) } }, [open])
  const dig = soDigitos(tel)
  const sugestoes = cliente ? [] : dig.length >= 8
    ? clientes.filter((c) => soDigitos(c.telefone).slice(-8) === dig.slice(-8)).slice(0, 2)
    : nome.trim().length >= 2
      ? clientes.filter((c) => c.nome.toLowerCase().includes(nome.trim().toLowerCase())).slice(0, 4)
      : []

  const ativos = servicos.filter((s) => s.ativo)
  const combos = ativos.filter((s) => s.combo_itens)
  const simples = ativos.filter((s) => !s.combo_itens)
  const total = sel.reduce((t, s) => t + Number(s.preco), 0)

  const toggle = (s: typeof ativos[number]) => {
    const item = { id: s.id, nome: s.nome, preco: Number(s.preco), duracao_min: s.duracao_min }
    setSel((l) => (l.some((x) => x.id === s.id) ? l.filter((x) => x.id !== s.id) : [...l, item]))
  }

  async function registrar() {
    if (!sel.length) return toast('Escolha o serviço', 'erro')
    if (!cliente && dig.length > 0 && dig.length < 10) return toast('Coloque o DDD e o número completo', 'erro')
    if (!cliente && dig.length >= 10 && !nome.trim() && !sugestoes.length) return toast('Coloque o nome para salvar o cliente com o WhatsApp', 'erro')
    setSalvando(true)
    const { data, error } = await supabase.rpc('registrar_chegada', { p_servicos: sel, p_cliente: cliente?.id ?? null, p_nome: nome.trim() || null, p_telefone: cliente ? null : tel || null })
    setSalvando(false)
    if (error) return toast(erroAmigavel(error), 'erro')
    const ag = data as Agendamento
    toast(`${ag.cliente_nome} na fila · chegou às ${hora(ag.inicio)}${!cliente && ag.cliente_id ? ' · cliente salvo' : ''}`)
    atualizar()
    onCriado?.(ag)
    onClose()
  }

  const Botao = ({ s, combo }: { s: typeof ativos[number]; combo?: boolean }) => {
    const on = sel.some((x) => x.id === s.id)
    return (
      <button
        onClick={() => toggle(s)}
        className={cn('rounded-2xl border p-4 text-left transition active:scale-[.98]',
          on ? 'border-gold-500 bg-gold-500/15' : combo ? 'border-gold-500/30 bg-ink-800' : 'border-ink-600 bg-ink-800')}
      >
        <p className={cn('font-semibold', on && 'text-gold-300')}>{on && '✓ '}{s.nome}</p>
        <p className="text-sm text-ink-300 mt-0.5">{brl(s.preco)}</p>
      </button>
    )
  }

  return (
    <Sheet
      open={open} onClose={onClose} title="Ordem de chegada"
      footer={
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <p className="text-xs text-ink-400">Entra na agenda agora, às {hora(new Date())}</p>
            <p className="font-display text-xl font-bold gold-text">{brl(total)}</p>
          </div>
          <Button size="lg" onClick={registrar} loading={salvando} disabled={!sel.length}>
            <UserPlus2 className="h-5 w-5" /> Registrar
          </Button>
        </div>
      }
    >
      <div className="mb-5">
        <span className="label">Nome do cliente <span className="normal-case text-ink-400">(opcional)</span></span>
        {cliente ? (
          <div className="flex items-center justify-between rounded-xl border border-gold-500/40 bg-gold-500/10 px-3.5 py-2.5">
            <span className="font-medium">{cliente.nome}</span>
            <button onClick={() => { setCliente(null); setNome('') }} className="text-ink-300" aria-label="Tirar cliente"><X className="h-4 w-4" /></button>
          </div>
        ) : (
          <div className="space-y-2">
            <input className="input" placeholder="Deixe em branco para Cliente 1, 2, 3…" value={nome} onChange={(e) => setNome(e.target.value)} />
            <div className="relative">
              <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400" />
              <input className="input pl-10" inputMode="tel" placeholder="Telefone / WhatsApp (opcional)" value={tel} onChange={(e) => setTel(mascaraTelefone(e.target.value))} />
            </div>
            <p className={cn('text-xs flex items-center gap-1.5', dig.length >= 10 ? 'text-emerald-300' : 'text-ink-400')}>
              {dig.length >= 10
                ? <><UserCheck className="h-3.5 w-3.5" /> Com o WhatsApp, o cliente fica salvo em Clientes.</>
                : 'Sem telefone, é cliente de passagem: entra só na agenda, não fica salvo.'}
            </p>
          </div>
        )}
        {sugestoes.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-2">
            <span className="text-xs text-ink-400 self-center">Já é cliente?</span>
            {sugestoes.map((c) => <button key={c.id} className="chip !py-1 text-sm" onClick={() => setCliente(c)}>{c.nome}</button>)}
          </div>
        )}
      </div>
      <p className="label">Qual trabalho vai ser feito?</p>
      {sel.length === 0 && <div className="mb-3"><BotaoDeSempre cliente={cliente} itens={deSempre} onUsar={() => setSel(deSempre)} /></div>}
      {ativos.length === 0 ? (
        <p className="text-sm text-ink-300">Cadastre seus serviços em <b>Serviços e combos</b> primeiro.</p>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {simples.map((s) => <Botao key={s.id} s={s} />)}
          </div>
          {combos.length > 0 && (
            <div>
              <p className="label flex items-center gap-1.5"><Layers className="h-3.5 w-3.5 text-gold-400" /> Combos</p>
              <div className="grid grid-cols-2 gap-2">
                {combos.map((s) => <Botao key={s.id} s={s} combo />)}
              </div>
            </div>
          )}
        </div>
      )}
    </Sheet>
  )
}
