import { useEffect, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { useData } from '../hooks/useData'
import type { Cliente, ServicoItem } from '../lib/types'
import { brl } from '../lib/utils'

/** Serviços do último atendimento do cliente (sem combos), com preço e tempo de hoje */
export function useDeSempre(cliente: Cliente | null, ativo: boolean) {
  const { profile } = useAuth()
  const { servicos } = useData()
  const [itens, setItens] = useState<ServicoItem[]>([])
  useEffect(() => {
    setItens([])
    if (!ativo || !cliente || !profile) return
    let vivo = true
    supabase.from('agendamentos').select('servicos').eq('barbeiro_id', profile.id).eq('cliente_id', cliente.id)
      .eq('status', 'concluido').is('pacote_id', null).order('concluido_em', { ascending: false }).limit(1)
      .then(({ data }) => {
        if (!vivo) return
        const ult = ((data?.[0]?.servicos || []) as ServicoItem[])
        const atuais = ult.map((x) => servicos.find((s) => s.ativo && (s.id === x.id || s.nome.toLowerCase() === x.nome.toLowerCase())))
          .filter((s): s is NonNullable<typeof s> => !!s)
          .map((s) => ({ id: s.id, nome: s.nome, preco: Number(s.preco), duracao_min: s.duracao_min }))
        setItens(atuais.length === ult.length ? atuais : [])
      })
    return () => { vivo = false }
  }, [cliente?.id, ativo]) // eslint-disable-line
  return itens
}

export function BotaoDeSempre({ cliente, itens, onUsar }: { cliente: Cliente | null; itens: ServicoItem[]; onUsar: () => void }) {
  if (!cliente || itens.length === 0) return null
  return (
    <button onClick={onUsar} className="w-full flex items-center gap-3 rounded-2xl border border-gold-500/50 bg-gold-500/10 px-4 py-3 text-left hover:bg-gold-500/15">
      <RotateCcw className="h-5 w-5 text-gold-400 shrink-0" />
      <span className="flex-1 min-w-0">
        <span className="block text-xs text-gold-300">O de sempre de {cliente.nome.split(' ')[0]}</span>
        <span className="block font-semibold truncate">{itens.map((x) => x.nome).join(' + ')}</span>
      </span>
      <span className="text-sm text-ink-300 tabular-nums shrink-0">{brl(itens.reduce((t, x) => t + x.preco, 0))}</span>
    </button>
  )
}

/** Quantas vezes o cliente faltou (marcado como "Faltou") nos atendimentos deste barbeiro */
export function useFaltas(cliente: Cliente | null, ativo: boolean) {
  const { profile } = useAuth()
  const [n, setN] = useState(0)
  useEffect(() => {
    setN(0)
    if (!ativo || !cliente || !profile) return
    let vivo = true
    supabase.from('agendamentos').select('id', { count: 'exact', head: true }).eq('barbeiro_id', profile.id).eq('cliente_id', cliente.id).eq('status', 'faltou')
      .then(({ count }) => { if (vivo) setN(count || 0) })
    return () => { vivo = false }
  }, [cliente?.id, ativo]) // eslint-disable-line
  return n
}
