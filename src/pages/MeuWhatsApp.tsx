import { useEffect, useState } from 'react'
import { MessageCircle, Smartphone, Link2Off, Loader2, BellRing, Send, CheckCircle2, WifiOff, QrCode } from 'lucide-react'
import { supabase, erroAmigavel } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { useWhatsApp } from '../hooks/useWhatsApp'
import { cn, mascaraTelefone } from '../lib/utils'
import { Button, PageHeader, useToast } from '../components/ui'

export const MSG_PADRAO =
  'Olá {cliente}! 💈 Passando para lembrar do seu horário na *Malazarte Barbearia* {quando} às *{hora}* ({servico}) com {barbeiro}.\n\nResponda *1* para confirmar ✅'

const ANTECEDENCIAS = [
  { min: 30, label: '30 min' }, { min: 60, label: '1 hora' }, { min: 120, label: '2 horas' },
  { min: 180, label: '3 horas' }, { min: 720, label: '12 horas' }, { min: 1440, label: '1 dia' },
]
const CAMPOS = ['{cliente}', '{hora}', '{quando}', '{servico}', '{barbeiro}']

export default function MeuWhatsApp() {
  const wa = useWhatsApp()
  const { profile, recarregarPerfil } = useAuth()
  const toast = useToast()
  const [ativo, setAtivo] = useState(true)
  const [min, setMin] = useState(120)
  const [msg, setMsg] = useState(MSG_PADRAO)
  const [salvando, setSalvando] = useState(false)

  useEffect(() => { wa.acompanhar(true); return () => wa.acompanhar(false) }, []) // eslint-disable-line
  useEffect(() => {
    if (!profile) return
    setAtivo(profile.wa_lembrete_ativo ?? true)
    setMin(profile.wa_lembrete_min ?? 120)
    setMsg(profile.wa_msg_lembrete || MSG_PADRAO)
  }, [profile])

  async function salvar() {
    if (!profile) return
    setSalvando(true)
    const { error } = await supabase.from('profiles').update({
      wa_lembrete_ativo: ativo, wa_lembrete_min: min, wa_msg_lembrete: msg.trim() === MSG_PADRAO ? null : msg.trim(),
    }).eq('id', profile.id)
    setSalvando(false)
    if (error) return toast(erroAmigavel(error), 'erro')
    toast('Lembretes salvos'); recarregarPerfil()
  }

  const exemplo = msg
    .replace(/\{cliente\}/g, 'João').replace(/\{hora\}/g, '15:30').replace(/\{quando\}/g, 'amanhã')
    .replace(/\{servico\}/g, 'Corte + Barba').replace(/\{barbeiro\}/g, profile?.nome.split(' ')[0] || 'Rafael')

  if (!wa.configurado) {
    return (
      <div className="max-w-2xl">
        <PageHeader titulo="Meu WhatsApp" />
        <div className="card p-6 text-sm text-ink-300 space-y-2">
          <p className="text-neutral-100 font-semibold flex items-center gap-2"><WifiOff className="h-5 w-5 text-gold-400" /> Servidor do WhatsApp ainda não configurado</p>
          <p>Enquanto isso, os botões de WhatsApp abrem o seu WhatsApp com a mensagem pronta para você só apertar enviar.</p>
          <p>Para conectar direto, publique a pasta <code className="text-gold-300">whatsapp-gateway</code> na Railway e coloque o endereço em <code className="text-gold-300">VITE_WHATSAPP_URL</code>.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-3xl space-y-5">
      <PageHeader titulo="Meu WhatsApp" sub="Cada barbeiro conecta o próprio número" />

      {/* Conexão */}
      <div className={cn('card p-5 sm:p-6', wa.status === 'conectado' && 'border-emerald-500/40')}>
        {!wa.online ? (
          <p className="flex items-center gap-2 text-rose-300"><WifiOff className="h-5 w-5" /> Servidor do WhatsApp fora do ar. Tente de novo em instantes.</p>
        ) : wa.status === 'conectado' ? (
          <div className="flex flex-wrap items-center gap-4">
            <div className="h-14 w-14 rounded-2xl bg-emerald-500/15 text-emerald-300 grid place-items-center"><CheckCircle2 className="h-7 w-7" /></div>
            <div className="flex-1 min-w-[200px]">
              <p className="font-display text-xl font-bold">WhatsApp conectado</p>
              <p className="text-ink-300">{wa.numero ? mascaraTelefone(wa.numero.replace(/^55/, '')) : ''} · as mensagens saem do seu número</p>
            </div>
            <Button variant="danger" onClick={() => confirm('Desconectar seu WhatsApp do app?') && wa.desconectar()} loading={wa.carregando}>
              <Link2Off className="h-4 w-4" /> Desconectar
            </Button>
          </div>
        ) : wa.status === 'aguardando_qr' && wa.qr ? (
          <div className="flex flex-col sm:flex-row gap-6 items-center">
            <img src={wa.qr} alt="QR Code do WhatsApp" className="h-60 w-60 rounded-2xl bg-white p-2 shadow-gold" />
            <div className="space-y-3 text-sm">
              <p className="font-display text-xl font-bold">Leia o QR com o seu celular</p>
              <ol className="space-y-2 text-ink-300 list-decimal pl-5">
                <li>Abra o <b className="text-neutral-100">WhatsApp</b> no celular</li>
                <li>Toque em <b className="text-neutral-100">⋮ / Configurações → Aparelhos conectados</b></li>
                <li>Toque em <b className="text-neutral-100">Conectar aparelho</b> e aponte para este código</li>
              </ol>
              <p className="text-xs text-ink-400 flex items-center gap-1.5"><Loader2 className="h-3.5 w-3.5 animate-spin" /> O código se atualiza sozinho. Se estiver no celular, abra esta tela no computador.</p>
              <Button variant="ghost" size="sm" onClick={() => wa.desconectar()}>Cancelar</Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-4">
            <div className="h-14 w-14 rounded-2xl bg-gold-500/10 text-gold-400 grid place-items-center"><Smartphone className="h-7 w-7" /></div>
            <div className="flex-1 min-w-[200px]">
              <p className="font-display text-xl font-bold">Conecte seu WhatsApp</p>
              <p className="text-ink-300 text-sm">Lembretes e confirmações saem do seu número, sem precisar abrir o WhatsApp.</p>
            </div>
            <Button onClick={wa.conectar} loading={wa.carregando}><QrCode className="h-5 w-5" /> Gerar QR Code</Button>
          </div>
        )}
      </div>

      {/* Lembretes automáticos */}
      <div className="card p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-display text-lg font-semibold flex items-center gap-2"><BellRing className="h-5 w-5 text-gold-400" /> Lembrete automático</p>
            <p className="text-sm text-ink-300">O cliente recebe antes do horário e responde <b>1</b> para confirmar — a agenda muda sozinha para <span className="text-gold-300">Confirmado</span>.</p>
          </div>
          <label className="relative inline-flex cursor-pointer shrink-0">
            <input type="checkbox" className="peer sr-only" checked={ativo} onChange={(e) => setAtivo(e.target.checked)} />
            <span className="h-7 w-12 rounded-full bg-ink-600 peer-checked:bg-gold-500 transition" />
            <span className="absolute left-1 top-1 h-5 w-5 rounded-full bg-white transition peer-checked:translate-x-5" />
          </label>
        </div>

        <div className={cn('space-y-4', !ativo && 'opacity-40 pointer-events-none')}>
          <div>
            <span className="label">Enviar com antecedência de</span>
            <div className="flex flex-wrap gap-2">
              {ANTECEDENCIAS.map((a) => (
                <button key={a.min} className={cn('chip', min === a.min && 'chip-on')} onClick={() => setMin(a.min)}>{a.label}</button>
              ))}
            </div>
          </div>
          <div>
            <span className="label">Mensagem</span>
            <textarea className="input min-h-[120px] text-sm" value={msg} onChange={(e) => setMsg(e.target.value)} />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {CAMPOS.map((c) => (
                <button key={c} className="text-xs rounded-md bg-ink-700 px-2 py-1 text-gold-300 hover:bg-ink-600" onClick={() => setMsg((m) => m + ' ' + c)}>{c}</button>
              ))}
              <button className="text-xs rounded-md px-2 py-1 text-ink-400 hover:text-neutral-100" onClick={() => setMsg(MSG_PADRAO)}>Restaurar padrão</button>
            </div>
          </div>
          <div>
            <span className="label">Como o cliente vê</span>
            <div className="rounded-2xl bg-[#0b141a] p-4">
              <div className="ml-auto max-w-[85%] rounded-xl rounded-tr-sm bg-[#005c4b] px-3 py-2 text-sm whitespace-pre-wrap text-[#e9edef]">
                {exemplo.replace(/\*(.+?)\*/g, '$1')}
              </div>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={salvar} loading={salvando}>Salvar lembretes</Button>
          {wa.status === 'conectado' && profile?.telefone && (
            <Button variant="outline" onClick={() => wa.mandar(profile.telefone, exemplo)}><Send className="h-4 w-4" /> Testar no meu número</Button>
          )}
        </div>
        {wa.status !== 'conectado' && ativo && (
          <p className="text-xs text-ink-400 flex items-center gap-1.5"><MessageCircle className="h-3.5 w-3.5" /> Os lembretes automáticos só saem com o seu WhatsApp conectado.</p>
        )}
      </div>

      <p className="text-xs text-ink-400">Use com moderação: a conexão por QR Code não é a API oficial do WhatsApp e muitas mensagens em massa podem bloquear o número.</p>
    </div>
  )
}
