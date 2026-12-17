import { useEffect, useMemo, useRef, useState } from 'react'
import {
  addMonths, eachDayOfInterval, endOfMonth, endOfWeek, isSameMonth, startOfMonth,
  addDays, differenceInMinutes, endOfDay, format, isSameDay, isToday, startOfDay, startOfWeek,
} from 'date-fns'
import { ChevronLeft, ChevronRight, LayoutGrid, Rows3, Plus, Lock, CalendarDays, Ban, Trash2 } from 'lucide-react'
import { supabase, erroAmigavel } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { useData } from '../hooks/useData'
import { useAcoes } from '../components/Acoes'
import type { AgendaItem, Agendamento, Bloqueio } from '../lib/types'
import { brl, cn, ehFolga, emAberto, fmt, hora, minutosDe, STATUS, totalAgendamento } from '../lib/utils'
import { Avatar, Button, Field, Segmented, Sheet, useToast } from '../components/ui'

type Modo = 'grade' | 'moderna' | 'mes'
const PX_MIN = 1.6 // altura (px) por minuto na grade

export default function Agenda() {
  const { profile } = useAuth()
  const { equipe, versao, atualizar } = useData()
  const acoes = useAcoes()
  const toast = useToast()
  const [modo, setModo] = useState<Modo>(() => (localStorage.getItem('agenda-modo') as Modo) || 'moderna')
  const [dia, setDia] = useState(() => startOfDay(new Date()))
  const [meus, setMeus] = useState<Agendamento[]>([])
  const [equipeAg, setEquipeAg] = useState<AgendaItem[]>([])
  const [semana, setSemana] = useState<Agendamento[]>([])
  const [agora, setAgora] = useState(new Date())
  const [bloqs, setBloqs] = useState<Bloqueio[]>([])
  const [bloquear, setBloquear] = useState<{ de: Date; ate: Date } | null>(null)

  useEffect(() => { try { localStorage.setItem('agenda-modo', modo) } catch { /* ok */ } }, [modo])
  useEffect(() => { const t = setInterval(() => setAgora(new Date()), 60000); return () => clearInterval(t) }, [])

  // carrega o dia
  useEffect(() => {
    if (!profile) return
    const a = startOfDay(dia).toISOString(), b = endOfDay(dia).toISOString()
    supabase.from('agendamentos').select('*').eq('barbeiro_id', profile.id).gte('inicio', a).lte('inicio', b).order('inicio')
      .then(({ data }) => setMeus((data || []) as Agendamento[]))
    supabase.from('bloqueios').select('*').eq('barbeiro_id', profile.id).lt('inicio', b).gt('fim', a).order('inicio')
      .then(({ data }) => setBloqs((data || []) as Bloqueio[]))
    supabase.rpc('agenda_equipe', { p_inicio: a, p_fim: b })
      .then(({ data }) => setEquipeAg((data || []) as AgendaItem[]))
  }, [dia, profile, versao])

  // tira de dias (contagem por dia)
  const inicioTira = startOfWeek(dia, { weekStartsOn: 1 })
  useEffect(() => {
    if (!profile) return
    supabase.from('agendamentos').select('id,inicio,status').eq('barbeiro_id', profile.id)
      .gte('inicio', inicioTira.toISOString()).lt('inicio', addDays(inicioTira, 14).toISOString())
      .then(({ data }) => setSemana((data || []) as Agendamento[]))
  }, [inicioTira.getTime(), profile, versao]) // eslint-disable-line

  return (
    <div className="space-y-4">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold first-letter:uppercase">{isToday(dia) ? 'Hoje' : fmt(dia, 'EEEE')}</h1>
          <p className="text-sm text-ink-300">{fmt(dia, "dd 'de' MMMM 'de' yyyy")}</p>
        </div>
        <div className="flex items-center gap-2">
          <Segmented<Modo>
            value={modo} onChange={setModo}
            options={[
              { value: 'moderna', label: <><Rows3 className="h-4 w-4" /> Lista</> },
              { value: 'grade', label: <><LayoutGrid className="h-4 w-4" /> Grade</> },
              { value: 'mes', label: <><CalendarDays className="h-4 w-4" /> Mês</> },
            ]}
          />
          <Button className="hidden sm:inline-flex" onClick={() => acoes.novo({ inicio: sugerirInicio(dia) })}><Plus className="h-5 w-5" /> Agendar</Button>
        </div>
      </div>

      {/* Tira de dias */}
      {modo !== 'mes' && <div className="flex items-center gap-1.5">
        <button className="p-2 rounded-lg hover:bg-ink-800 text-ink-300" onClick={() => setDia(addDays(dia, -7))} aria-label="Semana anterior"><ChevronLeft className="h-5 w-5" /></button>
        <div className="flex-1 flex gap-1.5 overflow-x-auto no-scrollbar snap-x">
          {Array.from({ length: 14 }, (_, i) => addDays(inicioTira, i)).map((d) => {
            const n = semana.filter((a) => isSameDay(new Date(a.inicio), d) && a.status !== 'cancelado').length
            const on = isSameDay(d, dia)
            return (
              <button
                key={d.toISOString()} onClick={() => setDia(d)}
                className={cn(
                  'snap-start shrink-0 w-[52px] rounded-2xl py-2 flex flex-col items-center border transition',
                  on ? 'gold-bg text-ink-950 border-transparent' : isToday(d) ? 'border-gold-500/50 bg-ink-850' : 'border-ink-700 bg-ink-850',
                )}
              >
                <span className={cn('text-[10px] uppercase font-semibold', on ? 'text-ink-950/70' : 'text-ink-400')}>{fmt(d, 'EEEEEE')}</span>
                <span className="font-display text-lg font-bold leading-tight">{format(d, 'd')}</span>
                <span className={cn('h-1.5 w-1.5 rounded-full mt-0.5', n ? (on ? 'bg-ink-950' : 'bg-gold-400') : 'bg-transparent')} />
              </button>
            )
          })}
        </div>
        <button className="p-2 rounded-lg hover:bg-ink-800 text-ink-300" onClick={() => setDia(addDays(dia, 7))} aria-label="Próxima semana"><ChevronRight className="h-5 w-5" /></button>
        {!isToday(dia) && <Button size="sm" variant="soft" onClick={() => setDia(startOfDay(new Date()))}>Hoje</Button>}
      </div>}

      {modo === 'mes' && <Calendario dia={dia} onDia={setDia} />}

      {modo === 'mes' && (
        <h2 className="font-display text-lg font-semibold pt-1 first-letter:uppercase">
          {isToday(dia) ? 'Hoje' : fmt(dia, "EEEE, dd 'de' MMMM")}
        </h2>
      )}
      {modo !== 'grade'
        ? <Lista dia={dia} meus={meus} bloqs={bloqs} agora={agora} onBloquear={(de, ate) => setBloquear({ de, ate })} onDesbloquear={desbloquear} />
        : <Grade dia={dia} meus={meus} equipeAg={equipeAg} agora={agora} onOutro={() => toast('Você só pode agendar na sua coluna', 'erro')} onDesbloquear={desbloquear} />}

      <FormBloqueio valor={bloquear} onClose={() => setBloquear(null)} onSalvo={() => { setBloquear(null); atualizar() }} />

      <button onClick={() => acoes.novo({ inicio: sugerirInicio(dia) })} className="sm:hidden fixed right-4 bottom-[calc(1.5rem+env(safe-area-inset-bottom))] z-20 h-14 w-14 rounded-full gold-bg text-ink-950 shadow-gold grid place-items-center" aria-label="Novo agendamento">
        <Plus className="h-7 w-7" />
      </button>
    </div>
  )

  async function desbloquear(id: string, motivo: string) {
    if (!confirm(`Liberar o horário bloqueado (${motivo})?`)) return
    const { error } = await supabase.from('bloqueios').delete().eq('id', id)
    if (error) return toast(erroAmigavel(error), 'erro')
    toast('Horário liberado'); atualizar()
  }

  function sugerirInicio(d: Date) {
    if (isToday(d)) return undefined
    const x = new Date(d); const [h, m] = (profile?.hora_inicio || '08:00').split(':').map(Number); x.setHours(h, m, 0, 0)
    return x
  }
  void equipe
}

