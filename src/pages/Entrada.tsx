import { useState } from 'react'
import { Hourglass, LogOut, Database } from 'lucide-react'
import { supabase, erroAmigavel } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { mascaraTelefone } from '../lib/utils'
import { Button, Field, useToast } from '../components/ui'

function Moldura({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-full flex items-center justify-center p-5">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-7">
          <img src="/logo-320.webp" alt="Malazarte Barbearia" className="h-32 w-32 rounded-full shadow-gold" />
        </div>
        {children}
      </div>
    </div>
  )
}

export function Login() {
  const toast = useToast()
  const [modo, setModo] = useState<'entrar' | 'cadastrar'>('entrar')
  const [nome, setNome] = useState('')
  const [telefone, setTelefone] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [carregando, setCarregando] = useState(false)

  async function enviar(e: React.FormEvent) {
    e.preventDefault()
    setCarregando(true)
    const { error, data } = modo === 'entrar'
      ? await supabase.auth.signInWithPassword({ email, password: senha })
      : await supabase.auth.signUp({ email, password: senha, options: { data: { nome, telefone } } })
    setCarregando(false)
    if (error) return toast(erroAmigavel(error), 'erro')
    if (modo === 'cadastrar' && !data.session) toast('Cadastro feito! Confirme no seu e-mail e depois entre.')
  }

  return (
    <Moldura>
      <form onSubmit={enviar} className="card p-6 space-y-4">
        <div className="text-center">
          <h1 className="font-display text-2xl font-bold">{modo === 'entrar' ? 'Bem-vindo de volta' : 'Criar conta'}</h1>
          <p className="text-sm text-ink-300 mt-1">{modo === 'entrar' ? 'Acesse sua agenda' : 'O admin vai aprovar seu acesso'}</p>
        </div>
        {modo === 'cadastrar' && (
          <>
            <Field label="Seu nome"><input className="input" required value={nome} onChange={(e) => setNome(e.target.value)} /></Field>
            <Field label="WhatsApp"><input className="input" inputMode="tel" value={telefone} onChange={(e) => setTelefone(mascaraTelefone(e.target.value))} /></Field>
          </>
        )}
        <Field label="E-mail"><input className="input" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label="Senha"><input className="input" type="password" required minLength={6} autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'} value={senha} onChange={(e) => setSenha(e.target.value)} /></Field>
        <Button type="submit" size="lg" className="w-full" loading={carregando}>
          {modo === 'entrar' ? 'Entrar' : 'Cadastrar'}
        </Button>
        <button type="button" className="w-full text-sm text-ink-300 hover:text-gold-300" onClick={() => setModo(modo === 'entrar' ? 'cadastrar' : 'entrar')}>
          {modo === 'entrar' ? 'Sou barbeiro novo — criar conta' : 'Já tenho conta — entrar'}
        </button>
      </form>
    </Moldura>
  )
}

export function Pendente() {
  const { profile, sair, recarregarPerfil } = useAuth()
  const recusado = profile?.status === 'recusado'
  return (
    <Moldura>
      <div className="card p-6 text-center space-y-3">
        <div className="mx-auto h-12 w-12 rounded-2xl bg-gold-500/10 text-gold-400 grid place-items-center"><Hourglass className="h-6 w-6" /></div>
        <h1 className="font-display text-xl font-bold">{recusado ? 'Acesso não liberado' : 'Aguardando aprovação'}</h1>
        <p className="text-sm text-ink-300">
          {recusado
            ? 'O administrador da Malazarte não liberou este cadastro. Fale com ele.'
            : `Olá, ${profile?.nome?.split(' ')[0] || 'barbeiro'}! Seu cadastro foi enviado. Assim que o administrador aprovar, sua agenda libera aqui.`}
        </p>
        <div className="flex gap-2 pt-2">
          <Button variant="soft" className="flex-1" onClick={recarregarPerfil}>Verificar de novo</Button>
          <Button variant="ghost" onClick={sair}><LogOut className="h-4 w-4" /> Sair</Button>
        </div>
      </div>
    </Moldura>
  )
}

export function Configurar() {
  return (
    <Moldura>
      <div className="card p-6 space-y-3 text-sm">
        <div className="flex items-center gap-2 text-gold-300 font-semibold"><Database className="h-5 w-5" /> Falta conectar o banco de dados</div>
        <p className="text-ink-300">Crie o arquivo <code className="text-gold-300">.env</code> (ou as variáveis de ambiente na hospedagem) com:</p>
        <pre className="bg-ink-950 rounded-xl p-3 text-xs overflow-x-auto">VITE_SUPABASE_URL=...{'\n'}VITE_SUPABASE_PUBLISHABLE_KEY=...</pre>
        <p className="text-ink-300">Depois rode o arquivo <code className="text-gold-300">supabase/migrations/…malazarte.sql</code> no SQL Editor do Supabase. Instruções completas no README.</p>
      </div>
    </Moldura>
  )
}
