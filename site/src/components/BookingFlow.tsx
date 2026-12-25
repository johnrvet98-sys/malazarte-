import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { X, ArrowLeft, ArrowUpRight, Check, Clock, Loader2, CalendarX } from 'lucide-react'
import { useSite, horariosLivres, brl, Servico } from '../lib/dados'
import { ouvirAgenda } from '../lib/agendar'
import { pararScroll } from '../lib/motion'
import { SITE, waUrl } from '../config/site'

const PASSOS = ['Serviço', 'Barbeiro', 'Data', 'Horário', 'Seus dados', 'Confirmar']
const PERIODOS = ['Manhã', 'Tarde', 'Noite']
const SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

function hojeSP() {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
  const [y, m, d] = p.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}
const iso = (d: Date) => d.toISOString().slice(0, 10)
const rotuloData = (d: Date) => `${SEMANA[d.getUTCDay()]}, ${d.getUTCDate()} de ${MESES[d.getUTCMonth()]}`
const mascara = (v: string) => {
  const n = v.replace(/\D/g, '').slice(0, 11)
  if (n.length <= 2) return n
  if (n.length <= 7) return `(${n.slice(0, 2)}) ${n.slice(2)}`
  return `(${n.slice(0, 2)}) ${n.slice(2, 7)}-${n.slice(7)}`
}
const guardar = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* sem armazenamento */ } }
const ler = (k: string) => { try { return localStorage.getItem(k) || '' } catch { return '' } }

