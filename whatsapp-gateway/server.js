// Gateway de WhatsApp por QR Code da Malazarte Barbearia (roda na Railway, sempre ligado).
// Cada barbeiro conecta o PRÓPRIO WhatsApp: uma sessão por usuário, salva em PASTA_SESSOES/<id do usuário>.
// A conexão é o whatsapp.js do kit (Baileys), sem mudar a lógica.
//
// Quem chama se identifica com o token de login do Supabase (Authorization: Bearer <access_token>),
// então cada barbeiro só enxerga e usa o próprio WhatsApp. Nenhuma senha fica no app.
//
// Variáveis:
//   SUPABASE_URL               https://xxxx.supabase.co
//   SUPABASE_ANON_KEY          chave publishable/anon (para validar o login)
//   SUPABASE_SERVICE_ROLE_KEY  chave secreta (lembretes automáticos e confirmações) — só aqui, nunca no app
//   PASTA_SESSOES              /data/sessoes (volume da Railway montado em /data)
//   ORIGENS                    endereços do app separados por vírgula (CORS). Vazio = qualquer origem
//   NOME_APP                   prefixo em "Aparelhos conectados" (padrão: Malazarte)
import fs from "node:fs";
import path from "node:path";
import express from "express";
import { WhatsApp, normalizarTelefone } from "./whatsapp.js";

const PORTA = Number(process.env.PORT ?? 3000);
const SUPABASE_URL = (process.env.SUPABASE_URL ?? "").replace(/\/$/, "");
const ANON = process.env.SUPABASE_ANON_KEY ?? "";
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const PASTA = process.env.PASTA_SESSOES ?? path.join(import.meta.dirname, "dados/sessoes");
const NOME_APP = process.env.NOME_APP ?? "Malazarte";
const ORIGENS = (process.env.ORIGENS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
const FUSO = "America/Sao_Paulo";
const ID_OK = /^[0-9a-f-]{36}$/i;

if (!SUPABASE_URL || !ANON) console.warn("⚠ Defina SUPABASE_URL e SUPABASE_ANON_KEY.");
if (!SERVICE) console.warn("⚠ Sem SUPABASE_SERVICE_ROLE_KEY: lembretes automáticos e confirmação por resposta ficam desligados.");
fs.mkdirSync(PASTA, { recursive: true });

// ------------------------------------------------------------------
// Supabase (REST) com a chave de serviço
// ------------------------------------------------------------------
async function db(caminho, { method = "GET", body, prefer } = {}) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${caminho}`, {
    method,
    headers: {
      apikey: SERVICE,
      Authorization: `Bearer ${SERVICE}`,
      "Content-Type": "application/json",
      ...(prefer ? { Prefer: prefer } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) throw new Error(`Supabase ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return r.status === 204 ? null : r.json();
}

// ------------------------------------------------------------------
// Sessões (uma por barbeiro)
// ------------------------------------------------------------------
/** @type {Map<string, {wa: WhatsApp, nome: string, ultimoUso: number}>} */
const sessoes = new Map();

function abrirSessao(uid, nome = "") {
  let s = sessoes.get(uid);
  if (s) return s;
  const wa = new WhatsApp({
    pastaSessao: path.join(PASTA, uid),
    nomeNavegador: nome ? `${NOME_APP} · ${nome.split(" ")[0]}` : NOME_APP,
    log: { info: (m) => console.log(`[${uid.slice(0, 8)}] ${m}`), warn: (m) => console.warn(`[${uid.slice(0, 8)}] ${m}`), error: (m) => console.error(`[${uid.slice(0, 8)}] ${m}`) },
  });
  s = { wa, nome, ultimoUso: Date.now() };
  sessoes.set(uid, s);
  wa.on("mensagem", (m) => void tratarResposta(uid, m).catch((e) => console.warn(`[${uid.slice(0, 8)}] resposta: ${e.message}`)));
  wa.iniciar().catch((e) => console.error(`[${uid.slice(0, 8)}] ${e.message}`));
  return s;
}

async function encerrarSessao(uid, { apagar } = {}) {
  const s = sessoes.get(uid);
  sessoes.delete(uid);
  if (s) {
    if (apagar && s.wa.status === "conectado") {
      // logout de verdade (some de "Aparelhos conectados" no celular)
      await Promise.race([Promise.resolve(s.wa.sock?.logout()).catch(() => {}), new Promise((r) => setTimeout(r, 5000))]);
    }
    await s.wa.fechar();
  }
  if (apagar) fs.rmSync(path.join(PASTA, uid), { recursive: true, force: true });
}

// Ao ligar: reconecta quem já tinha WhatsApp salvo
for (const uid of fs.readdirSync(PASTA)) {
  if (ID_OK.test(uid) && fs.existsSync(path.join(PASTA, uid, "creds.json"))) abrirSessao(uid);
}

