import { createContext, useContext, useState, type ReactNode } from 'react'
import { MessageCircle, Pencil, Receipt, UserX, XCircle, CheckCheck, RotateCcw, Clock, BellRing, Play, Timer, CalendarPlus } from 'lucide-react'
import { supabase, erroAmigavel } from '../lib/supabase'
import { useData } from '../hooks/useData'
import { useWhatsApp } from '../hooks/useWhatsApp'
import type { Agendamento, Cliente, StatusAg } from '../lib/types'
import { brl, cn, duracaoTexto, emAberto, fmt, hora, minutosEntre, STATUS, totalAgendamento } from '../lib/utils'
import AgendamentoForm, { type NovoOpts } from './AgendamentoForm'
import Comanda from './Comanda'
import Chegada from './Chegada'
import ComboVenda, { type ComboOpts } from './ComboVenda'
import { Button, Sheet, useToast } from './ui'

interface Acoes {
  novo: (o?: NovoOpts) => void
  abrir: (a: Agendamento) => void
  vender: (cliente: Cliente | null) => void
  fechar: (a: Agendamento) => void
  chegada: () => void
  combo: (o?: ComboOpts) => void
  comecar: (a: Agendamento) => Promise<void>
}
const Ctx = createContext<Acoes>(null as unknown as Acoes)
export const useAcoes = () => useContext(Ctx)

export function AcoesProvider({ children }: { children: ReactNode }) {
  const [novoOpts, setNovoOpts] = useState<NovoOpts | null>(null)
  const [detalhe, setDetalhe] = useState<Agendamento | null>(null)
  const [comanda, setComanda] = useState<Agendamento | null>(null)
  const [venda, setVenda] = useState<{ cliente: Cliente | null } | null>(null)
  const [chegada, setChegada] = useState(false)
  const [combo, setCombo] = useState<ComboOpts | null>(null)
  const { atualizar } = useData()
  const toast = useToast()

  const acoes: Acoes = {
    novo: (o) => setNovoOpts(o || {}),
    abrir: setDetalhe,
    vender: (cliente) => setVenda({ cliente }),
    fechar: setComanda,
    chegada: () => setChegada(true),
    combo: (o) => setCombo(o || {}),
    comecar: async (a) => {
      const { error } = await supabase.from('agendamentos')
        .update({ status: 'atendendo', iniciado_em: new Date().toISOString() }).eq('id', a.id)
      if (error) return toast(erroAmigavel(error), 'erro')
      toast(`${a.cliente_nome} na cadeira — cronômetro ligado`)
      atualizar()
    },
  }

  return (
    <Ctx.Provider value={acoes}>
      {children}
      <AgendamentoForm opts={novoOpts} onClose={() => setNovoOpts(null)} />
      <Detalhe
        ag={detalhe}
        onClose={() => setDetalhe(null)}
        onEditar={(a) => { setDetalhe(null); setNovoOpts({ editar: a }) }}
        onFechar={(a) => { setDetalhe(null); setComanda(a) }}
        onComecar={async (a) => { setDetalhe(null); await acoes.comecar(a) }}
        onProximo={(c, inicio) => { setDetalhe(null); setNovoOpts({ cliente: c, inicio }) }}
      />
      <Chegada open={chegada} onClose={() => setChegada(false)} />
      <ComboVenda opts={combo} onClose={() => setCombo(null)} />
      <Comanda agendamento={comanda} vendaCliente={venda} onClose={() => { setComanda(null); setVenda(null) }} onConcluido={(a) => setDetalhe(a)} />
    </Ctx.Provider>
  )
}

