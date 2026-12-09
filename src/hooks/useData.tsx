import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { supabase } from '../lib/supabase'
import type { Cliente, Produto, Profile, Servico } from '../lib/types'
import { useAuth } from './useAuth'

/**
 * Dados "de base" usados em várias telas (equipe, meus serviços, meus clientes, estoque)
 * + um contador `versao` que as telas observam para recarregar depois de salvar algo.
 */
interface DataCtx {
  versao: number
  atualizar: () => void
  equipe: Profile[]
  servicos: Servico[]
  clientes: Cliente[]
  produtos: Produto[]
}

const Ctx = createContext<DataCtx>(null as unknown as DataCtx)

export function DataProvider({ children }: { children: ReactNode }) {
  const { profile } = useAuth()
  const [versao, setVersao] = useState(0)
  const [equipe, setEquipe] = useState<Profile[]>([])
  const [servicos, setServicos] = useState<Servico[]>([])
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [produtos, setProdutos] = useState<Produto[]>([])

  const atualizar = useCallback(() => setVersao((v) => v + 1), [])

  useEffect(() => {
    if (profile?.status !== 'aprovado') return
    const uid = profile.id
    Promise.all([
      supabase.from('profiles').select('*').eq('status', 'aprovado').order('created_at'),
      supabase.from('servicos').select('*').eq('barbeiro_id', uid).order('nome'),
      supabase.from('clientes').select('*').eq('barbeiro_id', uid).order('nome'),
      supabase.from('produtos').select('*').order('nome'),
    ]).then(([e, s, c, p]) => {
      const eq = (e.data || []) as Profile[]
      // eu primeiro
      eq.sort((a, b) => (a.id === uid ? -1 : b.id === uid ? 1 : 0))
      setEquipe(eq)
      setServicos((s.data || []) as Servico[])
      setClientes((c.data || []) as Cliente[])
      setProdutos((p.data || []) as Produto[])
    })
  }, [profile?.id, profile?.status, versao])

  return (
    <Ctx.Provider value={{ versao, atualizar, equipe, servicos, clientes, produtos }}>
      {children}
    </Ctx.Provider>
  )
}

export const useData = () => useContext(Ctx)
