-- =========================================================
-- Malazarte — funções do servidor de WhatsApp (sem chave de serviço)
-- O servidor do WhatsApp chama estas funções com um segredo próprio
-- guardado em app_config (tabela sem acesso pela API).
-- Depois de rodar, grave o segredo:
--   insert into public.app_config(chave, valor) values ('wa_segredo', '<segredo>')
--   on conflict (chave) do update set valor = excluded.valor;
-- =========================================================

create table if not exists public.app_config (
  chave text primary key,
  valor text not null
);
alter table public.app_config enable row level security; -- sem políticas: ninguém lê pela API
revoke all on public.app_config from anon, authenticated;

create or replace function public.wa_checar(p_segredo text) returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if p_segredo is null or p_segredo is distinct from (select valor from app_config where chave = 'wa_segredo') then
    raise exception 'acesso negado';
  end if;
end $$;
revoke all on function public.wa_checar(text) from public, anon, authenticated;

-- Reserva (e marca como enviados) os lembretes que vencem agora para os barbeiros conectados
create or replace function public.wa_lembretes_pendentes(p_segredo text, p_barbeiros uuid[])
returns table (id uuid, barbeiro_id uuid, barbeiro_nome text, modelo text,
               cliente_nome text, servico_nome text, inicio timestamptz, telefone text)
language plpgsql security definer set search_path = public as $$
begin
  perform wa_checar(p_segredo);
  return query
  with alvo as (
    select a.id
    from agendamentos a
    join profiles p on p.id = a.barbeiro_id
    where a.barbeiro_id = any(p_barbeiros)
      and p.status = 'aprovado' and p.wa_lembrete_ativo
      and a.status in ('agendado','confirmado')
      and a.lembrete_enviado_em is null
      and a.inicio > now()
      and a.inicio <= now() + make_interval(mins => p.wa_lembrete_min)
    for update of a skip locked
  ), marcado as (
    update agendamentos a set lembrete_enviado_em = now()
    from alvo where a.id = alvo.id
    returning a.id, a.barbeiro_id, a.cliente_id, a.cliente_nome, a.servico_nome, a.inicio
  )
  select m.id, m.barbeiro_id, p.nome, p.wa_msg_lembrete, m.cliente_nome, m.servico_nome, m.inicio, c.telefone
  from marcado m
  join profiles p on p.id = m.barbeiro_id
  left join clientes c on c.id = m.cliente_id
  order by m.inicio;
end $$;

-- Se o envio falhar por queda da conexão, devolve o lembrete para a fila
create or replace function public.wa_desmarcar_lembrete(p_segredo text, p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform wa_checar(p_segredo);
  update agendamentos set lembrete_enviado_em = null where id = p_id;
end $$;

-- Cliente respondeu "1/sim": confirma o próximo horário dele com esse barbeiro
create or replace function public.wa_confirmar(p_segredo text, p_barbeiro uuid, p_telefone text)
returns timestamptz language plpgsql security definer set search_path = public as $$
declare alvo agendamentos; fim8 text := right(regexp_replace(coalesce(p_telefone,''), '\D', '', 'g'), 8);
begin
  perform wa_checar(p_segredo);
  if length(fim8) < 8 then return null; end if;
  select a.* into alvo
  from agendamentos a join clientes c on c.id = a.cliente_id
  where a.barbeiro_id = p_barbeiro and a.status = 'agendado'
    and a.inicio > now() - interval '30 minutes'
    and right(regexp_replace(coalesce(c.telefone,''), '\D', '', 'g'), 8) = fim8
  order by a.inicio limit 1
  for update of a;
  if alvo.id is null then return null; end if;
  update agendamentos set status = 'confirmado', confirmado_whatsapp_em = now() where id = alvo.id;
  return alvo.inicio;
end $$;

grant execute on function public.wa_lembretes_pendentes(text, uuid[]) to anon, authenticated;
grant execute on function public.wa_desmarcar_lembrete(text, uuid) to anon, authenticated;
grant execute on function public.wa_confirmar(text, uuid, text) to anon, authenticated;