function Detalhe({ ag, onClose, onEditar, onFechar, onComecar, onProximo }: {
  ag: Agendamento | null; onClose: () => void; onEditar: (a: Agendamento) => void; onFechar: (a: Agendamento) => void
  onComecar: (a: Agendamento) => void; onProximo: (c: Cliente, inicio: Date) => void
}) {
  const { clientes, atualizar } = useData()
  const toast = useToast()
  const [ocupado, setOcupado] = useState(false)
  const wa = useWhatsApp()
  if (!ag) return <Sheet open={false} onClose={onClose}>{null}</Sheet>

  const cli = clientes.find((c) => c.id === ag.cliente_id)
  const st = STATUS[ag.status]
  const aberto = emAberto(ag.status)
  const marcado = ag.status === 'agendado' || ag.status === 'confirmado'
  const chegou = ag.ordem_chegada
  const msg = `Olá ${ag.cliente_nome.split(' ')[0]}! Passando para confirmar seu horário na *Malazarte Barbearia* ${fmt(ag.inicio, "EEEE, dd/MM 'às' HH:mm")} (${ag.servico_nome}). Podemos confirmar? 💈`

  async function mudar(status: StatusAg) {
    setOcupado(true)
    const { error } = await supabase.from('agendamentos').update({ status }).eq('id', ag!.id)
    setOcupado(false)
    if (error) return toast(erroAmigavel(error), 'erro')
    toast(`Marcado como ${STATUS[status].label.toLowerCase()}`)
    atualizar(); onClose()
  }
  async function reabrir() {
    setOcupado(true)
    const { error } = await supabase.rpc('reabrir_atendimento', { p_agendamento: ag!.id })
    setOcupado(false)
    if (error) return toast(erroAmigavel(error), 'erro')
    toast('Atendimento reaberto e produtos devolvidos ao estoque')
    atualizar(); onClose()
  }

  return (
    <Sheet open onClose={onClose} title={ag.cliente_nome}>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className={cn('text-xs font-medium px-2.5 py-1 rounded-full border', st.cor)}>{st.label}</span>
          <span className="text-sm text-ink-300 flex items-center gap-1.5">
            <Clock className="h-4 w-4" /> {fmt(ag.inicio, "EEE, dd 'de' MMM")} · {chegou ? `chegou às ${hora(ag.inicio)}` : `${hora(ag.inicio)}–${hora(ag.fim)}`}
          </span>
        </div>
        <div className="card p-4 space-y-2">
          {ag.servicos.map((s) => (
            <div key={s.id} className="flex justify-between text-sm"><span>{s.nome}</span><span className="tabular-nums">{brl(s.preco)}</span></div>
          ))}
          {Number(ag.desconto) > 0 && <div className="flex justify-between text-sm text-ink-300"><span>Desconto</span><span>-{brl(ag.desconto)}</span></div>}
          <div className="flex justify-between border-t border-ink-700 pt-2 font-semibold">
            <span>Serviço</span><span className="gold-text">{brl(totalAgendamento(ag))}</span>
          </div>
          {ag.forma_pagamento && <p className="text-xs text-ink-400">Pago no {ag.forma_pagamento}</p>}
        </div>
        {(ag.lembrete_enviado_em || ag.confirmado_whatsapp_em) && (
          <div className="flex flex-wrap gap-2 text-xs">
            {ag.lembrete_enviado_em && <span className="inline-flex items-center gap-1 text-ink-300"><BellRing className="h-3.5 w-3.5 text-gold-400" /> Lembrete enviado {fmt(ag.lembrete_enviado_em, "dd/MM 'às' HH:mm")}</span>}
            {ag.confirmado_whatsapp_em && <span className="inline-flex items-center gap-1 text-emerald-300"><CheckCheck className="h-3.5 w-3.5" /> Cliente confirmou pelo WhatsApp</span>}
          </div>
        )}
        {chegou && (
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-300">
            <span>Chegada nº <b className="text-neutral-100">{ag.numero_chegada}</b></span>
            {ag.iniciado_em && <span>Esperou {duracaoTexto(minutosEntre(ag.inicio, ag.iniciado_em))}</span>}
            {ag.status === 'atendendo' && ag.iniciado_em && <span className="text-orange-300 inline-flex items-center gap-1"><Timer className="h-4 w-4" /> Na cadeira há {duracaoTexto(minutosEntre(ag.iniciado_em, new Date()))}</span>}
            {ag.status === 'concluido' && <span className="text-emerald-300 inline-flex items-center gap-1"><Timer className="h-4 w-4" /> Levou {duracaoTexto(minutosEntre(ag.iniciado_em || ag.inicio, ag.fim))}</span>}
          </div>
        )}
        {ag.observacoes && <p className="text-sm text-ink-300 italic">“{ag.observacoes}”</p>}

        {ag.status === 'aguardando' && (
          <Button className="w-full" size="lg" variant="outline" onClick={() => onComecar(ag)}>
            <Play className="h-5 w-5" /> Começar atendimento
          </Button>
        )}
        {aberto && (
          <Button className="w-full" size="lg" onClick={() => onFechar(ag)}>
            <Receipt className="h-5 w-5" /> {ag.pacote_id ? 'Confirmar corte do combo' : chegou ? 'Finalizar e receber' : 'Fechar atendimento'}
          </Button>
        )}
        <div className="grid grid-cols-2 gap-2">
          {cli?.telefone && marcado && (
            <button onClick={() => wa.mandar(cli.telefone, msg)} className="col-span-2 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[15px]">
              <MessageCircle className="h-4 w-4" /> {wa.status === 'conectado' ? 'Enviar confirmação pelo WhatsApp' : 'Confirmar pelo WhatsApp'}
            </button>
          )}
          {ag.status === 'agendado' && (
            <Button variant="outline" onClick={() => mudar('confirmado')} loading={ocupado}><CheckCheck className="h-4 w-4" /> Confirmado</Button>
          )}
          {marcado && <Button variant="outline" onClick={() => onEditar(ag)}><Pencil className="h-4 w-4" /> Editar</Button>}
          {marcado && <Button variant="danger" onClick={() => mudar('faltou')} loading={ocupado}><UserX className="h-4 w-4" /> Faltou</Button>}
          {aberto && <Button variant="danger" className={cn(chegou && 'col-span-2')} onClick={() => mudar('cancelado')} loading={ocupado}><XCircle className="h-4 w-4" /> {chegou ? 'Desistiu / foi embora' : 'Cancelar'}</Button>}
          {ag.status === 'concluido' && cli && !ag.pacote_id && (
            <div className="col-span-2 rounded-xl border border-gold-500/30 bg-gold-500/5 p-3">
              <p className="text-sm font-medium flex items-center gap-1.5"><CalendarPlus className="h-4 w-4 text-gold-400" /> Já deixar o próximo marcado?</p>
              <div className="flex gap-2 mt-2">
                {[2, 3, 4].map((sem) => {
                  const d = new Date(ag.inicio); d.setDate(d.getDate() + sem * 7)
                  return <button key={sem} onClick={() => onProximo(cli, d)} className="flex-1 rounded-xl border border-ink-600 bg-ink-800 py-2 text-center hover:border-gold-500/60"><span className="block text-sm font-semibold">{sem} sem.</span><span className="block text-[11px] text-ink-400">{fmt(d, 'EEE dd/MM')}</span></button>
                })}
              </div>
            </div>
          )}
          {ag.status === 'concluido' && (
            <Button variant="outline" className="col-span-2" onClick={reabrir} loading={ocupado}><RotateCcw className="h-4 w-4" /> Reabrir atendimento</Button>
          )}
          {(ag.status === 'faltou' || ag.status === 'cancelado') && (
            <Button variant="outline" className="col-span-2" onClick={() => mudar(chegou ? 'aguardando' : 'agendado')} loading={ocupado}><RotateCcw className="h-4 w-4" /> {chegou ? 'Voltar para a fila' : 'Voltar para agendado'}</Button>
          )}
        </div>
      </div>
    </Sheet>
  )
}
