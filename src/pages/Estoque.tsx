import { useEffect, useMemo, useState } from 'react'
import { Plus, Package, Search, AlertTriangle, ShoppingBag, MessageCircle, Copy } from 'lucide-react'
import { supabase, erroAmigavel } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { useData } from '../hooks/useData'
import { useAcoes } from '../components/Acoes'
import type { Produto } from '../lib/types'
import { brl, cn } from '../lib/utils'
import { Button, Field, PageHeader, Segmented, Sheet, Vazio, useToast } from '../components/ui'

const CATEGORIAS = ['Pomada', 'Cera', 'Óleo de barba', 'Balm', 'Shampoo', 'Creme', 'Gel', 'Pós-barba', 'Bebida', 'Outros']

export default function Estoque() {
  const { produtos, atualizar } = useData()
  const acoes = useAcoes()
  const toast = useToast()
  const [busca, setBusca] = useState('')
  const [filtro, setFiltro] = useState<'todos' | 'baixo'>('todos')
  const [form, setForm] = useState<Partial<Produto> | null>(null)

  const lista = useMemo(() => produtos.filter((p) =>
    (!busca || p.nome.toLowerCase().includes(busca.toLowerCase()) || (p.categoria || '').toLowerCase().includes(busca.toLowerCase())) &&
    (filtro === 'todos' || p.quantidade <= p.estoque_minimo)), [produtos, busca, filtro])

  const baixos = produtos.filter((p) => p.ativo && p.quantidade <= p.estoque_minimo).length
  const valorEstoque = produtos.reduce((s, p) => s + p.quantidade * Number(p.preco), 0)
  const unidades = produtos.reduce((s, p) => s + p.quantidade, 0)

  async function ajustar(p: Produto, delta: number) {
    const nova = Math.max(0, p.quantidade + delta)
    const { error } = await supabase.from('produtos').update({ quantidade: nova }).eq('id', p.id)
    if (error) return toast(erroAmigavel(error), 'erro')
    atualizar()
  }

  return (
    <div>
      <PageHeader titulo="Estoque" sub="Produtos da barbearia"
        acao={
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => acoes.vender(null)}><ShoppingBag className="h-4 w-4" /> <span className="hidden sm:inline">Vender</span></Button>
            <Button onClick={() => setForm({ quantidade: 0, estoque_minimo: 2, ativo: true })}><Plus className="h-5 w-5" /> <span className="hidden sm:inline">Produto</span></Button>
          </div>
        } />

      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="card p-3.5"><p className="text-[11px] uppercase tracking-wider text-ink-400">Produtos</p><p className="font-display text-xl font-bold">{produtos.length}</p></div>
        <div className="card p-3.5"><p className="text-[11px] uppercase tracking-wider text-ink-400">Unidades</p><p className="font-display text-xl font-bold">{unidades}</p></div>
        <div className="card p-3.5"><p className="text-[11px] uppercase tracking-wider text-ink-400">Em estoque</p><p className="font-display text-base sm:text-xl font-bold gold-text truncate" title={brl(valorEstoque)}>{valorEstoque >= 1000 ? `R$ ${(valorEstoque / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil` : brl(valorEstoque)}</p></div>
      </div>

      <div className="flex flex-wrap gap-3 mb-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400" />
          <input className="input pl-10" placeholder="Buscar produto" value={busca} onChange={(e) => setBusca(e.target.value)} />
        </div>
        <Segmented value={filtro} onChange={setFiltro} options={[
          { value: 'todos', label: 'Todos' },
          { value: 'baixo', label: <>Baixo {baixos > 0 && <span className="ml-1 rounded-full bg-rose-500 text-white text-[10px] px-1.5">{baixos}</span>}</> },
        ]} />
      </div>

      {filtro === 'baixo' && baixos > 0 && (() => {
        const lista = produtos.filter((p) => p.ativo && p.quantidade <= p.estoque_minimo).sort((a, b) => a.nome.localeCompare(b.nome))
        const texto = `*Reposição Malazarte Barbearia*\n\n${lista.map((p) => `• ${p.nome} (tem ${p.quantidade}, mínimo ${p.estoque_minimo})`).join('\n')}`
        return (
          <div className="card p-3 mb-4 flex flex-wrap items-center gap-2">
            <p className="text-sm text-ink-300 flex-1 min-w-[180px]">Lista de reposição com {lista.length} {lista.length === 1 ? 'produto' : 'produtos'}</p>
            <a href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noreferrer" className="h-9 px-3 rounded-xl text-sm font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 inline-flex items-center gap-1.5"><MessageCircle className="h-4 w-4" /> Mandar no WhatsApp</a>
            <button onClick={() => { navigator.clipboard?.writeText(texto.replace(/\*/g, '')).then(() => toast('Lista copiada'), () => toast('Não deu para copiar', 'erro')) }} className="h-9 px-3 rounded-xl text-sm font-semibold border border-ink-600 text-ink-200 inline-flex items-center gap-1.5"><Copy className="h-4 w-4" /> Copiar</button>
          </div>
        )
      })()}

      {produtos.length === 0 ? (
        <Vazio icon={<Package />} titulo="Estoque vazio" texto="Cadastre pomadas, cremes, óleos… Eles aparecem na hora de fechar o atendimento." acao={<Button onClick={() => setForm({ quantidade: 0, estoque_minimo: 2, ativo: true })}>Cadastrar produto</Button>} />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {lista.map((p) => {
            const baixo = p.quantidade <= p.estoque_minimo
            return (
              <div key={p.id} className={cn('card p-4', baixo && 'border-rose-500/40', !p.ativo && 'opacity-50')}>
                <button className="w-full text-left" onClick={() => setForm(p)}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{p.nome}</p>
                      <p className="text-xs text-ink-400">{p.categoria || 'Sem categoria'}</p>
                    </div>
                    <span className="font-display font-bold gold-text">{brl(p.preco)}</span>
                  </div>
                </button>
                <div className="mt-3 flex items-center justify-between">
                  <span className={cn('text-sm flex items-center gap-1.5', baixo ? 'text-rose-300' : 'text-ink-300')}>
                    {baixo && <AlertTriangle className="h-4 w-4" />}
                    <b className="tabular-nums text-base">{p.quantidade}</b> un.
                  </span>
                  <div className="flex gap-1.5">
                    <button onClick={() => ajustar(p, -1)} className="h-8 w-8 rounded-lg bg-ink-700 hover:bg-ink-600">−</button>
                    <button onClick={() => ajustar(p, 1)} className="h-8 w-8 rounded-lg bg-ink-700 hover:bg-ink-600">+</button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <FormProduto valor={form} onClose={() => setForm(null)} />
    </div>
  )
}

function FormProduto({ valor, onClose }: { valor: Partial<Produto> | null; onClose: () => void }) {
  const { isAdmin } = useAuth()
  const { atualizar } = useData()
  const toast = useToast()
  const [p, setP] = useState<Partial<Produto>>({})
  const [preco, setPreco] = useState('')
  const [salvando, setSalvando] = useState(false)
  useEffect(() => { if (valor) { setP(valor); setPreco(valor.preco != null ? String(valor.preco).replace('.', ',') : '') } }, [valor])

  async function salvar() {
    if (!p.nome?.trim()) return toast('Informe o nome do produto', 'erro')
    const pr = Number(preco.replace(/\./g, '').replace(',', '.'))
    if (isNaN(pr)) return toast('Preço inválido', 'erro')
    setSalvando(true)
    const dados = { nome: p.nome.trim(), categoria: p.categoria || null, preco: pr, quantidade: Number(p.quantidade) || 0, estoque_minimo: Number(p.estoque_minimo) || 0, ativo: p.ativo ?? true }
    const { error } = p.id ? await supabase.from('produtos').update(dados).eq('id', p.id) : await supabase.from('produtos').insert(dados)
    setSalvando(false)
    if (error) return toast(erroAmigavel(error), 'erro')
    toast('Produto salvo'); atualizar(); onClose()
  }
  async function apagar() {
    if (!p.id || !confirm('Apagar este produto?')) return
    const { error } = await supabase.from('produtos').delete().eq('id', p.id)
    if (error) return toast(erroAmigavel(error), 'erro')
    toast('Produto apagado'); atualizar(); onClose()
  }

  return (
    <Sheet open={!!valor} onClose={onClose} title={p.id ? 'Editar produto' : 'Novo produto'}
      footer={<Button className="w-full" size="lg" onClick={salvar} loading={salvando}>Salvar</Button>}>
      <div className="space-y-4">
        <Field label="Nome"><input className="input" placeholder="Ex.: Pomada Efeito Matte 120g" value={p.nome || ''} onChange={(e) => setP({ ...p, nome: e.target.value })} /></Field>
        <div>
          <span className="label">Categoria</span>
          <div className="flex flex-wrap gap-2">
            {CATEGORIAS.map((c) => (
              <button key={c} className={cn('chip !py-1', p.categoria === c && 'chip-on')} onClick={() => setP({ ...p, categoria: c })}>{c}</button>
            ))}
          </div>
        </div>
        <Field label="Preço de venda (R$)"><input className="input text-lg font-semibold" inputMode="decimal" placeholder="0,00" value={preco} onChange={(e) => setPreco(e.target.value)} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Quantidade"><input className="input" type="number" min={0} value={p.quantidade ?? 0} onChange={(e) => setP({ ...p, quantidade: Number(e.target.value) })} /></Field>
          <Field label="Avisar com"><input className="input" type="number" min={0} value={p.estoque_minimo ?? 2} onChange={(e) => setP({ ...p, estoque_minimo: Number(e.target.value) })} /></Field>
        </div>
        <label className="flex items-center justify-between rounded-xl bg-ink-800 px-4 py-3">
          <span className="text-sm">Disponível para venda</span>
          <input type="checkbox" className="h-5 w-5 accent-[#D4AF37]" checked={p.ativo ?? true} onChange={(e) => setP({ ...p, ativo: e.target.checked })} />
        </label>
        {p.id && isAdmin && <button onClick={apagar} className="text-sm text-rose-300/80">Apagar produto</button>}
      </div>
    </Sheet>
  )
}
