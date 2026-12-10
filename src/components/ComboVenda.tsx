import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, UserPlus, Receipt, X } from 'lucide-react'
import { supabase, erroAmigavel } from '../lib/supabase'
import { useData } from '../hooks/useData'
import type { Cliente, Pacote } from '../lib/types'
import { brl, cn, FORMAS, mascaraTelefone, soDigitos } from '../lib/utils'
import { Button, Sheet, useToast } from './ui'

export interface ComboOpts { cliente?: Cliente | null; servicoId?: string | null; renova?: Pacote | null }

/** Venda do combo semanal: cliente cadastrado (ou novo), combo e preço, 4 datas, forma de pagamento. */
export default function ComboVenda({ opts, onClose }: { opts: ComboOpts | null; onClose: () => void }) {
  const { servicos, clientes, atualizar } = useData()
  const toast = useToast()
  const nav = useNavigate()
  const combos = servicos.filter((s) => s.ativo && s.combo_itens)

  const [cliente, setCliente] = useState<Cliente | null>(null)
  const [busca, setBusca] = useState('')
  const [novo, setNovo] = useState(false)
  const [nomeNovo, setNomeNovo] = useState('')
  const [telNovo, setTelNovo] = useState('')
  const [servicoId, setServicoId] = useState<string | null>(null)
  const [valor, setValor] = useState('')
  const [forma, setForma] = useState('Pix')
  const [salvando, setSalvando] = useState(false)

  useEffect(() => {
    if (!opts) return
    const c = opts.cliente || (opts.renova?.cliente_id ? clientes.find((x) => x.id === opts.renova!.cliente_id) : null) || null
    setCliente(c); setBusca(''); setNovo(false); setNomeNovo(''); setTelNovo(''); setForma('Pix')
    const sid = opts.servicoId || opts.renova?.servico_id || null
    setServicoId(sid)
    const sv = combos.find((x) => x.id === sid)
    setValor(sv ? String(sv.preco).replace('.', ',') : '')
  }, [opts]) // eslint-disable-line

  const sv = combos.find((x) => x.id === servicoId)
  const preco = Number(valor.replace(/\./g, '').replace(',', '.'))
  const filtrados = useMemo(() => {
    const b = busca.trim().toLowerCase()
    return (b ? clientes.filter((c) => c.nome.toLowerCase().includes(b) || soDigitos(c.telefone).includes(soDigitos(b) || '#')) : clientes).slice(0, 6)
  }, [busca, clientes])

  function escolherCombo(id: string) {
    setServicoId(id)
    const x = combos.find((c) => c.id === id)
    if (x) setValor(String(x.preco).replace('.', ','))
  }

  async function confirmar() {
    if (!sv) return toast('Toque em um dos combos cadastrados', 'erro')
    if (!valor || isNaN(preco)) return toast('Informe o valor do combo', 'erro')
    setSalvando(true)
    try {
      let cli = cliente
      if (!cli) {
        if (!novo || !nomeNovo.trim()) throw new Error('O combo é só para cliente cadastrado: escolha ou cadastre o cliente')
        const { data, error } = await supabase.from('clientes').insert({ nome: nomeNovo.trim(), telefone: telNovo || null }).select().single()
        if (error) throw error
        cli = data as Cliente
      }
      const { error } = await supabase.rpc('criar_combo', {
        p_cliente: cli.id, p_servico: sv.id, p_valor: preco, p_forma: forma,
        p_cortes: [1, 2, 3, 4].map(() => ({ data: null, hora: null })),
        p_renova: opts?.renova?.id ?? null,
      })
      if (error) throw error
      toast(`Combo de ${cli.nome} registrado · ${brl(preco)} no financeiro`)
      atualizar(); onClose()
    } catch (e) {
      toast(erroAmigavel(e), 'erro')
    } finally { setSalvando(false) }
  }

  return (
    <Sheet
      open={!!opts} onClose={onClose} title={opts?.renova ? 'Renovar combo' : 'Combo'}
      footer={
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <p className="text-xs text-ink-400">{sv ? `${sv.nome} · 4 cortes` : 'Escolha o combo'}</p>
            <p className="font-display text-2xl font-bold gold-text">{valor && !isNaN(preco) ? brl(preco) : '—'}</p>
          </div>
          <Button size="lg" onClick={confirmar} loading={salvando}><Receipt className="h-5 w-5" /> Confirmar</Button>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Cliente */}
        <section>
          <span className="label">Cliente <span className="normal-case text-ink-400">(precisa ter cadastro)</span></span>
          {cliente ? (
            <div className="flex items-center justify-between rounded-xl border border-gold-500/40 bg-gold-500/10 px-3.5 py-2.5">
              <div>
                <p className="font-medium">{cliente.nome}</p>
                {cliente.telefone && <p className="text-xs text-ink-300">{cliente.telefone}</p>}
              </div>
              {!opts?.renova && <button onClick={() => setCliente(null)} className="text-ink-300" aria-label="Trocar cliente"><X className="h-4 w-4" /></button>}
            </div>
          ) : novo ? (
            <div className="space-y-2">
              <input className="input" placeholder="Nome do cliente" value={nomeNovo} onChange={(e) => setNomeNovo(e.target.value)} autoFocus />
              <input className="input" inputMode="tel" placeholder="WhatsApp" value={telNovo} onChange={(e) => setTelNovo(mascaraTelefone(e.target.value))} />
              <button className="text-sm text-ink-300" onClick={() => setNovo(false)}>← Buscar cliente cadastrado</button>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400" />
                <input className="input pl-9" placeholder="Buscar por nome ou telefone" value={busca} onChange={(e) => setBusca(e.target.value)} />
              </div>
              <div className="flex flex-wrap gap-2">
                {filtrados.map((c) => <button key={c.id} className="chip" onClick={() => setCliente(c)}>{c.nome}</button>)}
                <button className="chip border-dashed text-gold-300" onClick={() => { setNovo(true); setNomeNovo(busca) }}>
                  <UserPlus className="h-4 w-4" /> Cadastrar agora
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Combo */}
        <section>
          <span className="label">Combo <span className="normal-case text-ink-400">(toque em um)</span></span>
          {combos.length === 0 ? (
            <div className="rounded-xl border border-dashed border-ink-600 p-4 text-sm text-ink-300">
              Você ainda não tem combos cadastrados.
              <button className="block mt-2 text-gold-300 font-semibold" onClick={() => { onClose(); nav('/servicos') }}>Cadastrar combos →</button>
            </div>
          ) : (
            <div className="space-y-2">
              {combos.map((c) => (
                <button key={c.id} onClick={() => escolherCombo(c.id)}
                  className={cn('w-full flex items-center justify-between rounded-xl border px-4 py-3 text-left transition', servicoId === c.id ? 'border-gold-500 bg-gold-500/15' : 'border-ink-600 bg-ink-800')}>
                  <span className={cn('font-medium', servicoId === c.id && 'text-gold-300')}>{servicoId === c.id && '✓ '}{c.nome}</span>
                  <span className="text-sm text-ink-300 tabular-nums">{brl(c.preco)}</span>
                </button>
              ))}
            </div>
          )}
        </section>

        <section>
          <span className="label">Forma de pagamento</span>
          <div className="flex flex-wrap gap-2">
            {FORMAS.map((f) => <button key={f} className={cn('chip', forma === f && 'chip-on')} onClick={() => setForma(f)}>{f}</button>)}
          </div>
        </section>
      </div>
    </Sheet>
  )
}
