# Malazarte Barbearia 💈

App de agenda e gestão da **Barbearia Malazarte**: agenda em dois formatos, clientes por barbeiro, serviços com preço, estoque, comanda e financeiro individual (semanal e mensal).

## O que tem

| Tela | O que faz |
|---|---|
| **Início** | Próximo cliente ("na cadeira agora"), faturado hoje, previsto, semana, ticket médio, horários vagos para encaixe, clientes sumidos (30+ dias) com botão de WhatsApp, aniversariantes e estoque baixo |
| **Agenda — Lista** | Formato moderno: tira de dias, cartões por horário e espaços **livres** clicáveis entre os atendimentos |
| **Agenda — Grade** | Formato Beleza Soft: colunas por barbeiro × horários. Você agenda clicando na sua coluna; as dos colegas são só consulta (sem valores) |
| **Clientes** | Cada barbeiro tem os seus. Ficha com visitas, total gasto, histórico de serviços e produtos, botão Agendar / Registrar compra / WhatsApp |
| **Serviços** | Cada barbeiro cria os seus (nome, preço, duração). Atalhos rápidos: Corte, Barba, Corte + Barba… |
| **Estoque** | Produtos da barbearia (pomada, óleo, creme…), preço, quantidade, aviso de estoque baixo, venda avulsa |
| **Fechar atendimento** | Serviço + produtos que o cliente levou + forma de pagamento. Se não levou nada, entra só o serviço. Dá baixa no estoque sozinho |
| **Financeiro** | Só do barbeiro logado (nem o admin vê o dos outros). Semanal ou mensal, gráfico por dia, formas de pagamento, ranking de serviços e produtos, extrato e exportação para planilha |
| **Equipe** (admin) | Aprovar/recusar barbeiros novos, tornar admin, bloquear |
| **Meu WhatsApp** | Cada barbeiro conecta o **próprio** WhatsApp por QR Code. Lembrete automático antes do horário (antecedência e mensagem editáveis) e o cliente responde **1** para confirmar — a agenda muda sozinha para Confirmado |
| **Meu perfil** | Nome, WhatsApp, cor na agenda e horário de expediente |

### Regras de acesso
- O **primeiro** cadastro vira **admin** automaticamente.
- Os próximos barbeiros ficam **pendentes** até o admin aprovar na tela Equipe.
- Agenda não deixa marcar dois clientes no mesmo horário do mesmo barbeiro (o banco bloqueia).
- Tudo protegido por RLS no Supabase.

## Stack
React + Vite + TypeScript + Tailwind + Supabase (mesma base usada pelo Lovable).

## Como colocar no ar

1. **Banco (Lovable Cloud ou Supabase)** — rode no editor de SQL, nesta ordem:
   `20261208000000_malazarte.sql`, `20261209000000_whatsapp.sql` e `20261209120000_whatsapp_rpc.sql` (pasta `supabase/migrations`).
2. Em **Authentication → Providers → Email**, desligue “Confirm email” se não quiser confirmação por e-mail.
3. Copie `.env.example` para `.env` e preencha com a URL e a chave publishable/anon do projeto.
4. Rode:
   ```bash
   npm install
   npm run dev
   ```
5. **WhatsApp** — publique a pasta `whatsapp-gateway` na Railway (veja `whatsapp-gateway/README.md`) e coloque o endereço em `VITE_WHATSAPP_URL`. Sem isso, os botões de WhatsApp abrem o app do WhatsApp com a mensagem pronta.
6. Crie a conta do dono primeiro (vira admin) e depois peça para os barbeiros se cadastrarem.

### No Lovable
Conecte este repositório ao Lovable. As variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` são as mesmas que o Lovable usa.
