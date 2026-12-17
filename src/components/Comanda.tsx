import { useEffect, useMemo, useState } from 'react'
import { Search, Receipt, ShoppingBag } from 'lucide-react'
import { supabase, erroAmigavel } from '../lib/supabase'
import { useData } from '../hooks/useData'
import type { Agendamento, Cliente } from '../lib/types'
import { brl, cn, FORMAS } from '../lib/utils'
import { Button, Qtd, Sheet, useToast } from './ui'

/**
 * Fecha um atendimento (serviço + produtos) ou registra uma venda avulsa de produtos.
 * Se o cliente não comprou nada, entra no financeiro só o valor do serviço.
 */
export default function Comanda({
  agendamento, vendaCliente, onClose, onConcluido,
}: { agendamento?: Agendamento | null; vendaCliente?: { cliente: Cliente | null } | null; onClose: () => void; onConcluido?: (a: Agendamento) => void }) {
  const { produtos, atualizar } = useData()
  const toast = useToast()
  const open = !!agendamento || !!vendaCliente
  const [itens, setItens] = useState<Record<string, number>>({})
  const [forma, setForma] = useState<string>('Pix')
  const [desconto, setDesconto] = useState('')
  const [busca, setBusca] = useState('')
  const [recebido, setRecebido] = useState('')
  const [salvando, setSalvando] = useState(false)

  useEffect(() => { if (open) { setItens({}); setForma('Pix'); setDesconto(''); setBusca(''); setRecebido('') } }, [open])
  // começa com a forma de pagamento que o cliente usou da última vez
  const [formaUsual, setFormaUsual] = useState<string | null>(null)
  useEffect(() => {
    setFormaUsual(null)
    const cid = agendamento?.cliente_id
    if (!open || !cid) return
    let vivo = true
    supabase.from('agendamentos').select('forma_pagamento').eq('cliente_id', cid).eq('status', 'concluido')
      .not('forma_pagamento', 'is', null).order('concluido_em', { ascending: false }).limit(1)
      .then(({ data }) => {
        const f = data?.[0]?.forma_pagamento as string | undefined
        if (vivo && f && (FORMAS as readonly string[]).includes(f)) { setForma(f); setFormaUsual(f) }
      })
    return () => { vivo = false }
  }, [open, agendamento?.id]) // eslint-disable-line

  const disponiveis = produtos.filter((p) => p.ativo && (p.quantidade > 0 || itens[p.id]) &&
    (!busca || p.nome.toLowerCase().includes(busca.toLowerCase())))

  const totalProdutos = useMemo(
    () => Object.entries(itens).reduce((s, [id, q]) => s + q * Number(produtos.find((p) => p.id === id)?.preco || 0), 0),
    [itens, produtos],
  )
  const servico = Number(agendamento?.valor_servico || 0)
  const desc = Math.min(Number(desconto.replace(',', '.')) || 0, servico)
  const total = servico - desc + totalProdutos
  const rec = forma === 'Dinheiro' ? Number(recebido.replace(/\./g, '').replace(',', '.')) || 0 : 0

  async function confirmar() {
    const lista = Object.entries(itens).filter(([, q]) => q > 0).map(([produto_id, quantidade]) => ({ produto_id, quantidade }))
    if (vendaCliente && !lista.length) return toast('Escolha ao menos um produto', 'erro')
    setSalvando(true)
    const { error } = agendamento
      ? await supabase.rpc('fechar_atendimento', { p_agendamento: agendamento.id, p_itens: lista, p_forma: forma, p_desconto: desc })
      : await supabase.rpc('vender_produtos', {
          p_cliente: vendaCliente?.cliente?.id ?? null,
          p_cliente_nome: vendaCliente?.cliente?.nome ?? 'Venda balcão',
          p_itens: lista, p_forma: forma,
        })
    setSalvando(false)
    if (error) return toast(erroAmigavel(error), 'erro')
    if (agendamento?.cliente_id && !agendamento.pacote_id) {
      const feito = { ...agendamento, status: 'concluido' as const, forma_pagamento: forma }
      toast(`Atendimento fechado · ${brl(total)}`, 'ok', { rotulo: 'Marcar o próximo', fn: () => onConcluido?.(feito) })
    } else toast(agendamento ? `Atendimento fechado · ${brl(total)}` : `Venda registrada · ${brl(totalProdutos)}`)
    atualizar()
    onClose()
  }

  return (
    <Sheet
      open={open} onClose={onClose}
      title={agendamento ? 'Fechar atendimento' : 'Registrar compra'}
      footer={
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <p className="text-xs text-ink-400">Total a receber</p>
            <p className="font-display text-2xl font-bold gold-text">{brl(total)}</p>
            {rec > 0 && <p className={cn('text-xs font-semibold', rec >= total ? 'text-emerald-300' : 'text-rose-300')}>{rec >= total ? `Troco ${brl(rec - total)}` : `Faltam ${brl(total - rec)}`}</p>}
          </div>
          <Button size="lg" onClick={confirmar} loading={salvando}>
            <Receipt className="h-5 w-5" /> Confirmar
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        {agendamento && (
          <div className="card p-4 space-y-2">
            <div className="flex justify-between text-sm"><span className="text-ink-300">Cliente</span><span className="font-medium">{agendamento.cliente_nome}</span></div>
            {agendamento.servicos.map((s) => (
              <div key={s.id} className="flex justify-between text-sm"><span>{s.nome}</span><span className="tabular-nums">{brl(s.preco)}</span></div>
            ))}
            <div className="flex items-center justify-between text-sm pt-1">
              <span className="text-ink-300">Desconto</span>
              <input className="w-24 rounded-lg bg-ink-800 border border-ink-600 px-2 py-1 text-right outline-none focus:border-gold-500" inputMode="decimal" placeholder="0,00" value={desconto} onChange={(e) => setDesconto(e.target.value)} />
            </div>
          </div>
        )}
        {vendaCliente && (
          <p className="text-sm text-ink-300">Cliente: <b className="text-neutral-100">{vendaCliente.cliente?.nome || 'Venda balcão'}</b></p>
        )}

        <section>
          <div className="flex items-center justify-between mb-2">
            <span className="label !mb-0 flex items-center gap-1.5"><ShoppingBag className="h-3.5 w-3.5" /> O cliente levou algum produto?</span>
          </div>
          <div className="relative mb-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400" />
            <input className="input pl-9 py-2" placeholder="Buscar produto" value={busca} onChange={(e) => setBusca(e.target.value)} />
          </div>
          {disponiveis.length === 0 ? (
            <p className="text-sm text-ink-400 py-2">Nenhum produto com estoque.</p>
          ) : (
            <div className="space-y-1.5 max-h-60 overflow-y-auto">
              {disponiveis.map((p) => (
                <div key={p.id} className={cn('flex items-center justify-between rounded-xl px-3 py-2', itens[p.id] ? 'bg-gold-500/10' : 'bg-ink-800')}>
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{p.nome}</p>
                    <p className="text-xs text-ink-400">{brl(p.preco)} · {p.quantidade} em estoque</p>
                  </div>
                  <Qtd valor={itens[p.id] || 0} max={p.quantidade} onChange={(n) => setItens((s) => ({ ...s, [p.id]: n }))} />
                </div>
              ))}
            </div>
          )}
          {!agendamento ? null : totalProdutos === 0 && (
            <p className="text-xs text-ink-400 mt-2">Se não levou nada, entra no financeiro só o valor do serviço.</p>
          )}
        </section>

        <section>
          <span className="label">Forma de pagamento {formaUsual && <span className="normal-case text-ink-400 font-normal">· costuma pagar no {formaUsual}</span>}</span>
          <div className="flex flex-wrap gap-2">
            {FORMAS.map((f) => (
              <button key={f} className={cn('chip', forma === f && 'chip-on')} onClick={() => setForma(f)}>{f}</button>
            ))}
          </div>
          {forma === 'Dinheiro' && total > 0 && (() => {
            const notas = [Math.ceil(total / 10) * 10, 50, 100, 200].filter((v, i, a) => v > total && a.indexOf(v) === i).slice(0, 3)
            return (
              <div className="mt-3 rounded-xl border border-ink-700 bg-ink-850 p-3 space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-ink-300 shrink-0">Recebi</span>
                  <div className="relative flex-1">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400 text-sm">R$</span>
                    <input inputMode="decimal" className="input !h-10 pl-9" placeholder="0,00" value={recebido} onChange={(e) => setRecebido(e.target.value.replace(/[^\d.,]/g, ''))} />
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {notas.map((v) => <button key={v} className="chip !py-1 text-sm" onClick={() => setRecebido(String(v))}>{brl(v)}</button>)}
                </div>
                {rec > 0 && (
                  rec >= total
                    ? <p className="text-lg font-semibold text-emerald-300">Troco: {brl(rec - total)}</p>
                    : <p className="text-sm text-rose-300">Faltam {brl(total - rec)}</p>
                )}
              </div>
            )
          })()}
        </section>
      </div>
    </Sheet>
  )
}
