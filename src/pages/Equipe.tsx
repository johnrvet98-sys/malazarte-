import { useEffect, useState } from 'react'
import { Check, X, ShieldCheck, UserCheck, Crown, Copy } from 'lucide-react'
import { supabase, erroAmigavel } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { useData } from '../hooks/useData'
import type { Profile } from '../lib/types'
import { fmt } from '../lib/utils'
import { Avatar, Button, Carregando, PageHeader, Vazio, useToast } from '../components/ui'

export default function Equipe() {
  const { profile } = useAuth()
  const { versao, atualizar } = useData()
  const toast = useToast()
  const [todos, setTodos] = useState<Profile[] | null>(null)

  useEffect(() => {
    supabase.from('profiles').select('*').order('created_at').then(({ data }) => setTodos((data || []) as Profile[]))
  }, [versao])

  async function copiar(p: Profile) {
    if (!confirm(`Copiar seus serviços e combos (com preço e tempo) para ${p.nome}? Só entra o que ele ainda não tem; nada dele é apagado ou mudado.`)) return
    const { data, error } = await supabase.rpc('copiar_servicos', { p_destino: p.id })
    if (error) return toast(erroAmigavel(error), 'erro')
    toast(data ? `${data} ${data === 1 ? 'serviço copiado' : 'serviços copiados'} para ${p.nome.split(' ')[0]}` : `${p.nome.split(' ')[0]} já tem todos os seus serviços`)
  }

  async function mudar(p: Profile, dados: Partial<Profile>, msg: string) {
    const { error } = await supabase.from('profiles').update(dados).eq('id', p.id)
    if (error) return toast(erroAmigavel(error), 'erro')
    toast(msg); atualizar()
  }

  if (!todos) return <Carregando />
  const pendentes = todos.filter((p) => p.status === 'pendente')
  const ativos = todos.filter((p) => p.status === 'aprovado')
  const recusados = todos.filter((p) => p.status === 'recusado')

  return (
    <div className="space-y-6">
      <PageHeader titulo="Equipe" sub="Aprove quem pode usar o app da Malazarte" />

      <section>
        <p className="label">Aguardando aprovação ({pendentes.length})</p>
        {pendentes.length === 0 ? (
          <Vazio icon={<UserCheck />} titulo="Ninguém esperando" texto="Quando um barbeiro criar conta, ele aparece aqui para você liberar." />
        ) : (
          <div className="space-y-2">
            {pendentes.map((p) => (
              <div key={p.id} className="card border-gold-500/40 p-4 flex flex-wrap items-center gap-3">
                <Avatar nome={p.nome} cor={p.cor} size={42} />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold">{p.nome}</p>
                  <p className="text-xs text-ink-400">{p.telefone || 'sem telefone'} · pediu em {fmt(p.created_at, 'dd/MM HH:mm')}</p>
                </div>
                <div className="flex gap-2 w-full sm:w-auto [&>*]:flex-1 [&>*]:whitespace-nowrap sm:[&>*]:flex-none">
                  <Button variant="danger" size="sm" onClick={() => mudar(p, { status: 'recusado' }, 'Cadastro recusado')}><X className="h-4 w-4" /> Recusar</Button>
                  <Button size="sm" onClick={() => mudar(p, { status: 'aprovado' }, `${p.nome} aprovado!`)}><Check className="h-4 w-4" /> Aprovar</Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <p className="label">Equipe ativa ({ativos.length})</p>
        <div className="card divide-y divide-ink-700">
          {ativos.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <Avatar nome={p.nome} cor={p.cor} />
              <div className="flex-1 min-w-0">
                <p className="font-medium flex items-center gap-1.5">
                  {p.nome} {p.role === 'admin' && <Crown className="h-4 w-4 text-gold-400" />}
                  {p.id === profile?.id && <span className="text-xs text-ink-400">(você)</span>}
                </p>
                <p className="text-xs text-ink-400">{p.role === 'admin' ? 'Administrador' : 'Barbeiro'} · {p.hora_inicio.slice(0, 5)}–{p.hora_fim.slice(0, 5)}</p>
                {p.id !== profile?.id && (
                  <button onClick={() => copiar(p)} className="mt-1 text-xs text-gold-300 inline-flex items-center gap-1 hover:underline">
                    <Copy className="h-3 w-3" /> Copiar minha tabela de serviços para {p.nome.split(' ')[0]}
                  </button>
                )}
              </div>
              {p.id !== profile?.id && (
                <div className="flex gap-2 w-full sm:w-auto pl-[52px] sm:pl-0 [&>*]:flex-1 [&>*]:whitespace-nowrap sm:[&>*]:flex-none">
                  <Button size="sm" variant="soft" onClick={() => mudar(p, { role: p.role === 'admin' ? 'barbeiro' : 'admin' }, 'Cargo atualizado')}>
                    <ShieldCheck className="h-4 w-4" /> {p.role === 'admin' ? 'Tirar admin' : 'Tornar admin'}
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => confirm(`Bloquear o acesso de ${p.nome}?`) && mudar(p, { status: 'recusado' }, 'Acesso bloqueado')}>Bloquear</Button>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {recusados.length > 0 && (
        <section>
          <p className="label">Bloqueados / recusados</p>
          <div className="card divide-y divide-ink-700">
            {recusados.map((p) => (
              <div key={p.id} className="flex items-center gap-3 px-4 py-3 opacity-70">
                <Avatar nome={p.nome} cor="#444" />
                <p className="flex-1 text-sm">{p.nome}</p>
                <Button size="sm" variant="outline" onClick={() => mudar(p, { status: 'aprovado' }, 'Acesso liberado')}>Liberar</Button>
              </div>
            ))}
          </div>
        </section>
      )}
      <p className="text-xs text-ink-400">Por privacidade, o financeiro de cada barbeiro é visível só para ele mesmo — inclusive para o admin.</p>
    </div>
  )
}
