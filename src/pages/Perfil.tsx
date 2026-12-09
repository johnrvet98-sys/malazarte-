import { useEffect, useState } from 'react'
import { LogOut } from 'lucide-react'
import { supabase, erroAmigavel } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { useData } from '../hooks/useData'
import { cn, mascaraTelefone } from '../lib/utils'
import { Avatar, Button, Field, PageHeader, useToast } from '../components/ui'

const CORES = ['#D4AF37', '#E07A5F', '#81B29A', '#5DA9E9', '#B892FF', '#F2CC8F', '#EF476F', '#06D6A0']

export default function Perfil() {
  const { profile, recarregarPerfil, sair, session } = useAuth()
  const { atualizar } = useData()
  const toast = useToast()
  const [f, setF] = useState({ nome: '', telefone: '', cor: '#D4AF37', hora_inicio: '08:00', hora_fim: '20:00' })
  const [salvando, setSalvando] = useState(false)

  useEffect(() => {
    if (profile) setF({ nome: profile.nome, telefone: profile.telefone || '', cor: profile.cor, hora_inicio: profile.hora_inicio.slice(0, 5), hora_fim: profile.hora_fim.slice(0, 5) })
  }, [profile])

  async function salvar() {
    if (!profile) return
    if (f.hora_fim <= f.hora_inicio) return toast('O fim do expediente precisa ser depois do início', 'erro')
    setSalvando(true)
    const { error } = await supabase.from('profiles').update({ ...f, telefone: f.telefone || null }).eq('id', profile.id)
    setSalvando(false)
    if (error) return toast(erroAmigavel(error), 'erro')
    toast('Perfil atualizado'); await recarregarPerfil(); atualizar()
  }

  return (
    <div className="max-w-lg">
      <PageHeader titulo="Meu perfil" sub={session?.user.email} />
      <div className="card p-5 space-y-4">
        <div className="flex items-center gap-4">
          <Avatar nome={f.nome} cor={f.cor} size={56} />
          <div>
            <p className="font-display text-xl font-semibold">{f.nome || '—'}</p>
            <p className="text-sm text-ink-400">{profile?.role === 'admin' ? 'Administrador' : 'Barbeiro'}</p>
          </div>
        </div>
        <Field label="Nome"><input className="input" value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} /></Field>
        <Field label="WhatsApp"><input className="input" inputMode="tel" value={f.telefone} onChange={(e) => setF({ ...f, telefone: mascaraTelefone(e.target.value) })} /></Field>
        <div>
          <span className="label">Minha cor na agenda</span>
          <div className="flex flex-wrap gap-2.5">
            {CORES.map((c) => (
              <button key={c} onClick={() => setF({ ...f, cor: c })} className={cn('h-9 w-9 rounded-full ring-offset-2 ring-offset-ink-850 transition', f.cor === c && 'ring-2 ring-white')} style={{ background: c }} aria-label={c} />
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Começo do expediente"><input type="time" className="input" value={f.hora_inicio} onChange={(e) => setF({ ...f, hora_inicio: e.target.value })} /></Field>
          <Field label="Fim do expediente"><input type="time" className="input" value={f.hora_fim} onChange={(e) => setF({ ...f, hora_fim: e.target.value })} /></Field>
        </div>
        <Button className="w-full" size="lg" onClick={salvar} loading={salvando}>Salvar</Button>
      </div>
      <Button variant="ghost" className="mt-4 text-rose-300" onClick={sair}><LogOut className="h-4 w-4" /> Sair da conta</Button>
    </div>
  )
}