/* ================= LISTA (formato moderno) ================= */
function Lista({ dia, meus, bloqs, agora, onBloquear, onDesbloquear }: {
  dia: Date; meus: Agendamento[]; bloqs: Bloqueio[]; agora: Date
  onBloquear: (de: Date, ate: Date) => void; onDesbloquear: (id: string, motivo: string) => void
}) {
  const { profile } = useAuth()
  const acoes = useAcoes()
  const ativos = meus.filter((a) => a.status !== 'cancelado')
  const total = ativos.filter((a) => a.status !== 'faltou').reduce((s, a) => s + totalAgendamento(a), 0)

  // monta lista com intervalos livres entre os horários
  const blocos = useMemo(() => {
    if (!profile) return []
    const [hi, mi] = profile.hora_inicio.split(':').map(Number)
    const [hf, mf] = profile.hora_fim.split(':').map(Number)
    const ini = new Date(dia); ini.setHours(hi, mi, 0, 0)
    const fim = new Date(dia); fim.setHours(hf, mf, 0, 0)
    let cursor = isToday(dia) && agora > ini ? arred15(agora) : ini
    const out: ({ tipo: 'ag'; a: Agendamento } | { tipo: 'livre'; de: Date; ate: Date } | { tipo: 'bloq'; b: Bloqueio })[] = []
    const itens = [...meus.map((a) => ({ ini: a.inicio, ag: a, bl: null as Bloqueio | null })), ...bloqs.map((b) => ({ ini: b.inicio, ag: null as Agendamento | null, bl: b }))]
      .sort((x, y) => x.ini.localeCompare(y.ini))
    for (const it of itens) {
      const src = it.ag || it.bl!
      const i = new Date(src.inicio), f = new Date(src.fim)
      const conta = it.bl ? true : it.ag!.status !== 'cancelado' && it.ag!.status !== 'faltou'
      if (conta && differenceInMinutes(i, cursor) >= 15) out.push({ tipo: 'livre', de: cursor, ate: i })
      out.push(it.bl ? { tipo: 'bloq', b: it.bl } : { tipo: 'ag', a: it.ag! })
      if (conta && f > cursor) cursor = f
    }
    if (differenceInMinutes(fim, cursor) >= 15) out.push({ tipo: 'livre', de: cursor, ate: fim })
    return ehFolga(profile, dia) ? out.filter((b) => b.tipo !== 'livre') : out
  }, [meus, bloqs, dia, profile, agora])

  // linha do "agora" (só hoje) antes do primeiro item que ainda não terminou; rola até ela ao abrir
  const agoraRef = useRef<HTMLDivElement>(null)
  const idxAgora = !isToday(dia) ? -1 : blocos.findIndex((b) =>
    b.tipo === 'livre' ? b.ate > agora : new Date(b.tipo === 'bloq' ? b.b.fim : b.a.fim) > agora)
  const rolou = useRef('')
  useEffect(() => {
    const chave = dia.toDateString()
    if (idxAgora > 0 && agoraRef.current && rolou.current !== chave) {
      rolou.current = chave
      agoraRef.current.scrollIntoView({ block: 'center' })
    }
  }, [idxAgora, dia])
  const marcador = (
    <div key="agora" ref={agoraRef} className="flex items-center gap-2 scroll-mt-24">
      <span className="text-[11px] font-semibold text-rose-400 tabular-nums">Agora · {hora(agora)}</span>
      <span className="flex-1 h-px bg-rose-500/60" />
    </div>
  )

  return (
    <div className="space-y-3">
      <div className="flex gap-2 text-xs">
        <span className="chip !py-1 whitespace-nowrap">{ativos.filter((a) => a.status !== 'faltou').length} horários</span>
        <span className="chip !py-1 whitespace-nowrap text-gold-300">{brl(total)} no dia</span>
        <button onClick={() => { const d = new Date(dia); d.setHours(12, 0, 0, 0); onBloquear(d, new Date(d.getTime() + 3600e3)) }} className="chip !py-1 ml-auto whitespace-nowrap inline-flex items-center gap-1 text-ink-300 hover:text-neutral-100"><Ban className="h-3.5 w-3.5" /> Bloquear</button>
      </div>
      {ehFolga(profile, dia) && <p className="text-sm text-rose-200 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3 py-2">Dia de folga. Se precisar, ainda dá para encaixar alguém pelo botão +.</p>}
      {blocos.length === 0 && !ehFolga(profile, dia) && <p className="text-sm text-ink-400 text-center py-10">Fora do seu horário de trabalho.</p>}
      <div className="space-y-2">
        {blocos.flatMap((b, i) => [i === idxAgora ? marcador : null, b.tipo === 'bloq' ? (
          <button
            key={'b' + b.b.id}
            onClick={() => onDesbloquear(b.b.id, b.b.motivo)}
            className="w-full flex items-center gap-3 rounded-2xl border border-ink-700 px-4 py-3 text-left text-ink-300 bg-[repeating-linear-gradient(135deg,#1a1a1a_0_10px,#141414_10px_20px)]"
          >
            <span className="w-12 flex flex-col items-center"><span className="text-sm tabular-nums font-semibold">{hora(b.b.inicio)}</span><span className="text-[11px] text-ink-500 tabular-nums">{hora(b.b.fim)}</span></span>
            <Ban className="h-4 w-4 text-ink-400" />
            <span className="flex-1 text-sm"><b className="text-neutral-200">{b.b.motivo}</b> · horário bloqueado</span>
            <Trash2 className="h-4 w-4 text-ink-500" />
          </button>
        ) : b.tipo === 'livre' ? (
          <div key={'l' + b.de.toISOString()} className="flex items-stretch gap-2">
            <button
              onClick={() => acoes.novo({ inicio: b.de })}
              className="flex-1 flex items-center gap-3 rounded-2xl border border-dashed border-ink-600 px-4 py-3 text-left text-ink-400 hover:border-gold-500/60 hover:text-gold-300 transition"
            >
              <span className="w-12 text-sm tabular-nums">{hora(b.de)}</span>
              <span className="flex-1 text-sm">Livre · {duracao(differenceInMinutes(b.ate, b.de))}</span>
              <Plus className="h-4 w-4" />
            </button>
            <button onClick={() => onBloquear(b.de, b.ate)} aria-label="Bloquear este horário" className="w-12 rounded-2xl border border-dashed border-ink-600 grid place-items-center text-ink-500 hover:text-neutral-200 hover:border-ink-400">
              <Ban className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <CartaoAg key={b.a.id} a={b.a} agora={agora} />
        )])}
      </div>
    </div>
  )
}

