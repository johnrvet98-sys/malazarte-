import { createContext, useCallback, useContext, useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { X, Loader2, CheckCircle2, AlertCircle } from 'lucide-react'
import { cn, iniciais } from '../lib/utils'

/* ---------------- Botão ---------------- */
type Variant = 'gold' | 'ghost' | 'outline' | 'danger' | 'soft'
export function Button({
  variant = 'gold', size = 'md', loading, className, children, ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' | 'lg'; loading?: boolean }) {
  const v: Record<Variant, string> = {
    gold: 'gold-bg text-ink-950 font-semibold shadow-gold hover:brightness-110',
    ghost: 'text-neutral-200 hover:bg-ink-700',
    outline: 'border border-ink-600 text-neutral-100 hover:border-gold-500 hover:text-gold-300',
    danger: 'bg-rose-500/10 text-rose-300 border border-rose-500/30 hover:bg-rose-500/20',
    soft: 'bg-ink-700 text-neutral-100 hover:bg-ink-600',
  }
  const s = { sm: 'h-8 px-3 text-sm rounded-lg', md: 'h-11 px-4 text-[15px] rounded-xl', lg: 'h-12 px-5 text-base rounded-xl' }
  return (
    <button
      {...p}
      disabled={p.disabled || loading}
      className={cn('inline-flex items-center justify-center gap-2 transition active:scale-[.97] disabled:opacity-50 disabled:pointer-events-none', v[variant], s[size], className)}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  )
}

/* ---------------- Campo ---------------- */
export function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn('block', className)}>
      <span className="label">{label}</span>
      {children}
    </label>
  )
}

/* ---------------- Sheet (baixo no celular, centro no PC) ---------------- */
export function Sheet({
  open, onClose, title, children, footer, wide,
}: { open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', h); document.body.style.overflow = '' }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm animate-fade" onClick={onClose} />
      <div className={cn(
        'relative w-full max-h-[92vh] flex flex-col bg-ink-850 border border-ink-700 rounded-t-3xl sm:rounded-3xl animate-up',
        wide ? 'sm:max-w-2xl' : 'sm:max-w-lg',
      )}>
        <div className="sm:hidden mx-auto mt-2.5 h-1 w-10 rounded-full bg-ink-600" />
        {title && (
          <div className="flex items-center justify-between px-5 pt-4 pb-3">
            <h2 className="font-display text-xl font-semibold">{title}</h2>
            <button onClick={onClose} className="p-2 -mr-2 rounded-full text-ink-300 hover:bg-ink-700" aria-label="Fechar">
              <X className="h-5 w-5" />
            </button>
          </div>
        )}
        <div className="flex-1 overflow-y-auto px-5 pb-5">{children}</div>
        {footer && <div className="border-t border-ink-700 px-5 py-4 pb-safe">{footer}</div>}
      </div>
    </div>
  )
}

/* ---------------- Avatar ---------------- */
export function Avatar({ nome, cor = '#D4AF37', size = 36 }: { nome: string; cor?: string; size?: number }) {
  return (
    <div
      className="shrink-0 rounded-full grid place-items-center font-semibold text-ink-950"
      style={{ width: size, height: size, background: cor, fontSize: size * 0.38 }}
    >
      {iniciais(nome)}
    </div>
  )
}

/* ---------------- Vazio / carregando ---------------- */
export function Vazio({ icon, titulo, texto, acao }: { icon: ReactNode; titulo: string; texto?: string; acao?: ReactNode }) {
  return (
    <div className="card p-8 text-center flex flex-col items-center gap-2">
      <div className="h-12 w-12 rounded-2xl bg-gold-500/10 text-gold-400 grid place-items-center mb-1">{icon}</div>
      <p className="font-display text-lg font-semibold">{titulo}</p>
      {texto && <p className="text-sm text-ink-300 max-w-xs">{texto}</p>}
      {acao && <div className="mt-3">{acao}</div>}
    </div>
  )
}

export function Carregando() {
  return (
    <div className="py-16 grid place-items-center text-gold-400">
      <Loader2 className="h-6 w-6 animate-spin" />
    </div>
  )
}

/* ---------------- Cabeçalho de página ---------------- */
export function PageHeader({ titulo, sub, acao }: { titulo: string; sub?: string; acao?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-3 mb-5">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">{titulo}</h1>
        {sub && <p className="text-sm text-ink-300 mt-0.5">{sub}</p>}
      </div>
      {acao}
    </div>
  )
}