export default function BookingFlow() {
  const { site: vitrine } = useSite()
  const erro = false
  const [aberto, setAberto] = useState(false)
  const [passo, setPasso] = useState(0)
  const [servNome, setServNome] = useState<string | null>(null)
  const [barbId, setBarbId] = useState<string | null>(null)
  const [fixoBarb, setFixoBarb] = useState(false)
  const [data, setData] = useState<Date | null>(null)
  const [hora, setHora] = useState<string | null>(null)
  const [livres, setLivres] = useState<string[] | null>(null)
  const [carregando, setCarregando] = useState(false)
  const [falha, setFalha] = useState(false)
  const [nome, setNome] = useState('')
  const [tel, setTel] = useState('')
  const [enviado, setEnviado] = useState(false)
  const [aviso, setAviso] = useState('')
  const painel = useRef<HTMLDivElement>(null)
  const voltarFoco = useRef<HTMLElement | null>(null)

  // abrir pelo evento global
  useEffect(() => ouvirAgenda(p => {
    voltarFoco.current = document.activeElement as HTMLElement
    setEnviado(false); setAviso(''); setHora(null); setData(null); setLivres(null)
    setNome(ler('mz_nome')); setTel(ler('mz_tel'))
    setServNome(p.servico ?? null)
    setBarbId(p.barbeiro ?? null)
    setFixoBarb(!!p.barbeiro)
    setPasso(p.servico ? 1 : 0)
    setAberto(true)
  }), [])

  useEffect(() => {
    pararScroll(aberto)
    if (!aberto) { voltarFoco.current?.focus?.(); return }
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAberto(false)
      if (e.key === 'Tab' && painel.current) {
        const f = painel.current.querySelectorAll<HTMLElement>('button:not([disabled]), input, a[href]')
        if (!f.length) return
        const a = f[0], z = f[f.length - 1]
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus() }
        else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus() }
      }
    }
    window.addEventListener('keydown', k)
    setTimeout(() => painel.current?.querySelector<HTMLElement>('[data-autofocus], button')?.focus(), 350)
    return () => window.removeEventListener('keydown', k)
  }, [aberto])

  const servicos = vitrine?.servicos.filter(s => !s.combo) ?? []
  const nomesServ = useMemo(() => {
    const base = fixoBarb && barbId ? servicos.filter(s => s.barbeiro_id === barbId) : servicos
    const m = new Map<string, { nome: string; min: number; max: number }>()
    base.forEach(s => { const e = m.get(s.nome); if (!e) m.set(s.nome, { nome: s.nome, min: s.preco, max: s.preco }); else { e.min = Math.min(e.min, s.preco); e.max = Math.max(e.max, s.preco) } })
    return [...m.values()].sort((a, b) => b.min - a.min)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vitrine, fixoBarb, barbId])
  const opcoesBarb = vitrine ? vitrine.barbeiros.map(b => ({ b, s: servicos.find(s => s.barbeiro_id === b.id && s.nome === servNome) })).filter(x => x.s) as { b: (typeof vitrine.barbeiros)[0]; s: Servico }[] : []
  const barb = vitrine?.barbeiros.find(b => b.id === barbId) ?? null
  const serv = servicos.find(s => s.barbeiro_id === barbId && s.nome === servNome) ?? null

  const dias = useMemo(() => {
    const h = hojeSP()
    return Array.from({ length: 21 }, (_, i) => new Date(h.getTime() + i * 86400000))
  }, [aberto])

  // buscar horários livres
  useEffect(() => {
    if (!data || !barb || !serv || !barb.agenda) return
    let vivo = true
    setCarregando(true); setFalha(false); setLivres(null)
    horariosLivres(barb.id, iso(data), serv.duracao_min)
      .then(l => vivo && setLivres(l))
      .catch(() => vivo && setFalha(true))
      .finally(() => vivo && setCarregando(false))
    return () => { vivo = false }
  }, [data, barb?.id, serv?.id])

  const escolherServ = (n: string) => {
    setServNome(n); setHora(null); setData(null)
    if (fixoBarb && barbId) { setPasso(2); return }
    const op = servicos.filter(s => s.nome === n)
    if (op.length === 1) { setBarbId(op[0].barbeiro_id); setPasso(2) } else { setBarbId(null); setPasso(1) }
  }
  // preset de serviço com um barbeiro só
  useEffect(() => {
    if (aberto && passo === 1 && servNome && opcoesBarb.length === 1 && !barbId) { setBarbId(opcoesBarb[0].b.id) }
    if (aberto && passo === 1 && fixoBarb && barbId && servNome) setPasso(2)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto, passo, servNome, vitrine])

  const voltar = () => {
    if (passo === 2 && (fixoBarb || opcoesBarb.length === 1)) { setPasso(0); return }
    setPasso(p => Math.max(0, p - 1))
  }

  const telOk = tel.replace(/\D/g, '').length >= 10
  const nomeOk = nome.trim().length >= 2

  const enviar = async () => {
    if (!barb || !serv || !data || !hora) return
    setAviso('')
    // abre a aba já no toque (evita bloqueio de pop-up) e só depois confere a agenda
    const aba = window.open('about:blank', '_blank')
    if (barb.agenda) try {
      const ainda = await horariosLivres(barb.id, iso(data), serv.duracao_min)
      if (!ainda.includes(hora)) { aba?.close(); setAviso('Esse horário acabou de ser ocupado. Escolha outro, por favor.'); setLivres(ainda); setHora(null); setPasso(3); return }
    } catch { /* sem internet: segue, a equipe confirma */ }
    guardar('mz_nome', nome.trim()); guardar('mz_tel', tel)
    const msg = [
      `Olá! Quero agendar pela página da Malazarte:`,
      ``,
      `Serviço: ${serv.nome} (${brl(serv.preco)})`,
      `Barbeiro: ${barb.nome}`,
      `Dia: ${rotuloData(data)}`,
      barb.agenda ? `Horário: ${hora}` : `Período preferido: ${hora} (o barbeiro confirma o horário)`,
      ``,
      `Nome: ${nome.trim()}`,
      `Telefone: ${tel}`,
      ``,
      `Pode confirmar?`,
    ].join('\n')
    if (aba) { try { aba.opener = null } catch { /* */ } aba.location.href = waUrl(msg) } else window.location.href = waUrl(msg)
    setEnviado(true)
  }

  const titulo = enviado ? 'Pedido enviado' : PASSOS[passo]

  return (
    <AnimatePresence>
      {aberto && (
        <motion.div className="fixed inset-0 z-[80]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
          <button className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setAberto(false)} aria-label="Fechar agendamento" tabIndex={-1} />
          <motion.div ref={painel} role="dialog" aria-modal="true" aria-labelledby="ag-titulo"
            className="absolute inset-0 md:inset-y-3 md:right-3 md:left-auto md:w-[520px] bg-noir text-paper md:rounded-[28px] flex flex-col overflow-hidden border border-white/10"
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'tween', ease: [0.76, 0, 0.24, 1], duration: 0.55 }}>
            {/* topo */}
            <div className="px-5 md:px-7 pt-[max(16px,env(safe-area-inset-top))] pb-4 border-b border-white/10">
              <div className="flex items-center justify-between h-12">
                {passo > 0 && !enviado ? (
                  <button onClick={voltar} className="grid place-items-center w-11 h-11 -ml-2 rounded-full hover:bg-white/5" aria-label="Voltar"><ArrowLeft size={20} /></button>
                ) : <span className="w-11" />}
                <span className="eyebrow text-mute">{enviado ? 'Agendamento' : `Passo ${passo + 1} de 6`}</span>
                <button onClick={() => setAberto(false)} className="grid place-items-center w-11 h-11 -mr-2 rounded-full border border-white/15 hover:bg-white/5" aria-label="Fechar"><X size={18} /></button>
              </div>
              <h2 id="ag-titulo" className="mt-3 text-[34px] md:text-[40px] font-semibold tracking-[-0.05em] leading-none">{titulo}</h2>
              {!enviado && (
                <div className="mt-5 grid grid-cols-6 gap-1.5" aria-hidden>
                  {PASSOS.map((_, i) => <span key={i} className={`h-[3px] rounded-full transition-all duration-500 ${i <= passo ? 'metal-bg' : 'bg-white/10'}`} />)}
                </div>
              )}
            </div>

            {/* conteúdo */}
            <div className="flex-1 overflow-y-auto overscroll-contain px-5 md:px-7 py-6" data-lenis-prevent>
              {!vitrine && !erro && <div className="grid place-items-center py-20 text-mute"><Loader2 className="animate-spin" /></div>}
              {erro && (
                <div className="py-10">
                  <p className="text-paper/70">Não foi possível abrir a agenda agora. Você pode pedir o horário direto pelo WhatsApp.</p>
                  <a href={waUrl('Olá! Quero agendar um horário na Malazarte.')} target="_blank" rel="noreferrer" className="btn-cap btn-light mt-6">WhatsApp <span className="ball"><ArrowUpRight size={18} /></span></a>
                </div>
              )}

              {vitrine && (
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div key={enviado ? 'ok' : passo} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.28, ease: 'easeOut' }}>
                    {enviado ? (
                      <div className="pt-4">
                        <div className="w-16 h-16 rounded-full metal-bg grid place-items-center text-noir"><Check size={30} strokeWidth={2.5} /></div>
                        <p className="mt-6 text-[20px] font-semibold tracking-[-0.03em] leading-snug">Abrimos o WhatsApp com o seu pedido pronto.</p>
                        <p className="mt-3 text-[15px] leading-[1.6] text-paper/65">
                          Envie a mensagem para a Malazarte. O horário fica confirmado quando a equipe responder por lá.
                        </p>
                        <Resumo serv={serv} barb={barb?.nome} data={data} hora={hora} />
                        <button onClick={() => { setEnviado(false) }} className="mt-6 min-h-[44px] text-[14px] text-paper/70 underline decoration-gold underline-offset-[6px]">O WhatsApp não abriu? Tentar de novo</button>
                      </div>
                    ) : passo === 0 ? (
                      <ul className="space-y-2">
                        {nomesServ.map(s => (
                          <li key={s.nome}>
                            <Opcao ativo={servNome === s.nome} onClick={() => escolherServ(s.nome)} titulo={s.nome} direita={s.min === s.max ? brl(s.min) : `${brl(s.min)}+`} />
                          </li>
                        ))}
                        <li className="pt-4 text-[13px] text-paper/50">Combos semanais são combinados direto com o barbeiro, pelo WhatsApp.</li>
                      </ul>
                    ) : passo === 1 ? (
                      <ul className="space-y-2">
                        {opcoesBarb.map(({ b, s }) => (
                          <li key={b.id}>
                            <Opcao ativo={barbId === b.id} onClick={() => { setBarbId(b.id); setData(null); setHora(null); setPasso(2) }}
                              titulo={b.nome} sub={b.agenda ? `${s.duracao_min} min · agenda online` : 'horário combinado pelo WhatsApp'} direita={brl(s.preco)}
                              icone={<span className="w-11 h-11 rounded-full grid place-items-center text-[18px] font-bold text-transparent [-webkit-text-stroke:1px_#D4A017] border border-white/10">{b.nome[0]}</span>} />
                          </li>
                        ))}
                        {opcoesBarb.length === 0 && <p className="text-paper/60">Nenhum barbeiro com esse serviço agora.</p>}
                      </ul>
                    ) : passo === 2 ? (
                      <div>
                        <p className="text-[14px] text-paper/55 mb-4">{serv?.nome} com {barb?.nome}</p>
                        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                          {dias.map(d => {
                            const folga = barb?.dias_folga.includes(d.getUTCDay())
                            const on = data && iso(data) === iso(d)
                            return (
                              <button key={iso(d)} disabled={folga} onClick={() => { setData(d); setHora(null); setPasso(3) }}
                                className={`rounded-2xl border py-3 min-h-[72px] flex flex-col items-center justify-center transition-colors ${on ? 'metal-bg text-noir border-transparent' : folga ? 'border-white/5 text-white/20 line-through' : 'border-white/12 hover:border-gold/60'}`}
                                aria-label={`${rotuloData(d)}${folga ? ', folga' : ''}`}>
                                <span className="text-[11px] uppercase tracking-[0.16em] opacity-70">{SEMANA[d.getUTCDay()]}</span>
                                <span className="text-[24px] font-semibold tracking-[-0.04em] leading-none mt-1">{d.getUTCDate()}</span>
                                <span className="text-[11px] opacity-60 mt-0.5">{MESES[d.getUTCMonth()]}</span>
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    ) : passo === 3 ? (
                      <div>
                        <p className="text-[14px] text-paper/55 mb-4">{data && rotuloData(data)} · {barb?.nome}{serv?.duracao_min ? ` · ${serv.duracao_min} min` : ''}</p>
                        {barb && !barb.agenda && (
                          <div>
                            <p className="mb-5 text-[15px] leading-[1.55] text-paper/70">{barb.nome} confirma o horário exato pelo WhatsApp. Escolha o período que fica melhor para você.</p>
                            <div className="grid grid-cols-3 gap-2">
                              {PERIODOS.map(h => (
                                <button key={h} onClick={() => { setHora(h); setPasso(4) }}
                                  className={`rounded-xl border min-h-[56px] text-[17px] font-semibold tracking-[-0.02em] transition-colors ${hora === h ? 'metal-bg text-noir border-transparent' : 'border-white/12 hover:border-gold/60'}`}>{h}</button>
                              ))}
                            </div>
                          </div>
                        )}
                        {aviso && <p className="mb-4 rounded-xl border border-gold/40 bg-gold/10 px-4 py-3 text-[14px] text-gold-pale">{aviso}</p>}
                        {carregando && <div className="grid place-items-center py-16 text-mute"><Loader2 className="animate-spin" /><span className="mt-3 text-[13px]">Conferindo a agenda…</span></div>}
                        {falha && <p className="text-paper/65">Não deu para conferir a agenda agora. Tente de novo em instantes.</p>}
                        {livres && livres.length === 0 && (
                          <div className="py-10 text-center">
                            <CalendarX className="mx-auto text-gold" />
                            <p className="mt-4 text-paper/70">Sem horários livres nesse dia.</p>
                            <button onClick={() => setPasso(2)} className="btn-cap btn-light mt-6 mx-auto">Escolher outro dia <span className="ball"><ArrowUpRight size={18} /></span></button>
                          </div>
                        )}
                        {livres && livres.length > 0 && (
                          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                            {livres.map(h => (
                              <button key={h} onClick={() => { setHora(h); setAviso(''); setPasso(4) }}
                                className={`rounded-xl border min-h-[52px] text-[17px] font-semibold tabular-nums tracking-[-0.02em] transition-colors ${hora === h ? 'metal-bg text-noir border-transparent' : 'border-white/12 hover:border-gold/60'}`}>{h}</button>
                            ))}
                          </div>
                        )}
                        {livres && livres.length > 0 && <p className="mt-5 text-[12px] text-paper/45 flex items-center gap-2"><Clock size={14} /> Horários livres agora na agenda de {barb?.nome}.</p>}
                      </div>
                    ) : passo === 4 ? (
                      <form className="space-y-5" onSubmit={e => { e.preventDefault(); if (nomeOk && telOk) setPasso(5) }}>
                        <Campo rotulo="Seu nome" valor={nome} onChange={setNome} auto="name" placeholder="Como podemos te chamar" foco />
                        <Campo rotulo="Seu WhatsApp" valor={tel} onChange={v => setTel(mascara(v))} auto="tel" tipo="tel" placeholder="(31) 99999-9999" />
                        <p className="text-[12px] text-paper/45">Usamos só para confirmar o seu horário.</p>
                        <button type="submit" disabled={!nomeOk || !telOk} className="btn-cap btn-light w-full justify-between disabled:opacity-40">Continuar <span className="ball"><ArrowUpRight size={18} /></span></button>
                      </form>
                    ) : (
                      <div>
                        <Resumo serv={serv} barb={barb?.nome} data={data} hora={hora} nome={nome} tel={tel} />
                        {aviso && <p className="mt-4 text-[14px] text-gold-pale">{aviso}</p>}
                        <p className="mt-6 text-[14px] leading-[1.6] text-paper/60">
                          Ao tocar no botão, o WhatsApp abre com o pedido pronto para a Malazarte ({SITE.whatsappTexto}). O horário fica confirmado quando a equipe responder.
                        </p>
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>
              )}
            </div>

            {vitrine && passo === 5 && !enviado && (
              <div className="px-5 md:px-7 pt-4 pb-[max(20px,env(safe-area-inset-bottom))] border-t border-white/10">
                <button onClick={enviar} className="btn-cap btn-light w-full justify-between !min-h-[56px]">Enviar pedido pelo WhatsApp <span className="ball"><ArrowUpRight size={18} /></span></button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function Opcao({ titulo, sub, direita, ativo, onClick, icone }: { titulo: string; sub?: string; direita?: string; ativo?: boolean; onClick: () => void; icone?: React.ReactNode }) {
  return (
    <button onClick={onClick} className={`w-full flex items-center gap-4 rounded-2xl border px-4 md:px-5 py-4 min-h-[64px] text-left transition-colors ${ativo ? 'border-gold bg-gold/[.08]' : 'border-white/10 hover:border-gold/50 hover:bg-white/[.03]'}`}>
      {icone}
      <span className="flex-1 min-w-0">
        <span className="block text-[18px] font-semibold tracking-[-0.03em] leading-tight">{titulo}</span>
        {sub && <span className="block text-[13px] text-paper/50 mt-1">{sub}</span>}
      </span>
      {direita && <span className="text-[16px] font-medium tabular-nums text-gold-pale whitespace-nowrap">{direita}</span>}
    </button>
  )
}

function Campo({ rotulo, valor, onChange, auto, tipo = 'text', placeholder, foco }: { rotulo: string; valor: string; onChange: (v: string) => void; auto: string; tipo?: string; placeholder?: string; foco?: boolean }) {
  return (
    <label className="block">
      <span className="eyebrow text-mute">{rotulo}</span>
      <input value={valor} onChange={e => onChange(e.target.value)} autoComplete={auto} type={tipo} inputMode={tipo === 'tel' ? 'tel' : undefined} placeholder={placeholder}
        {...(foco ? { 'data-autofocus': true } : {})}
        className="mt-2 w-full bg-transparent border-b border-white/20 focus:border-gold outline-none py-3 text-[20px] tracking-[-0.02em] placeholder:text-white/25" />
    </label>
  )
}

function Resumo({ serv, barb, data, hora, nome, tel }: { serv: Servico | null; barb?: string; data: Date | null; hora: string | null; nome?: string; tel?: string }) {
  const linhas = [
    ['Serviço', serv ? `${serv.nome} · ${brl(serv.preco)}` : ''],
    ['Barbeiro', barb ?? ''],
    ['Dia', data ? rotuloData(data) : ''],
    [serv?.duracao_min ? 'Horário' : 'Período', hora ? `${hora}${serv?.duracao_min ? ` · ${serv.duracao_min} min` : ''}` : ''],
    ...(nome ? [['Nome', nome]] : []),
    ...(tel ? [['WhatsApp', tel]] : []),
  ]
  return (
    <dl className="mt-6 rounded-2xl border border-white/10 divide-y divide-white/10">
      {linhas.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-4 px-5 py-3.5">
          <dt className="text-[13px] text-paper/50">{k}</dt>
          <dd className="text-[15px] font-medium text-right">{v}</dd>
        </div>
      ))}
    </dl>
  )
}
