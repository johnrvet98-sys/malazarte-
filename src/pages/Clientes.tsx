import { useEffect, useMemo, useState } from 'react'
import { differenceInDays } from 'date-fns'
import { Search, UserPlus, Users, MessageCircle, Clock, Download, CalendarPlus, ShoppingBag, Pencil, Trash2 } from 'lucide-react'
import { supabase, erroAmigavel } from '../lib/supabase'
import { useData } from '../hooks/useData'
import { useAcoes } from '../components/Acoes'
import type { Agendamento, Cliente, VendaProduto } from '../lib/types'
import { baixarCSV, brl, cn, fmt, mascaraTelefone, soDigitos, STATUS, totalAgendamento, waLink } from '../lib/utils'
import { Avatar, Button, Carregando, Field, PageHeader, Segmented, Sheet, Vazio, useToast } from '../components/ui'
import { useAuth } from '../hooks/useAuth'

const DIAS_SUMIDO = 30
function quando(data: string | null | undefined) { const h = haQuanto(data); return h === 'Hoje' || h === 'Ontem' ? h.toLowerCase() : `há ${h}` }
export function haQuanto(data: string | null | undefined) {
  if (!data) return '—'
  const d = differenceInDays(new Date(), new Date(data))
  if (d <= 0) return 'Hoje'
  if (d === 1) return 'Ontem'
  if (d < 30) return `${d} dias`
  if (d < 365) { const m = Math.floor(d / 30); return m === 1 ? '1 mês' : `${m} meses` }
  const a = Math.floor(d / 365); return a === 1 ? '1 ano' : `${a} anos`
}