function CartaoAg({ a, agora }: { a: Agendamento; agora: Date }) {
  const acoes = useAcoes()
  const st = STATUS[a.status]
  const agoraNaCadeira = a.status === 'atendendo' || (new Date(a.inicio) <= agora && new Date(a.fim) > agora && (a.status === 'agendado' || a.status === 'confirmado'))
  const apagado = a.status === 'cancelado' || a.status === 'faltou'
  return (
    <button
      onClick={() => acoes.abrir(a)}
      className={cn(
        'w-full flex items-stretch gap-3 rounded-2xl bg-ink-850 border p-3 text-left transition hover:border-gold-500/50',
        agoraNaCadeira ? 'border-gold-500 shadow-gold' : 'border-ink-700',
        apagado && 'opacity-50',
      )}
    >
      <div className="w-12 flex flex-col items-center justify-center">
        <span className="font-display text-lg font-bold tabular-nums leading-none">{hora(a.inicio)}</span>
        <span className="text-[11px] text-ink-400 tabular-nums mt-1">{hora(a.fim)}</span>
      </div>
      <div className={cn('w-1 rounded-full', st.dot)} />
      <div className="flex-1 min-w-0">
        <p className={cn('font-semibold truncate', apagado && 'line-through')}>{a.cliente_nome}</p>
        <p className="text-sm text-ink-300 truncate">{a.servico_nome}</p>
        <span className={cn('inline-block mt-1.5 text-[11px] px-2 py-0.5 rounded-full border', agoraNaCadeira ? STATUS.atendendo.cor : st.cor)}>
          {agoraNaCadeira ? 'Na cadeira' : st.label}
        </span>
        {a.ordem_chegada && <span className="inline-block mt-1.5 ml-1.5 text-[11px] px-2 py-0.5 rounded-full border border-ink-600 text-ink-300">Chegada nº {a.numero_chegada}</span>}
      </div>
      <div className="flex flex-col items-end justify-between">
        <span className="font-semibold tabular-nums">{brl(totalAgendamento(a))}</span>
        {emAberto(a.status) && (
          <span
            role="button" tabIndex={0}
            onClick={(e) => { e.stopPropagation(); acoes.fechar(a) }}
            className="text-xs font-semibold text-ink-950 gold-bg rounded-lg px-2.5 py-1"
          >Fechar</span>
        )}
      </div>
    </button>
  )
}

