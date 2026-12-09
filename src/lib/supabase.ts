import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY) as string | undefined

export const supabaseConfigurado = Boolean(url && key)

export const supabase = createClient(url || 'http://localhost:54321', key || 'chave-ausente', {
  auth: { persistSession: true, autoRefreshToken: true },
})

/** Traduz erros do banco para mensagens amigáveis */
export function erroAmigavel(err: unknown): string {
  const msg = (err as { message?: string })?.message || String(err)
  if (msg.includes('sem_conflito')) return 'Esse horário já está ocupado na sua agenda.'
  if (msg.includes('Invalid login credentials')) return 'E-mail ou senha incorretos.'
  if (msg.includes('User already registered')) return 'Este e-mail já tem cadastro.'
  if (/known to be weak|pwned|leaked|weak_password|easy to guess/i.test(msg))
    return 'Essa senha aparece em listas de senhas vazadas e foi recusada por segurança. Use outra, misturando letras maiúsculas, números e um símbolo (ex.: Passaro#2026).'
  if (msg.includes('Password should')) return 'A senha é fraca: use pelo menos 6 caracteres, misturando letras e números.'
  if (msg.includes('Email not confirmed')) return 'Confirme seu e-mail antes de entrar.'
  return msg
}