export default function Clientes() {
  const { clientes, versao } = useData()
  const { profile } = useAuth()
  const [busca, setBusca] = useState('')
  const [filtro, setFiltro] = useState<'todos' | 'sumidos'>('todos')
  const [ultimas, setUltimas] = useState<Map<string, string>>(new Map())
  const [visitas, setVisitas] = useState<Map<string, number>>(new Map())
  const [ordem, setOrdem] = useState<'nome' | 'recentes' | 'frequentes'>(() => {
    try { return (localStorage.getItem('clientes-ordem') as 'nome' | 'recentes' | 'frequentes') || 'nome' } catch { return 'nome' }
  })
  useEffect(() => { try { localStorage.setItem('clientes-ordem', ordem) } catch { /* ok */ } }, [ordem])

  // última visita concluída de cada cliente
  useEffect(() => {
    if (!profile) return
    supabase.from('agendamentos').select('cliente_id, concluido_em').eq('barbeiro_id', profile.id).eq('status', 'concluido')
      .not('cliente_id', 'is', null).order('concluido_em', { ascending: false }).limit(5000)
      .then(({ data }) => {
        const m = new Map<string, string>(), n = new Map<string, number>()
        for (const a of (data || []) as { cliente_id: string; concluido_em: string | null }[]) {
          if (a.concluido_em && !m.has(a.cliente_id)) m.set(a.cliente_id, a.concluido_em)
          n.set(a.cliente_id, (n.get(a.cliente_id) || 0) + 1)
        }
        setUltimas(m); setVisitas(n)
      })
  }, [profile, versao])

  const sumidos = useMemo(() => clientes
    .filter((c) => { const u = ultimas.get(c.id); return u && differenceInDays(new Date(), new Date(u)) >= DIAS_SUMIDO })
    .sort((a, b) => ultimas.get(a.id)!.localeCompare(ultimas.get(b.id)!)), [clientes, ultimas])
  const [form, setForm] = useState<Partial<Cliente> | null>(null)
  const [ver, setVer] = useState<Cliente | null>(null)

  const lista = useMemo(() => {
    const b = busca.toLowerCase()
    const l = (filtro === 'sumidos' ? sumidos : clientes).filter((c) => !b || c.nome.toLowerCase().includes(b) || (c.telefone || '').includes(b))
    if (filtro === 'sumidos' || ordem === 'nome') return l
    return [...l].sort((x, y) => ordem === 'frequentes'
      ? (visitas.get(y.id) || 0) - (visitas.get(x.id) || 0) || x.nome.localeCompare(y.nome)
      : (ultimas.get(y.id) || '').localeCompare(ultimas.get(x.id) || '') || x.nome.localeCompare(y.nome))
  }, [clientes, sumidos, filtro, busca, ordem, visitas, ultimas])

  // agrupa por letra
  const grupos = useMemo(() => {
    const m = new Map<string, Cliente[]>()
    if (ordem !== 'nome') return [[ordem === 'frequentes' ? 'Mais frequentes' : 'Vieram por último', lista]] as [string, Cliente[]][]
    for (const c of lista) { const l = c.nome[0]?.toUpperCase() || '#'; m.set(l, [...(m.get(l) || []), c]) }
    return [...m.entries()]
  }, [lista, ordem])

  function exportar() {
    baixarCSV(`malazarte-clientes-${fmt(new Date(), 'yyyy-MM-dd')}.csv`, [
      ['Nome', 'WhatsApp', 'Aniversário', 'Última visita', 'Preferências'],
      ...[...clientes].sort((a, b) => a.nome.localeCompare(b.nome)).map((c) => [
        c.nome, c.telefone || '', c.aniversario ? fmt(c.aniversario + 'T12:00:00', 'dd/MM/yyyy') : '',
        ultimas.get(c.id) ? fmt(ultimas.get(c.id)!, 'dd/MM/yyyy') : '', c.observacoes || '',
      ]),
    ])
  }

  return (
    <div>
      <PageHeader
        titulo="Meus clientes" sub={`${clientes.length} cadastrados`}
        acao={<div className="flex gap-2">
          {clientes.length > 0 && <Button variant="outline" onClick={exportar} aria-label="Baixar lista de clientes"><Download className="h-5 w-5" /> <span className="hidden sm:inline">Exportar</span></Button>}
          <Button onClick={() => setForm({})}><UserPlus className="h-5 w-5" /> <span className="hidden sm:inline">Novo cliente</span></Button>
        </div>}
      />
      <div className="relative mb-4">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400" />
        <input className="input pl-10" placeholder="Buscar por nome ou telefone" value={busca} onChange={(e) => setBusca(e.target.value)} />
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Segmented value={filtro} onChange={setFiltro} options={[
          { value: 'todos', label: 'Todos' },
          { value: 'sumidos', label: <>Sumidos {sumidos.length > 0 && <span className="grid place-items-center h-5 min-w-5 px-1 rounded-full bg-gold-500/20 text-gold-300 text-[11px] font-bold">{sumidos.length}</span>}</> },
        ]} />
        {filtro === 'todos' && (
          <select aria-label="Ordenar clientes" value={ordem} onChange={(e) => setOrdem(e.target.value as typeof ordem)}
            className="h-10 rounded-xl bg-ink-800 border border-ink-700 px-2 text-sm text-ink-200">
            <option value="nome">A–Z</option>
            <option value="recentes">Recentes</option>
            <option value="frequentes">Frequentes</option>
          </select>
        )}
        {filtro === 'sumidos' && <p className="w-full text-xs text-ink-400">Clientes que não vêm há {DIAS_SUMIDO} dias ou mais. Chame no WhatsApp para voltar.</p>}
      </div>

      {filtro === 'sumidos' ? (
        lista.length === 0 ? (
          <Vazio icon={<Users />} titulo="Ninguém sumido" texto={`Todos os seus clientes vieram nos últimos ${DIAS_SUMIDO} dias.`} />
        ) : (
          <div className="card divide-y divide-ink-700">
            {lista.map((c) => {
              const wa = waLink(c.telefone, `Olá ${c.nome.split(' ')[0]}! Tudo bem? Faz um tempinho que você não passa aqui na Malazarte 💈 Bora dar aquele trato no visual? Me fala um dia e horário que eu já reservo pra você!`)
              return (
                <div key={c.id} className="flex items-center gap-3 px-4 py-3">
                  <button onClick={() => setVer(c)} className="flex-1 min-w-0 flex items-center gap-3 text-left">
                    <Avatar nome={c.nome} cor="#2a2a2a" />
                    <div className="min-w-0">
                      <p className="font-medium truncate">{c.nome}</p>
                      <p className="text-xs text-amber-400/90 flex items-center gap-1"><Clock className="h-3 w-3" /> Última vez {quando(ultimas.get(c.id))}</p>
                    </div>
                  </button>
                  {wa
                    ? <a href={wa} target="_blank" rel="noreferrer" className="h-9 px-3 rounded-xl text-sm font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 inline-flex items-center gap-1.5"><MessageCircle className="h-4 w-4" /> Chamar</a>
                    : <span className="text-xs text-ink-500">sem telefone</span>}
                </div>
              )
            })}
          </div>
        )
      ) : clientes.length === 0 ? (
        <Vazio icon={<Users />} titulo="Nenhum cliente ainda" texto="Cadastre aqui ou direto na hora de agendar." acao={<Button onClick={() => setForm({})}>Cadastrar cliente</Button>} />
      ) : (
        <div className="space-y-4">
          {grupos.map(([letra, cs]) => (
            <div key={letra}>
              <p className="text-xs font-bold text-gold-500 mb-1.5 px-1">{letra}</p>
              <div className="card divide-y divide-ink-700">
                {cs.map((c) => (
                  <button key={c.id} onClick={() => setVer(c)} className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-ink-800 first:rounded-t-2xl last:rounded-b-2xl">
                    <Avatar nome={c.nome} cor="#2a2a2a" />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{c.nome}</p>
                      <p className="text-xs text-ink-400">{c.telefone || 'sem telefone'}{ultimas.has(c.id) && <> · última vez {quando(ultimas.get(c.id))}{ordem === 'frequentes' && ` · ${visitas.get(c.id)} ${visitas.get(c.id) === 1 ? 'visita' : 'visitas'}`}</>}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <FormCliente valor={form} onClose={() => setForm(null)} />
      <FichaCliente cliente={ver} onClose={() => setVer(null)} onEditar={(c) => { setVer(null); setForm(c) }} />
    </div>
  )
}

function FormCliente({ valor, onClose }: { valor: Partial<Cliente> | null; onClose: () => void }) {
  const { atualizar, clientes } = useData()
  const toast = useToast()
  const [c, setC] = useState<Partial<Cliente>>({})
  const [salvando, setSalvando] = useState(false)
  useEffect(() => { if (valor) setC(valor) }, [valor])

  const dig = soDigitos(c.telefone || '')
  const mesmoTel = dig.length >= 8 ? clientes.find((x) => x.id !== c.id && soDigitos(x.telefone || '').slice(-8) === dig.slice(-8)) : undefined
  const mesmoNome = c.nome?.trim() ? clientes.find((x) => x.id !== c.id && x.nome.trim().toLowerCase() === c.nome!.trim().toLowerCase()) : undefined

  async function salvar() {
    if (!c.nome?.trim()) return toast('Informe o nome', 'erro')
    if (dig.length > 0 && dig.length < 10) return toast('Coloque o DDD e o número completo', 'erro')
    if (mesmoTel && !confirm(`${mesmoTel.nome} já está cadastrado com esse WhatsApp. Salvar mesmo assim?`)) return
    setSalvando(true)
    const dados = { nome: c.nome.trim(), telefone: c.telefone || null, aniversario: c.aniversario || null, observacoes: c.observacoes || null }
    const { error } = c.id ? await supabase.from('clientes').update(dados).eq('id', c.id) : await supabase.from('clientes').insert(dados)
    setSalvando(false)
    if (error) return toast(erroAmigavel(error), 'erro')
    toast('Cliente salvo'); atualizar(); onClose()
  }

  return (
    <Sheet open={!!valor} onClose={onClose} title={c.id ? 'Editar cliente' : 'Novo cliente'}
      footer={<Button className="w-full" size="lg" onClick={salvar} loading={salvando}>Salvar</Button>}>
      <div className="space-y-3">
        <Field label="Nome"><input className="input" autoFocus value={c.nome || ''} onChange={(e) => setC({ ...c, nome: e.target.value })} /></Field>
        {mesmoNome && !mesmoTel && <p className="text-xs text-amber-300 -mt-1">Já existe um cliente chamado {mesmoNome.nome}{mesmoNome.telefone ? ` (${mesmoNome.telefone})` : ''}. Confira se não é a mesma pessoa.</p>}
        <Field label="WhatsApp"><input className="input" inputMode="tel" value={c.telefone || ''} onChange={(e) => setC({ ...c, telefone: mascaraTelefone(e.target.value) })} /></Field>
        {mesmoTel && <p className="text-xs text-amber-300 -mt-1">Esse WhatsApp já é de {mesmoTel.nome}. Para não duplicar, edite o cadastro que já existe.</p>}
        <Field label="Aniversário"><input className="input" type="date" value={c.aniversario || ''} onChange={(e) => setC({ ...c, aniversario: e.target.value })} /></Field>
        <Field label="Preferências"><textarea className="input min-h-[80px]" placeholder="Ex.: degradê na 1, não gosta de navalha" value={c.observacoes || ''} onChange={(e) => setC({ ...c, observacoes: e.target.value })} /></Field>
      </div>
    </Sheet>
  )
}

function FichaCliente({ cliente, onClose, onEditar }: { cliente: Cliente | null; onClose: () => void; onEditar: (c: Cliente) => void }) {
  const { versao, atualizar } = useData()
  const acoes = useAcoes()
  const toast = useToast()
  const [ags, setAgs] = useState<Agendamento[] | null>(null)
  const [vendas, setVendas] = useState<VendaProduto[]>([])

  useEffect(() => {
    if (!cliente) return
    setAgs(null)
    Promise.all([
      supabase.from('agendamentos').select('*').eq('cliente_id', cliente.id).order('inicio', { ascending: false }).limit(50),
      supabase.from('vendas_produtos').select('*').eq('cliente_id', cliente.id).order('created_at', { ascending: false }).limit(50),
    ]).then(([a, v]) => { setAgs((a.data || []) as Agendamento[]); setVendas((v.data || []) as VendaProduto[]) })
  }, [cliente, versao])

  if (!cliente) return <Sheet open={false} onClose={onClose}>{null}</Sheet>

  const feitos = (ags || []).filter((a) => a.status === 'concluido')
  const gasto = feitos.reduce((s, a) => s + totalAgendamento(a), 0) + vendas.reduce((s, v) => s + v.quantidade * Number(v.preco_unit), 0)
  const ultima = feitos[0]?.concluido_em
  const proximo = (ags || []).filter((x) => (x.status === 'agendado' || x.status === 'confirmado') && new Date(x.fim) > new Date())
    .sort((x, y) => x.inicio.localeCompare(y.inicio))[0]
  const wa = waLink(cliente.telefone, `Olá ${cliente.nome.split(' ')[0]}! Aqui é da Malazarte Barbearia 💈`)

  async function apagar() {
    if (!confirm(`Apagar ${cliente!.nome}? O histórico financeiro continua salvo.`)) return
    const { error } = await supabase.from('clientes').delete().eq('id', cliente!.id)
    if (error) return toast(erroAmigavel(error), 'erro')
    toast('Cliente apagado'); atualizar(); onClose()
  }

  return (
    <Sheet open onClose={onClose} title={cliente.nome} wide>
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-2">
          <Mini label="Visitas" valor={String(feitos.length)} />
          <Mini label="Total gasto" valor={brl(gasto)} />
          <Mini label="Última vez" valor={haQuanto(ultima)} />
        </div>
        {(() => {
          const faltas = (ags || []).filter((x) => x.status === 'faltou').length
          return faltas > 0 ? (
            <p className="text-sm text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3 py-2">
              Faltou {faltas} {faltas === 1 ? 'vez' : 'vezes'} sem avisar{feitos.length ? ` (veio ${feitos.length})` : ''}. Vale confirmar pelo WhatsApp antes.
            </p>
          ) : null
        })()}
        {proximo ? (
          <button onClick={() => { onClose(); acoes.abrir(proximo) }} className="w-full flex items-center gap-3 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-2.5 text-left">
            <CalendarPlus className="h-4 w-4 text-sky-300 shrink-0" />
            <span className="flex-1 text-sm"><span className="text-sky-200">Próximo horário:</span> <b className="first-letter:uppercase">{fmt(proximo.inicio, "EEEE, dd/MM 'às' HH:mm")}</b> <span className="text-ink-400">· {proximo.servico_nome}</span></span>
          </button>
        ) : feitos.length > 0 && <p className="text-xs text-ink-400">Sem próximo horário marcado.</p>}
        {cliente.observacoes && <p className="text-sm text-ink-300 italic">“{cliente.observacoes}”</p>}

        <div className="grid grid-cols-2 gap-2">
          <Button onClick={() => { onClose(); acoes.novo({ cliente }) }}><CalendarPlus className="h-4 w-4" /> Agendar</Button>
          <Button variant="outline" onClick={() => { onClose(); acoes.vender(cliente) }}><ShoppingBag className="h-4 w-4" /> Registrar compra</Button>
          {wa && <a href={wa} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300"><MessageCircle className="h-4 w-4" /> WhatsApp</a>}
          <Button variant="soft" onClick={() => onEditar(cliente)}><Pencil className="h-4 w-4" /> Editar</Button>
        </div>

        <section>
          <p className="label">Histórico</p>
          {!ags ? <Carregando /> : ags.length === 0 && vendas.length === 0 ? (
            <p className="text-sm text-ink-400">Ainda sem atendimentos.</p>
          ) : (
            <div className="space-y-1.5">
              {ags.map((a) => (
                <button key={a.id} onClick={() => { onClose(); acoes.abrir(a) }} className="w-full flex items-center justify-between rounded-xl bg-ink-800 px-3 py-2 text-left">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{a.servico_nome}</p>
                    <p className="text-xs text-ink-400">{fmt(a.inicio, "dd/MM/yy 'às' HH:mm")}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm tabular-nums">{brl(totalAgendamento(a))}</p>
                    <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border', STATUS[a.status].cor)}>{STATUS[a.status].label}</span>
                  </div>
                </button>
              ))}
              {vendas.map((v) => (
                <div key={v.id} className="flex items-center justify-between rounded-xl bg-ink-800/60 px-3 py-2">
                  <div>
                    <p className="text-sm"><ShoppingBag className="inline h-3.5 w-3.5 text-gold-400 mr-1" />{v.quantidade}× {v.produto_nome}</p>
                    <p className="text-xs text-ink-400">{fmt(v.created_at, 'dd/MM/yy')}</p>
                  </div>
                  <p className="text-sm tabular-nums">{brl(v.quantidade * Number(v.preco_unit))}</p>
                </div>
              ))}
            </div>
          )}
        </section>
        <button onClick={apagar} className="text-sm text-rose-300/80 flex items-center gap-1.5"><Trash2 className="h-4 w-4" /> Apagar cliente</button>
      </div>
    </Sheet>
  )
}

function Mini({ label, valor }: { label: string; valor: string }) {
  return (
    <div className="rounded-xl bg-ink-800 p-3 text-center">
      <p className="text-[11px] uppercase tracking-wider text-ink-400">{label}</p>
      <p className="font-display font-bold mt-0.5 gold-text">{valor}</p>
    </div>
  )
}