// QR esquecido aberto: fecha depois de 5 min sem ninguém olhando (economiza memória)
setInterval(() => {
  for (const [uid, s] of sessoes) {
    if (s.wa.status !== "conectado" && Date.now() - s.ultimoUso > 5 * 60_000) {
      const temLogin = fs.existsSync(path.join(PASTA, uid, "creds.json")) && s.wa.numero;
      void encerrarSessao(uid, { apagar: !temLogin });
    }
  }
}, 60_000).unref();

// ------------------------------------------------------------------
// Login: valida o token do Supabase e exige barbeiro aprovado
// ------------------------------------------------------------------
const cacheLogin = new Map(); // token -> {uid, nome, ate}
async function quemE(req) {
  const token = String(req.headers.authorization ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const c = cacheLogin.get(token);
  if (c && c.ate > Date.now()) return c;
  const r = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: ANON, Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(10000),
  });
  if (!r.ok) return null;
  const u = await r.json();
  if (!u?.id) return null;
  // perfil aprovado? (com o próprio token, respeitando o RLS)
  const p = await fetch(`${SUPABASE_URL}/rest/v1/profiles?id=eq.${u.id}&select=nome,status`, {
    headers: { apikey: ANON, Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(10000),
  }).then((x) => (x.ok ? x.json() : []));
  if (p?.[0]?.status !== "aprovado") return null;
  const info = { uid: u.id, nome: p[0].nome ?? "", ate: Date.now() + 60_000 };
  cacheLogin.set(token, info);
  if (cacheLogin.size > 500) cacheLogin.delete(cacheLogin.keys().next().value);
  return info;
}

// ------------------------------------------------------------------
// HTTP
// ------------------------------------------------------------------
const app = express();
app.use(express.json({ limit: "50kb" }));
app.use((req, res, next) => {
  const origem = req.headers.origin;
  if (origem && (!ORIGENS.length || ORIGENS.includes(origem))) {
    res.set("Access-Control-Allow-Origin", origem);
    res.set("Vary", "Origin");
    res.set("Access-Control-Allow-Headers", "Authorization, Content-Type");
    res.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  }
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

app.get("/saude", (_req, res) => res.json({ ok: true, sessoes: sessoes.size }));

const rota = (fn) => async (req, res) => {
  try {
    const eu = await quemE(req);
    if (!eu) return res.status(401).json({ ok: false, erro: "Faça login novamente" });
    await fn(eu, req, res);
  } catch (e) {
    res.status(500).json({ ok: false, erro: e.message });
  }
};

const estado = (s) =>
  s ? { status: s.wa.status, qr: s.wa.qr, numero: s.wa.numero } : { status: "desconectado", qr: null, numero: null };

app.get("/api/whatsapp", rota(async (eu, _req, res) => {
  const s = sessoes.get(eu.uid);
  if (s) s.ultimoUso = Date.now();
  res.json({ ok: true, ...estado(s) });
}));

app.post("/api/whatsapp/conectar", rota(async (eu, _req, res) => {
  const s = abrirSessao(eu.uid, eu.nome);
  s.ultimoUso = Date.now();
  // espera um pouco o QR ficar pronto
  for (let i = 0; i < 20 && s.wa.status === "desconectado"; i++) await new Promise((r) => setTimeout(r, 500));
  res.json({ ok: true, ...estado(s) });
}));

app.post("/api/whatsapp/desconectar", rota(async (eu, _req, res) => {
  await encerrarSessao(eu.uid, { apagar: true });
  res.json({ ok: true, ...estado(null) });
}));

app.post("/api/whatsapp/enviar", rota(async (eu, req, res) => {
  const { telefone, texto } = req.body ?? {};
  if (!telefone || !texto) return res.status(400).json({ ok: false, erro: "Informe telefone e texto" });
  const s = sessoes.get(eu.uid);
  if (!s || s.wa.status !== "conectado") return res.status(409).json({ ok: false, erro: "Seu WhatsApp não está conectado" });
  try {
    await s.wa.enviar({ telefone: String(telefone) }, String(texto).slice(0, 4000));
    res.json({ ok: true });
  } catch (e) {
    res.status(/não está conectado|tempo esgotado/i.test(e.message) ? 503 : 422).json({ ok: false, erro: e.message });
  }
}));

const servidor = app.listen(PORTA, () => console.log(`Gateway WhatsApp Malazarte na porta ${PORTA}`));

// ------------------------------------------------------------------
// Lembretes automáticos (a cada minuto)
// ------------------------------------------------------------------
const MSG_PADRAO =
  "Olá {cliente}! 💈 Passando para lembrar do seu horário na *Malazarte Barbearia* {quando} às *{hora}* ({servico}) com {barbeiro}.\n\nResponda *1* para confirmar ✅";

const hora = (d) => new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, hour: "2-digit", minute: "2-digit" }).format(d);
const dia = (d) => new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, day: "2-digit", month: "2-digit" }).format(d);
function quando(d) {
  const hoje = dia(new Date());
  const amanha = dia(new Date(Date.now() + 86400000));
  const x = dia(d);
  return x === hoje ? "hoje" : x === amanha ? "amanhã" : `no dia ${x}`;
}
export function montarMensagem(modelo, v) {
  return (modelo || MSG_PADRAO).replace(/\{(\w+)\}/g, (_, k) => v[k] ?? "");
}

