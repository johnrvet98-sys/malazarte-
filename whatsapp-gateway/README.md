# WhatsApp da Malazarte (QR Code, um por barbeiro)

Servidor sempre ligado (Railway) que mantém o WhatsApp de **cada barbeiro** conectado, como o WhatsApp Web.
Conexão pelo `whatsapp.js` do kit (Baileys 7.0.0-rc14), sem mudanças na lógica.

- Cada barbeiro abre **Meu WhatsApp** no app, lê o QR com o próprio celular e pronto.
- O app chama o servidor com o token de login do Supabase: cada um só vê e usa o próprio WhatsApp.
- **Lembretes automáticos**: X minutos antes do horário (configurável por barbeiro).
- Cliente responde **1 / sim / confirmo** → o horário vira **Confirmado** na agenda.

## Railway
- Root Directory: `whatsapp-gateway`
- Volume montado em `/data`
- Variáveis:
  - `SUPABASE_URL`
  - `SUPABASE_ANON_KEY`
  - `WA_SEGREDO` (secreto; o mesmo valor gravado em `app_config` no banco — veja `supabase/migrations/20261209120000_whatsapp_rpc.sql`)
  - `PASTA_SESSOES=/data/sessoes`
  - `ORIGENS=https://endereco-do-app` (opcional, CORS)
- Healthcheck: `/saude`

No app, defina `VITE_WHATSAPP_URL` com o endereço público deste serviço.
