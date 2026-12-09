-- =========================================================
-- Malazarte — WhatsApp por barbeiro (QR Code)
-- Rode depois do arquivo 20261208000000_malazarte.sql
-- =========================================================

-- Preferências de WhatsApp de cada barbeiro
alter table public.profiles
  add column if not exists wa_lembrete_ativo boolean not null default true,
  add column if not exists wa_lembrete_min int not null default 120
    check (wa_lembrete_min between 15 and 2880),
  add column if not exists wa_msg_lembrete text;

-- Controle dos lembretes e confirmações por agendamento
alter table public.agendamentos
  add column if not exists lembrete_enviado_em timestamptz,
  add column if not exists confirmado_whatsapp_em timestamptz;

create index if not exists ag_lembrete_idx on public.agendamentos(inicio)
  where lembrete_enviado_em is null and status in ('agendado','confirmado');

-- Se o horário mudar, o lembrete volta a valer para o novo horário
create or replace function public.reset_lembrete() returns trigger
language plpgsql as $$
begin
  if new.inicio is distinct from old.inicio then
    new.lembrete_enviado_em := null;
  end if;
  return new;
end $$;
drop trigger if exists reset_lembrete on public.agendamentos;
create trigger reset_lembrete before update on public.agendamentos
for each row execute function public.reset_lembrete();
