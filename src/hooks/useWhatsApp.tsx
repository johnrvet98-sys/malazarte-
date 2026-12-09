import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { supabase } from '../lib/supabase'
import { waLink } from '../lib/utils'
import { useToast } from '../components/ui'

const URL_WA = (import.meta.env.VITE_WHATSAPP_URL as string | undefined)?.replace(/\/$/, '')
export const whatsappConfigurado = Boolean(URL_WA)

export type StatusWA = 'desconectado' | 'aguardando_qr' | 'conectado'
interface Estado { status: StatusWA; qr: string | null; numero: string | null }

interface Ctx extends Estado {
  configurado: boolean
  online: boolean
  carregando: boolean
  conectar: () => Promise<void>
  desconectar: () => Promise<void>
  atualizar: () => Promise<void>
  /** Envia pelo WhatsApp conectado do barbeiro; se não estiver conectado, abre o WhatsApp com a mensagem pronta. */
  mandar: (telefone: string | null | undefined, texto: string) => Promise<void>
  acompanhar: (sim: boolean) => void
}

const C = createContext<Ctx>(null as unknown as Ctx)

async function chamar(caminho: string, metodo = 'GET', corpo?: unknown) {
  const { data } = await supabase.auth.getSession()
  const r = await fetch(`${URL_WA}${caminho}`, {
    method: metodo,
    headers: { Authorization: `Bearer ${data.session?.access_token ?? ''}`, 'Content-Type': 'application/json' },
    body: corpo ? JSON.stringify(corpo) : undefined,
  })
  const j = await r.json().catch(() => ({}))
  if (!r.ok || j.ok === false) throw new Error(j.erro || `Erro ${r.status}`)
  return j
}

export function WhatsAppProvider({ children }: { children: ReactNode }) {
  const toast = useToast()
  const [e, setE] = useState<Estado>({ status: 'desconectado', qr: null, numero: null })
  const [online, setOnline] = useState(true)
  const [carregando, setCarregando] = useState(false)
  const [rapido, setRapido] = useState(false) // tela do QR aberta → consulta a cada 3s
  const vivo = useRef(true)

  const atualizar = useCallback(async () => {
    if (!URL_WA) return
    try {
      const j = await chamar('/api/whatsapp')
      if (vivo.current) { setE({ status: j.status, qr: j.qr, numero: j.numero }); setOnline(true) }
    } catch {
      if (vivo.current) setOnline(false)
    }
  }, [])

  useEffect(() => {
    vivo.current = true
    atualizar()
    const ms = rapido || e.status === 'aguardando_qr' ? 3000 : 60000
    const t = setInterval(atualizar, ms)
    return () => { vivo.current = false; clearInterval(t) }
  }, [atualizar, rapido, e.status])

  const conectar = async () => {
    setCarregando(true)
    try {
      const j = await chamar('/api/whatsapp/conectar', 'POST')
      setE({ status: j.status, qr: j.qr, numero: j.numero })
    } catch (err) {
      toast((err as Error).message, 'erro')
    } finally { setCarregando(false) }
  }

  const desconectar = async () => {
    setCarregando(true)
    try {
      await chamar('/api/whatsapp/desconectar', 'POST')
      setE({ status: 'desconectado', qr: null, numero: null })
      toast('WhatsApp desconectado')
    } catch (err) {
      toast((err as Error).message, 'erro')
    } finally { setCarregando(false) }
  }

  const mandar = async (telefone: string | null | undefined, texto: string) => {
    if (URL_WA && e.status === 'conectado' && telefone) {
      try {
        await chamar('/api/whatsapp/enviar', 'POST', { telefone, texto })
        toast('Mensagem enviada pelo seu WhatsApp ✓')
        return
      } catch (err) {
        toast(`Não deu para enviar direto (${(err as Error).message}). Abrindo o WhatsApp…`, 'erro')
      }
    }
    const l = waLink(telefone, texto)
    if (l) window.open(l, '_blank')
    else toast('Cliente sem telefone cadastrado', 'erro')
  }

  return (
    <C.Provider value={{ ...e, configurado: whatsappConfigurado, online, carregando, conectar, desconectar, atualizar, mandar, acompanhar: setRapido }}>
      {children}
    </C.Provider>
  )
}

export const useWhatsApp = () => useContext(C)
