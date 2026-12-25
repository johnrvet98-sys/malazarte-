import { useEffect, useState } from 'react'
import { SITE } from '../config/site'
import { SERVICOS_RESERVA } from '../config/servicos'

const URL_BASE = 'https://c--8a02978d-6d60-432e-a001-8485e147f2eb-prod.lovable.cloud'
const CHAVE = 'sb_publishable_pQPDPaIetGxN7kAVqShDKg_gd20Ka5Q'

export type Barbeiro = { id: string; nome: string; cor: string | null; hora_inicio: string; hora_fim: string; dias_folga: number[]; agenda?: boolean; foto?: string | null }
export type Servico = { id: string; barbeiro_id: string; nome: string; preco: number; duracao_min: number; combo: boolean }
export type Vitrine = { barbeiros: Barbeiro[]; servicos: Servico[] }

async function rpc<T>(nome: string, corpo: object): Promise<T> {
  const r = await fetch(`${URL_BASE}/rest/v1/rpc/${nome}`, {
    method: 'POST',
    headers: { apikey: CHAVE, Authorization: `Bearer ${CHAVE}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(corpo),
  })
  if (!r.ok) throw new Error(`Falha ${r.status}`)
  return r.json()
}

let cache: Promise<Vitrine> | null = null
export function carregarVitrine() {
  if (!cache) {
    cache = rpc<Vitrine>('vitrine_publica', {}).then(v => ({
      barbeiros: v.barbeiros ?? [],
      servicos: (v.servicos ?? []).map(s => ({ ...s, preco: Number(s.preco) })),
    }))
    cache.catch(() => { cache = null })
  }
  return cache
}

export function useVitrine() {
  const [v, setV] = useState<Vitrine | null>(null)
  const [erro, setErro] = useState(false)
  useEffect(() => {
    let vivo = true
    carregarVitrine().then(d => vivo && setV(d)).catch(() => vivo && setErro(true))
    return () => { vivo = false }
  }, [])
  return { vitrine: v, erro }
}

export function horariosLivres(barbeiro: string, data: string, duracao: number) {
  return rpc<string[]>('horarios_livres', { p_barbeiro: barbeiro, p_data: data, p_duracao: duracao })
}

export const brl = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: n % 1 ? 2 : 0 })

/** Serviços avulsos agrupados por nome (mesmo serviço em vários barbeiros). */
export function cardapio(servicos: Servico[]) {
  const m = new Map<string, { nome: string; min: number; max: number; durMin: number; durMax: number }>()
  for (const s of servicos.filter(s => !s.combo)) {
    const e = m.get(s.nome)
    if (!e) m.set(s.nome, { nome: s.nome, min: s.preco, max: s.preco, durMin: s.duracao_min, durMax: s.duracao_min })
    else {
      e.min = Math.min(e.min, s.preco); e.max = Math.max(e.max, s.preco)
      e.durMin = Math.min(e.durMin, s.duracao_min); e.durMax = Math.max(e.durMax, s.duracao_min)
    }
  }
  return [...m.values()].sort((a, b) => b.min - a.min)
}

export function combos(servicos: Servico[]) {
  const m = new Map<string, { nome: string; min: number; max: number }>()
  for (const s of servicos.filter(s => s.combo)) {
    const e = m.get(s.nome)
    if (!e) m.set(s.nome, { nome: s.nome, min: s.preco, max: s.preco })
    else { e.min = Math.min(e.min, s.preco); e.max = Math.max(e.max, s.preco) }
  }
  return [...m.values()].sort((a, b) => a.min - b.min)
}

export const preco = (min: number, max: number) => (min === max ? brl(min) : `${brl(min)} a ${brl(max)}`)

const primeiro = (n: string) => n.trim().split(/\s+/)[0].normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/** Equipe e serviços como aparecem no site: só os barbeiros da configuração. */
export function montarSite(v: Vitrine | null): Vitrine {
  const reais = v?.barbeiros ?? []
  const todos = v?.servicos ?? []
  const menu = v ? cardapio(todos) : SERVICOS_RESERVA
  const barbeiros: Barbeiro[] = []
  const servicos: Servico[] = []
  for (const cfg of SITE.barbeiros) {
    const real = reais.find(b => primeiro(b.nome) === primeiro(cfg.nome))
    if (real) {
      barbeiros.push({ ...real, nome: cfg.nome, agenda: true, foto: cfg.foto })
      servicos.push(...todos.filter(s => s.barbeiro_id === real.id))
    } else {
      const id = `site-${primeiro(cfg.nome)}`
      barbeiros.push({ id, nome: cfg.nome, cor: null, hora_inicio: '', hora_fim: '', dias_folga: [], agenda: false, foto: cfg.foto })
      servicos.push(...menu.map(m => ({ id: `${id}-${m.nome}`, barbeiro_id: id, nome: m.nome, preco: m.min, duracao_min: 0, combo: false })))
    }
  }
  return { barbeiros, servicos }
}

/** Vitrine do site: nunca fica vazia; se o sistema não responder, usa a cópia de reserva. */
export function useSite() {
  const { vitrine, erro } = useVitrine()
  return { site: vitrine ? montarSite(vitrine) : erro ? montarSite(null) : null }
}
