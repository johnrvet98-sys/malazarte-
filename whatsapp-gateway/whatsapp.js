// WhatsApp por QR Code (igual ao WhatsApp Web), usando a biblioteca Baileys.
//
// Uso:
//   import { WhatsApp } from "./whatsapp.js";
//   const whatsapp = new WhatsApp({ pastaSessao: "./dados/whatsapp-sessao" });
//   await whatsapp.iniciar();                     // gera o QR (whatsapp.qr) ou reconecta a sessão salva
//   whatsapp.on("mudou", () => console.log(whatsapp.status));
//   whatsapp.on("mensagem", (m) => console.log(m)); // { jid, telefone, nome, texto }
//   await whatsapp.enviar({ telefone: "5531999998888" }, "Olá!");
//
// Estados (whatsapp.status): "desconectado" | "aguardando_qr" | "conectado"
import fs from "node:fs";
import { EventEmitter } from "node:events";
import QRCode from "qrcode";
import pino from "pino";
import makeWASocket, {
  DisconnectReason,
  useMultiFileAuthState,
  fetchLatestBaileysVersion,
  fetchLatestWaWebVersion,
  Browsers,
} from "@whiskeysockets/baileys";

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

/** Espera a promessa por no máximo `ms` (devolve null se demorar ou falhar). */
async function comLimite(promessa, ms) {
  let timer;
  try {
    return await Promise.race([Promise.resolve(promessa), new Promise((r) => (timer = setTimeout(() => r(null), ms)))]);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Deixa só os dígitos e coloca o 55 do Brasil quando faltar (DDD + número). */
export function normalizarTelefone(valor) {
  let d = String(valor ?? "").replace(/\D/g, "");
  if (!d) return null;
  if (d.startsWith("0")) d = d.replace(/^0+/, "");
  if (d.length === 10 || d.length === 11) d = "55" + d; // DDD + número, sem o país
  if (d.length < 10 || d.length > 15) return null;
  return d;
}

export class WhatsApp extends EventEmitter {
  /**
   * @param {object} o
   * @param {string} [o.pastaSessao] pasta onde a sessão (login) fica salva — use um disco persistente.
   * @param {string} [o.nomeNavegador] nome que aparece em "Aparelhos conectados" no celular.
   * @param {object} [o.log] objeto com info/warn/error (padrão: console).
   */
  constructor({ pastaSessao = "./dados/whatsapp-sessao", nomeNavegador = "Meu App", log = console } = {}) {
    super();
    this.pasta = pastaSessao;
    this.nomeNavegador = nomeNavegador;
    this.log = log;
    this.status = "desconectado";
    this.qr = null; // imagem do QR (data URL, pronta para <img src>)
    this.numero = null; // número conectado
    this.sock = null;
    this.fila = Promise.resolve(); // envios saem um de cada vez
    this.geracao = 0; // aumenta a cada desconectar/fechar (descarta conexões antigas)
    this.limiteEnvioMs = 60000;
  }

  /** Conecta (ou reconecta). Nunca abre duas conexões ao mesmo tempo. */
  iniciar() {
    if (this.fechado) return Promise.resolve();
    if (this.iniciando) return this.iniciando;
    const geracao = this.geracao;
    this.iniciando = this.#conectar(geracao).finally(() => {
      this.iniciando = null;
    });
    return this.iniciando;
  }

  /**
   * Versão do WhatsApp Web. Pergunta ao próprio WhatsApp e à lista da biblioteca e usa a mais nova.
   * Versão desatualizada faz o WhatsApp recusar a conexão com o código 405.
   */
  async #versao() {
    const rs = await Promise.all([comLimite(fetchLatestWaWebVersion({}), 8000), comLimite(fetchLatestBaileysVersion(), 8000)]);
    const validas = rs.filter((r) => r?.isLatest && Array.isArray(r.version)).map((r) => r.version);
    validas.sort((a, b) => b[0] - a[0] || b[1] - a[1] || b[2] - a[2]);
    return validas[0]; // undefined = usa a versão padrão da biblioteca
  }

  async #conectar(geracao) {
    fs.mkdirSync(this.pasta, { recursive: true });
    const { state, saveCreds } = await useMultiFileAuthState(this.pasta);
    const version = await this.#versao();
    // Desconectaram/encerraram enquanto abria: não ressuscita a sessão antiga.
    if (this.fechado || geracao !== this.geracao) return;

    const sock = makeWASocket({
      auth: state,
      version,
      logger: pino({ level: "silent" }),
      browser: Browsers.windows(this.nomeNavegador),
      markOnlineOnConnect: false,
      syncFullHistory: false,
    });
    this.sock = sock;

    // Só a conexão atual grava a sessão.
    sock.ev.on("creds.update", (c) => {
      if (this.sock === sock) saveCreds(c);
    });

    let atualizacoes = 0;
    sock.ev.on("connection.update", async ({ connection, lastDisconnect, qr }) => {
      if (this.sock !== sock) return; // conexão antiga: ignora
      const esta = qr || connection ? ++atualizacoes : atualizacoes;

      if (qr) {
        const imagem = await QRCode.toDataURL(qr, { margin: 1, width: 300 });
        if (this.sock !== sock || esta !== atualizacoes) return; // chegou novidade enquanto gerava
        this.status = "aguardando_qr";
        this.qr = imagem;
        this.log.info("WhatsApp: escaneie o QR Code (WhatsApp > Aparelhos conectados > Conectar aparelho).");
        this.emit("mudou");
      }

      if (connection === "open") {
        this.falhas = 0;
        this.status = "conectado";
        this.qr = null;
        this.numero = (sock.user?.id ?? "").split(":")[0].split("@")[0] || null;
        this.log.info(`WhatsApp conectado (${this.numero}).`);
        this.emit("mudou");
      }

      if (connection === "close") {
        const codigo = lastDisconnect?.error?.output?.statusCode;
        this.status = "desconectado";
        this.emit("mudou");
        if (codigo === DisconnectReason.loggedOut) {
          // Desconectado pelo celular: apaga a sessão e gera um QR novo.
          this.log.warn("WhatsApp desconectado pelo celular. Gerando novo QR Code...");
          fs.rmSync(this.pasta, { recursive: true, force: true });
        } else {
          // Espera cada vez mais entre tentativas (3s, 6s, 12s... até 2 min).
          this.falhas = (this.falhas ?? 0) + 1;
          const espera = Math.min(120000, 3000 * 2 ** (this.falhas - 1));
          this.log.warn(`WhatsApp caiu (código ${codigo ?? "?"}). Nova tentativa em ${Math.round(espera / 1000)}s...`);
          await esperar(espera);
        }
        if (this.sock === sock && !this.fechado) this.iniciar().catch((e) => this.log.error("WhatsApp: " + e.message));
      }
    });

    // Mensagens recebidas, na ordem em que chegaram.
    let filaEntrada = Promise.resolve();
    sock.ev.on("messages.upsert", ({ messages, type }) => {
      if (type !== "notify") return;
      filaEntrada = filaEntrada
        .then(async () => {
          for (const msg of messages) await this.#tratarRecebida(sock, msg).catch(() => {});
        })
        .catch(() => {});
    });
  }

  async #tratarRecebida(sock, msg) {
    if (msg.key.fromMe) return;
    const jid = msg.key.remoteJid ?? "";
    if (!jid || jid.endsWith("@g.us") || jid === "status@broadcast" || jid.endsWith("@newsletter")) return;
    const texto =
      msg.message?.conversation ??
      msg.message?.extendedTextMessage?.text ??
      msg.message?.ephemeralMessage?.message?.extendedTextMessage?.text ??
      "";
    if (!texto) return;
    // Contas novas podem vir com um ID (LID) no lugar do número: tenta descobrir o número.
    let jidNumero = [jid, msg.key.remoteJidAlt, msg.key.senderPn].find((j) => j?.endsWith("@s.whatsapp.net"));
    if (!jidNumero && jid.endsWith("@lid")) {
      const pn = await comLimite(sock.signalRepository?.lidMapping?.getPNForLID?.(jid), 2000);
      if (pn) jidNumero = pn.split(":")[0].split("@")[0] + "@s.whatsapp.net";
    }
    const telefone = jidNumero ? normalizarTelefone(jidNumero.split("@")[0]) : null;
    this.emit("mensagem", { id: msg.key.id ?? null, jid, telefone, nome: msg.pushName ?? null, texto });
  }

  /** Endereço de WhatsApp de um telefone (resolve o problema do 9º dígito dos celulares do Brasil). */
  async #jidDoTelefone(telefone, sock) {
    const d = normalizarTelefone(telefone);
    if (!d) throw new Error("Telefone inválido");
    const tentativas = [d];
    if (/^55\d{2}9\d{8}$/.test(d)) tentativas.push(d.slice(0, 4) + d.slice(5)); // sem o 9
    if (/^55\d{2}[6-9]\d{7}$/.test(d)) tentativas.push(d.slice(0, 4) + "9" + d.slice(4)); // com o 9
    for (const t of tentativas) {
      const r = await comLimite(sock.onWhatsApp(t), 10000);
      const achou = r?.find?.((x) => x.exists);
      if (achou?.jid) return achou.jid;
    }
    throw new Error("Esse número não tem WhatsApp");
  }

  /**
   * Envia uma mensagem de texto. `destino` = { telefone } ou { jid } (o jid vem de mensagens recebidas).
   * Envios saem um de cada vez; um envio travado desiste depois de 60 s sem segurar os outros.
   */
  enviar(destino, texto) {
    const tarefa = this.fila.then(async () => {
      const sock = this.sock;
      if (this.status !== "conectado" || !sock) throw new Error("WhatsApp não está conectado");
      let desistiu = false;
      const envio = (async () => {
        const jid = destino.jid ?? (await this.#jidDoTelefone(destino.telefone, sock));
        if (desistiu) return;
        await sock.sendPresenceUpdate("composing", jid).catch(() => {});
        await esperar(1000 + Math.random() * 1500); // "digitando..." (parece mais humano)
        if (desistiu) return; // estourou o tempo antes de enviar: não envia atrasado
        await sock.sendMessage(jid, { text: texto });
        await comLimite(sock.sendPresenceUpdate("paused", jid), 2000);
      })();
      let timer;
      const limite = new Promise((_, rej) => {
        timer = setTimeout(() => {
          desistiu = true;
          rej(new Error("tempo esgotado ao enviar"));
        }, this.limiteEnvioMs);
      });
      try {
        await Promise.race([envio, limite]);
      } finally {
        clearTimeout(timer);
      }
    });
    this.fila = tarefa.catch(() => {}); // um erro não trava a fila
    return tarefa;
  }

  /** Desconecta o número atual e gera um QR Code novo (trocar de número). */
  async desconectar() {
    this.geracao++;
    await this.iniciando?.catch(() => {});
    const s = this.sock;
    this.sock = null;
    await comLimite(Promise.resolve(s?.logout()), 5000);
    try {
      s?.end(undefined);
    } catch {
      /* já fechada */
    }
    fs.rmSync(this.pasta, { recursive: true, force: true });
    this.status = "desconectado";
    this.numero = null;
    this.qr = null;
    this.emit("mudou");
    await this.iniciar();
  }

  /** Fecha a conexão (ao desligar o app). A sessão continua salva. */
  async fechar() {
    this.fechado = true;
    this.geracao++;
    const s = this.sock;
    this.sock = null;
    try {
      s?.end(undefined);
    } catch {
      /* já fechada */
    }
  }
}