/* ================= GRADE (estilo Beleza Soft) ================= */
function Grade({ dia, meus, equipeAg, agora, onOutro, onDesbloquear }: {
  dia: Date; meus: Agendamento[]; equipeAg: AgendaItem[]; agora: Date; onOutro: () => void; onDesbloquear: (id: string, motivo: string) => void
}) {
  const { profile } = useAuth()
  const { equipe } = useData()
  const acoes = useAcoes()
  const scrollRef = useRef<HTMLDivElement>(null)

  const time = equipe.length ? equipe : profile ? [profile] : []
  const ini = Math.min(...time.map((p) => minutosDe(p.hora_inicio)), 8 * 60)
  const fim = Math.max(...time.map((p) => minutosDe(p.hora_fim)), 20 * 60)
  const ini0 = Math.floor(ini / 60) * 60
  const fim0 = Math.ceil(fim / 60) * 60
  const altura = (fim0 - ini0) * PX_MIN
  const horas = Array.from({ length: (fim0 - ini0) / 60 }, (_, i) => ini0 + i * 60)
  const minAgora = agora.getHours() * 60 + agora.getMinutes()

  // rola até a hora atual
  useEffect(() => {
    if (scrollRef.current && isToday(dia)) scrollRef.current.scrollTop = Math.max(0, (minAgora - ini0 - 60) * PX_MIN)
  }, [dia]) // eslint-disable-line

  const meusMap = new Map(meus.map((m) => [m.id, m]))
  const pos = (d: string) => { const x = new Date(d); return (x.getHours() * 60 + x.getMinutes() - ini0) * PX_MIN }

  function clicarColuna(e: React.MouseEvent<HTMLDivElement>, barbeiroId: string) {
    if (barbeiroId !== profile?.id) return onOutro()
    const rect = e.currentTarget.getBoundingClientRect()
    const min = ini0 + Math.floor((e.clientY - rect.top) / PX_MIN / 15) * 15
    const d = new Date(dia); d.setHours(Math.floor(min / 60), min % 60, 0, 0)
    acoes.novo({ inicio: d })
  }

  return (
    <div className="card overflow-hidden">
      <div ref={scrollRef} className="overflow-auto max-h-[calc(100vh-260px)] min-h-[420px]">
        <div className="flex min-w-full w-max">
          {/* coluna de horas */}
          <div className="sticky left-0 z-20 w-14 shrink-0 bg-ink-850 border-r border-ink-700">
            <div className="sticky top-0 z-10 h-14 bg-ink-850 border-b border-ink-700" />
            <div className="relative" style={{ height: altura }}>
              {horas.map((h) => (
                <span key={h} className="absolute right-2 -translate-y-1/2 text-[11px] text-ink-400 tabular-nums" style={{ top: (h - ini0) * PX_MIN }}>
                  {h > ini0 && `${String(h / 60).padStart(2, '0')}:00`}
                </span>
              ))}
            </div>
          </div>

          {/* colunas por barbeiro */}
          {time.map((b) => {
            const sou = b.id === profile?.id
            const itens = equipeAg.filter((x) => x.barbeiro_id === b.id)
            const bi = minutosDe(b.hora_inicio), bf = minutosDe(b.hora_fim)
            return (
              <div key={b.id} className={cn('flex-1 min-w-[176px] sm:min-w-[208px] border-r border-ink-700', sou && 'bg-gold-500/[.03]')}>
                <div className="sticky top-0 z-10 h-14 flex items-center gap-2 px-3 bg-ink-850/95 backdrop-blur border-b border-ink-700">
                  <Avatar nome={b.nome} cor={b.cor} size={28} />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{sou ? 'Você' : b.nome.split(' ')[0]}</p>
                    <p className="text-[10px] text-ink-400">{b.hora_inicio.slice(0, 5)}–{b.hora_fim.slice(0, 5)}</p>
                  </div>
                  {!sou && <Lock className="ml-auto h-3.5 w-3.5 text-ink-500" />}
                </div>
                <div
                  className={cn('relative', sou ? 'cursor-copy' : 'cursor-not-allowed')}
                  style={{
                    height: altura,
                    backgroundImage: `repeating-linear-gradient(to bottom, #262626 0 1px, transparent 1px ${30 * PX_MIN}px)`,
                  }}
                  onClick={(e) => clicarColuna(e, b.id)}
                >
                  {ehFolga(b, dia) && (
                    <div className="absolute inset-0 bg-black/50 z-[1] pointer-events-none">
                      <div className="sticky top-16 flex justify-center pt-2">
                        <span className="text-[11px] font-semibold text-ink-300 bg-ink-850/90 rounded-full px-2 py-0.5">Folga</span>
                      </div>
                    </div>
                  )}
                  {/* fora do expediente */}
                  <div className="absolute inset-x-0 top-0 bg-black/40" style={{ height: Math.max(0, (bi - ini0) * PX_MIN) }} />
                  <div className="absolute inset-x-0 bottom-0 bg-black/40" style={{ height: Math.max(0, (fim0 - bf) * PX_MIN) }} />

                  {itens.map((it) => {
                    const top = pos(it.inicio), h = Math.max(pos(it.fim) - top, 22)
                    if (it.status === 'bloqueio') return (
                      <div
                        key={it.id}
                        onClick={(e) => { e.stopPropagation(); if (sou) onDesbloquear(it.id, it.cliente_nome) }}
                        className={cn('absolute left-1 right-1 rounded-lg px-2 py-1 overflow-hidden border border-ink-600 text-ink-300', sou ? 'cursor-pointer' : 'cursor-default')}
                        style={{ top, height: h, background: 'repeating-linear-gradient(135deg,#1c1c1c 0 8px,#141414 8px 16px)' }}
                      >
                        <p className="text-[11px] tabular-nums flex items-center gap-1"><Ban className="h-3 w-3" /> {hora(it.inicio)}–{hora(it.fim)}</p>
                        <p className="text-xs font-semibold truncate">{it.cliente_nome}</p>
                      </div>
                    )
                    const meu = meusMap.get(it.id)
                    const st = STATUS[it.status]
                    return (
                      <div
                        key={it.id}
                        onClick={(e) => { e.stopPropagation(); if (meu) acoes.abrir(meu) }}
                        className={cn(
                          'absolute left-1 right-1 rounded-lg px-2 py-1 overflow-hidden border text-left',
                          meu ? 'cursor-pointer hover:brightness-125' : 'cursor-default',
                          it.status === 'faltou' && 'opacity-50',
                        )}
                        style={{ top, height: h, background: `${b.cor}26`, borderColor: `${b.cor}66` }}
                      >
                        <div className="flex items-center gap-1.5">
                          <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', st.dot)} />
                          <span className="text-[11px] tabular-nums text-ink-300">{hora(it.inicio)}</span>
                        </div>
                        <p className="text-xs font-semibold truncate leading-tight">{it.cliente_nome}</p>
                        {h > 44 && <p className="text-[11px] text-ink-300 truncate">{it.servico_nome}</p>}
                        {meu && h > 60 && <p className="text-[11px] text-gold-300">{brl(totalAgendamento(meu))}</p>}
                      </div>
                    )
                  })}

                  {/* linha do agora */}
                  {isToday(dia) && minAgora >= ini0 && minAgora <= fim0 && (
                    <div className="absolute inset-x-0 z-[5] pointer-events-none" style={{ top: (minAgora - ini0) * PX_MIN }}>
                      <div className="h-px bg-rose-500" />
                      <div className="absolute -left-1 -top-1 h-2 w-2 rounded-full bg-rose-500" />
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
      <p className="px-4 py-2 text-xs text-ink-400 border-t border-ink-700">Toque num espaço vazio da <b className="text-gold-300">sua coluna</b> para agendar. As colunas dos colegas são só para consulta.</p>
    </div>
  )
}

function arred15(d: Date) { const x = new Date(d); x.setMinutes(Math.ceil(x.getMinutes() / 15) * 15, 0, 0); return x }
function duracao(m: number) { return m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}` }

/* ================= CALENDÁRIO DO MÊS ================= */
function Calendario({ dia, onDia }: { dia: Date; onDia: (d: Date) => void }) {
  const { profile } = useAuth()
  const { versao } = useData()
  const [mes, setMes] = useState(() => startOfMonth(dia))
  const [ags, setAgs] = useState<Pick<Agendamento, 'id' | 'inicio' | 'status' | 'valor_servico' | 'desconto'>[]>([])

  useEffect(() => { if (!isSameMonth(dia, mes)) setMes(startOfMonth(dia)) }, [dia]) // eslint-disable-line
  const ini = startOfWeek(mes, { weekStartsOn: 1 })
  const fimGrade = endOfWeek(endOfMonth(mes), { weekStartsOn: 1 })
  const dias = eachDayOfInterval({ start: ini, end: fimGrade })

  useEffect(() => {
    if (!profile) return
    supabase.from('agendamentos').select('id,inicio,status,valor_servico,desconto')
      .eq('barbeiro_id', profile.id).neq('status', 'cancelado')
      .gte('inicio', ini.toISOString()).lte('inicio', endOfDay(fimGrade).toISOString())
      .then(({ data }) => setAgs((data || []) as typeof ags))
  }, [profile, versao, ini.getTime()]) // eslint-disable-line

  const porDia = useMemo(() => {
    const m = new Map<string, { n: number; v: number; feitos: number }>()
    for (const a of ags) {
      if (a.status === 'faltou') continue
      const k = format(new Date(a.inicio), 'yyyy-MM-dd')
      const x = m.get(k) || { n: 0, v: 0, feitos: 0 }
      x.n++; x.v += totalAgendamento(a); if (a.status === 'concluido') x.feitos++
      m.set(k, x)
    }
    return m
  }, [ags])
  const totalMes = [...porDia.entries()].filter(([k]) => k.startsWith(format(mes, 'yyyy-MM'))).reduce((t, [, x]) => t + x.n, 0)

  return (
    <div className="card p-3 sm:p-4">
      <div className="flex items-center justify-between mb-3">
        <button className="p-2 rounded-lg hover:bg-ink-700 text-ink-300" onClick={() => setMes(addMonths(mes, -1))} aria-label="Mês anterior"><ChevronLeft className="h-5 w-5" /></button>
        <div className="text-center">
          <p className="font-display text-lg font-semibold first-letter:uppercase">{fmt(mes, "MMMM 'de' yyyy")}</p>
          <p className="text-xs text-ink-400">{totalMes} atendimento{totalMes === 1 ? '' : 's'} no mês</p>
        </div>
        <button className="p-2 rounded-lg hover:bg-ink-700 text-ink-300" onClick={() => setMes(addMonths(mes, 1))} aria-label="Próximo mês"><ChevronRight className="h-5 w-5" /></button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center mb-1">
        {['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].map((d) => (
          <span key={d} className="text-[11px] uppercase font-semibold text-ink-400 py-1">{d}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {dias.map((d) => {
          const k = format(d, 'yyyy-MM-dd')
          const info = porDia.get(k)
          const sel = isSameDay(d, dia)
          const fora = !isSameMonth(d, mes)
          return (
            <button
              key={k} onClick={() => onDia(startOfDay(d))}
              className={cn(
                'relative aspect-square sm:aspect-[4/3] rounded-xl border flex flex-col items-center justify-center gap-0.5 transition active:scale-95',
                sel ? 'gold-bg text-ink-950 border-transparent shadow-gold'
                  : isToday(d) ? 'border-gold-500/60 bg-ink-800'
                    : info ? 'border-ink-600 bg-ink-800 hover:border-gold-500/40' : 'border-transparent hover:bg-ink-800',
                fora && !sel && 'opacity-35',
                !sel && !info && ehFolga(profile, d) && 'text-ink-500 bg-[repeating-linear-gradient(135deg,transparent_0_6px,#ffffff08_6px_12px)]',
              )}
            >
              <span className={cn('font-display text-base sm:text-lg font-bold leading-none', !sel && isToday(d) && 'text-gold-300')}>{format(d, 'd')}</span>
              {info ? (
                <span className={cn('text-[10px] sm:text-xs font-semibold leading-none rounded-full px-1.5 py-0.5',
                  sel ? 'bg-ink-950/15 text-ink-950' : 'bg-gold-500/15 text-gold-300')}>
                  {info.n}
                </span>
              ) : ehFolga(profile, d) ? <span className={cn('text-[9px] uppercase tracking-wide leading-none', sel ? 'text-ink-950/70' : 'text-ink-500')}>folga</span> : <span className="h-[14px]" />}
            </button>
          )
        })}
      </div>
      {(() => {
        const info = porDia.get(format(dia, 'yyyy-MM-dd'))
        return info && (
          <p className="text-xs text-ink-300 mt-3 text-center">
            {info.n} atendimento{info.n === 1 ? '' : 's'} neste dia · {info.feitos} concluído{info.feitos === 1 ? '' : 's'} · {brl(info.v)}
          </p>
        )
      })()}
    </div>
  )
}

/* ================= BLOQUEAR HORÁRIO ================= */
const MOTIVOS = ['Almoço', 'Folga', 'Compromisso', 'Curso']
function FormBloqueio({ valor, onClose, onSalvo }: { valor: { de: Date; ate: Date } | null; onClose: () => void; onSalvo: () => void }) {
  const toast = useToast()
  const [de, setDe] = useState('12:00')
  const [ate, setAte] = useState('13:00')
  const [motivo, setMotivo] = useState('Almoço')
  const [salvando, setSalvando] = useState(false)
  useEffect(() => {
    if (!valor) return
    setDe(format(valor.de, 'HH:mm'))
    const max = new Date(valor.de.getTime() + 60 * 60e3)
    setAte(format(valor.ate < max ? valor.ate : max, 'HH:mm'))
    setMotivo('Almoço')
  }, [valor])
  if (!valor) return <Sheet open={false} onClose={onClose}>{null}</Sheet>
  const dia = startOfDay(valor.de)
  const em = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); const d = new Date(dia); d.setHours(h, m, 0, 0); return d }
  const ok = de && ate && em(ate) > em(de) && motivo.trim()
  async function salvar() {
    if (!ok) return
    setSalvando(true)
    const { error } = await supabase.from('bloqueios').insert({ inicio: em(de).toISOString(), fim: em(ate).toISOString(), motivo: motivo.trim().slice(0, 60) })
    setSalvando(false)
    if (error) return toast(erroAmigavel(error), 'erro')
    toast('Horário bloqueado'); onSalvo()
  }
  return (
    <Sheet open onClose={onClose} title="Bloquear horário" footer={
      <Button className="w-full" size="lg" onClick={salvar} loading={salvando} disabled={!ok}><Ban className="h-5 w-5" /> Bloquear</Button>
    }>
      <div className="space-y-4">
        <p className="text-sm text-ink-300 first-letter:uppercase">{fmt(dia, "EEEE, dd 'de' MMMM")}. Nesse intervalo ninguém agenda com você, e ele some dos horários vagos.</p>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Das"><input type="time" step={300} className="input" value={de} onChange={(e) => setDe(e.target.value)} /></Field>
          <Field label="Até"><input type="time" step={300} className="input" value={ate} onChange={(e) => setAte(e.target.value)} /></Field>
        </div>
        {de && ate && em(ate) <= em(de) && <p className="text-xs text-rose-300">O fim precisa ser depois do começo.</p>}
        <div>
          <span className="label">Motivo</span>
          <div className="flex flex-wrap gap-2 mb-2">
            {MOTIVOS.map((m) => <button key={m} className={cn('chip', motivo === m && 'chip-on')} onClick={() => setMotivo(m)}>{m}</button>)}
          </div>
          <input className="input" maxLength={60} placeholder="Ou escreva o motivo" value={MOTIVOS.includes(motivo) ? '' : motivo} onChange={(e) => setMotivo(e.target.value || 'Almoço')} />
        </div>
      </div>
    </Sheet>
  )
}