let rodando = false;
async function enviarLembretes() {
  if (!SERVICE || rodando) return;
  rodando = true;
  try {
    const conectados = [...sessoes.entries()].filter(([, s]) => s.wa.status === "conectado").map(([uid]) => uid);
    if (!conectados.length) return;
    const perfis = await db(`profiles?id=in.(${conectados.join(",")})&status=eq.aprovado&wa_lembrete_ativo=eq.true&select=id,nome,wa_lembrete_min,wa_msg_lembrete`);
    for (const p of perfis) {
      const agora = new Date();
      const ate = new Date(agora.getTime() + p.wa_lembrete_min * 60000);
      const ags = await db(
        `agendamentos?barbeiro_id=eq.${p.id}&status=in.(agendado,confirmado)&lembrete_enviado_em=is.null` +
          `&inicio=gt.${encodeURIComponent(agora.toISOString())}&inicio=lte.${encodeURIComponent(ate.toISOString())}` +
          `&select=id,cliente_nome,servico_nome,inicio,status,clientes(telefone)&order=inicio`,
      );
      for (const a of ags) {
        // marca antes de enviar: nunca manda o mesmo lembrete duas vezes
        const marcado = await db(`agendamentos?id=eq.${a.id}&lembrete_enviado_em=is.null`, {
          method: "PATCH", body: { lembrete_enviado_em: new Date().toISOString() }, prefer: "return=representation",
        });
        if (!marcado?.length) continue;
        const tel = normalizarTelefone(a.clientes?.telefone);
        if (!tel) continue;
        const d = new Date(a.inicio);
        const texto = montarMensagem(p.wa_msg_lembrete, {
          cliente: a.cliente_nome.split(" ")[0], hora: hora(d), quando: quando(d), dia: dia(d),
          servico: a.servico_nome, barbeiro: p.nome.split(" ")[0],
        });
        try {
          await sessoes.get(p.id)?.wa.enviar({ telefone: tel }, texto);
          console.log(`[${p.id.slice(0, 8)}] lembrete enviado (${a.id.slice(0, 8)})`);
        } catch (e) {
          console.warn(`[${p.id.slice(0, 8)}] lembrete falhou: ${e.message}`);
          if (/não está conectado|tempo esgotado/i.test(e.message)) {
            await db(`agendamentos?id=eq.${a.id}`, { method: "PATCH", body: { lembrete_enviado_em: null } }).catch(() => {});
          }
        }
      }
    }
  } catch (e) {
    console.warn(`Lembretes: ${e.message}`);
  } finally {
    rodando = false;
  }
}
setInterval(() => void enviarLembretes(), 60_000).unref();

// ------------------------------------------------------------------
// Cliente respondeu "1" / "sim" / "confirmo" → confirma o próximo horário dele com esse barbeiro
// ------------------------------------------------------------------
const SIM = /^\s*(1|sim|s|confirmo|confirmado|confirmar|ok|beleza|blz|fechado|👍|✅)\b/i;
const final = (t) => String(t ?? "").replace(/\D/g, "").slice(-8); // compara os 8 últimos dígitos (ignora 55, DDD e 9º dígito)

async function tratarResposta(uid, { telefone, texto }) {
  if (!SERVICE || !telefone || !SIM.test(texto ?? "")) return;
  const agora = new Date(Date.now() - 30 * 60000).toISOString();
  const ags = await db(
    `agendamentos?barbeiro_id=eq.${uid}&status=eq.agendado&inicio=gt.${encodeURIComponent(agora)}` +
      `&select=id,inicio,clientes!inner(telefone)&order=inicio&limit=20`,
  );
  const alvo = ags.find((a) => final(a.clientes?.telefone) === final(telefone));
  if (!alvo) return;
  await db(`agendamentos?id=eq.${alvo.id}`, {
    method: "PATCH", body: { status: "confirmado", confirmado_whatsapp_em: new Date().toISOString() },
  });
  const d = new Date(alvo.inicio);
  await sessoes.get(uid)?.wa.enviar({ telefone }, `Confirmado ✅ Te esperamos ${quando(d)} às ${hora(d)}. 💈`).catch(() => {});
  console.log(`[${uid.slice(0, 8)}] horário confirmado pelo cliente (${alvo.id.slice(0, 8)})`);
}

// ------------------------------------------------------------------
async function encerrar() {
  for (const s of sessoes.values()) await s.wa.fechar();
  servidor.close();
  process.exit(0);
}
process.on("SIGINT", encerrar);
process.on("SIGTERM", encerrar);
