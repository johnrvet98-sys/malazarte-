import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import type { StatusAg } from './types'

export const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

export const brl = (n: number | string | null | undefined) =>
  Number(n || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

export const fmt = (d: Date | string, f: string) =>
  format(typeof d === 'string' ? new Date(d) : d, f, { locale: ptBR })

export const hora = (d: Date | string) => fmt(d, 'HH:mm')

export const iniciais = (nome: string) =>
  nome.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('') || '?'

export const soDigitos = (s: string | null | undefined) => (s || '').replace(/\D/g, '')

export function waLink(telefone: string | null | undefined, mensagem: string) {
  let d = soDigitos(telefone)
  if (!d) return null
  if (d.length <= 11) d = '55' + d
  return `https://wa.me/${d}?text=${encodeURIComponent(mensagem)}`
}

export function mascaraTelefone(v: string) {
  const d = soDigitos(v).slice(0, 11)
  if (d.length <= 2) return d
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
}

/** "08:30:00" -> minutos desde 00:00 */
export const minutosDe = (t: string) => {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + (m || 0)
}

export const STATUS: Record<StatusAg, { label: string; cor: string; dot: string }> = {
  agendado: { label: 'Agendado', cor: 'text-sky-300 bg-sky-500/10 border-sky-500/30', dot: 'bg-sky-400' },
  confirmado: { label: 'Confirmado', cor: 'text-gold-300 bg-gold-500/10 border-gold-500/30', dot: 'bg-gold-400' },
  aguardando: { label: 'Na fila', cor: 'text-violet-300 bg-violet-500/10 border-violet-500/30', dot: 'bg-violet-400' },
  atendendo: { label: 'Na cadeira', cor: 'text-orange-300 bg-orange-500/10 border-orange-500/30', dot: 'bg-orange-400' },
  concluido: { label: 'Concluído', cor: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30', dot: 'bg-emerald-400' },
  cancelado: { label: 'Cancelado', cor: 'text-ink-300 bg-ink-700 border-ink-600', dot: 'bg-ink-400' },
  faltou: { label: 'Faltou', cor: 'text-rose-300 bg-rose-500/10 border-rose-500/30', dot: 'bg-rose-400' },
}

/** Atendimentos ainda em aberto (a receber) */
export const ABERTOS: StatusAg[] = ['agendado', 'confirmado', 'aguardando', 'atendendo']
export const emAberto = (s: StatusAg) => ABERTOS.includes(s)

/** minutos entre duas datas */
export const minutosEntre = (a: Date | string, b: Date | string) => Math.max(0, Math.round((new Date(b).getTime() - new Date(a).getTime()) / 60000))
export const duracaoTexto = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`)

export const FORMAS = ['Pix', 'Dinheiro', 'Débito', 'Crédito'] as const

export const totalAgendamento = (a: { valor_servico: number; desconto: number }) =>
  Number(a.valor_servico || 0) - Number(a.desconto || 0)

export function saudacao() {
  const h = new Date().getHours()
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'
}

export function baixarCSV(nome: string, linhas: (string | number)[][]) {
  const csv = linhas
    .map((l) => l.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';'))
    .join('\n')
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = nome
  a.click()
  URL.revokeObjectURL(a.href)
}

/** O barbeiro folga nesse dia da semana? */
export const ehFolga = (p: { dias_folga?: number[] | null } | null | undefined, d: Date) => !!p?.dias_folga?.includes(d.getDay())