/* ---------------- Segmentado ---------------- */
export function Segmented<T extends string>({ value, onChange, options }: {
  value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]
}) {
  return (
    <div className="inline-flex p-1 rounded-xl bg-ink-800 border border-ink-700">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'px-3.5 h-8 rounded-lg text-sm font-medium transition inline-flex items-center gap-1.5',
            value === o.value ? 'gold-bg text-ink-950' : 'text-ink-300 hover:text-neutral-100',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/* ---------------- Toast ---------------- */
type Acao = { rotulo: string; fn: () => void }
type Toast = { id: number; texto: string; tipo: 'ok' | 'erro'; acao?: Acao }
const ToastCtx = createContext<(texto: string, tipo?: 'ok' | 'erro', acao?: Acao) => void>(() => {})

export function ToastProvider({ children }: { children: ReactNode }) {
  const [lista, setLista] = useState<Toast[]>([])
  const toast = useCallback((texto: string, tipo: 'ok' | 'erro' = 'ok', acao?: Acao) => {
    const id = Date.now() + Math.random()
    setLista((l) => [...l, { id, texto, tipo, acao }])
    setTimeout(() => setLista((l) => l.filter((t) => t.id !== id)), acao ? 7000 : 3500)
  }, [])
  return (
    <ToastCtx.Provider value={toast}>
      {children}
      <div className="fixed z-[60] top-4 inset-x-0 flex flex-col items-center gap-2 pointer-events-none px-4">
        {lista.map((t) => (
          <div key={t.id} className={cn(
            'pointer-events-auto animate-up flex items-center gap-2 rounded-xl px-4 py-3 text-sm shadow-xl border max-w-md',
            t.tipo === 'ok' ? 'bg-ink-800 border-gold-500/40 text-neutral-100' : 'bg-rose-950 border-rose-500/40 text-rose-100',
          )}>
            {t.tipo === 'ok' ? <CheckCircle2 className="h-4 w-4 text-gold-400" /> : <AlertCircle className="h-4 w-4 text-rose-300" />}
            <span className="flex-1">{t.texto}</span>
            {t.acao && (
              <button onClick={() => { t.acao!.fn(); setLista((l) => l.filter((x) => x.id !== t.id)) }}
                className="shrink-0 ml-1 rounded-lg gold-bg text-ink-950 text-xs font-semibold px-2.5 py-1.5">{t.acao.rotulo}</button>
            )}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}
export const useToast = () => useContext(ToastCtx)

/* ---------------- Stepper de quantidade ---------------- */
export function Qtd({ valor, onChange, max }: { valor: number; onChange: (n: number) => void; max?: number }) {
  return (
    <div className="inline-flex items-center rounded-lg border border-ink-600 bg-ink-800">
      <button className="h-8 w-8 text-lg text-ink-300 hover:text-gold-300" onClick={() => onChange(Math.max(0, valor - 1))}>−</button>
      <span className="w-7 text-center text-sm font-semibold tabular-nums">{valor}</span>
      <button
        className="h-8 w-8 text-lg text-ink-300 hover:text-gold-300 disabled:opacity-30"
        disabled={max !== undefined && valor >= max}
        onClick={() => onChange(valor + 1)}
      >+</button>
    </div>
  )
}

/* ---------------- Pergunta (mensagem flutuante Sim / Não) ---------------- */
export function Pergunta({ open, titulo, texto, icone, sim = 'Sim', nao = 'Não', onSim, onNao, onFechar, carregando }: {
  open: boolean; titulo: string; texto?: ReactNode; icone?: ReactNode; sim?: string; nao?: string
  onSim: () => void; onNao: () => void; onFechar?: () => void; carregando?: boolean
}) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[55] flex items-center justify-center p-6">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm animate-fade" onClick={onFechar || onNao} />
      <div className="relative w-full max-w-sm rounded-3xl border border-gold-500/40 bg-ink-850 p-6 text-center shadow-gold animate-up">
        {icone && <div className="mx-auto mb-3 grid place-items-center">{icone}</div>}
        <p className="font-display text-xl font-bold">{titulo}</p>
        {texto && <div className="text-sm text-ink-300 mt-1.5">{texto}</div>}
        <div className="grid grid-cols-2 gap-3 mt-5">
          <Button variant="soft" size="lg" onClick={onNao} disabled={carregando}>{nao}</Button>
          <Button size="lg" onClick={onSim} loading={carregando}>{sim}</Button>
        </div>
      </div>
    </div>
  )
}
