-- =========================================================
-- Malazarte — Combo: pagamento perguntado a cada corte
-- Cada corte confirmado pode ser pago (valor do combo ÷ nº de cortes) ou não.
-- O valor entra no financeiro só quando o corte é marcado como pago.
-- =========================================================

create or replace function public.pacote_registrar_uso(p_pacote uuid, p_ag uuid, p_pago boolean default false, p_forma text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  update pacotes set
    usos = usos || jsonb_build_array(jsonb_build_object(
      'em', now(), 'agendamento_id', p_ag, 'pago', coalesce(p_pago, false),
      'valor', case when p_pago then round(valor / greatest(total, 1), 2) else 0 end,
      'forma', case when p_pago then p_forma end)),
    status = case when jsonb_array_length(usos) + 1 >= total then 'completo' else status end
  where id = p_pacote and status = 'ativo'
    and (p_ag is null or not exists (select 1 from jsonb_array_elements(usos) u where u->>'agendamento_id' = p_ag::text));
end $$;
revoke all on function public.pacote_registrar_uso(uuid, uuid, boolean, text) from public, anon, authenticated;
drop function if exists public.pacote_registrar_uso(uuid, uuid);

create or replace function public.sync_pacote_agenda() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.pacote_id is null then return new; end if;
  if new.status = 'concluido' and old.status is distinct from 'concluido' then
    perform pacote_registrar_uso(new.pacote_id, new.id,
      coalesce(current_setting('malazarte.combo_pago', true), '') = 'sim',
      nullif(current_setting('malazarte.combo_forma', true), ''));
  elsif old.status = 'concluido' and new.status <> 'concluido' then
    update pacotes set
      usos = coalesce((select jsonb_agg(u) from jsonb_array_elements(usos) u where u->>'agendamento_id' is distinct from new.id::text), '[]'),
      status = case when status = 'completo' then 'ativo' else status end
    where id = new.pacote_id;
  end if;
  return new;
end $$;

drop function if exists public.usar_combo(uuid);
create or replace function public.usar_combo(p_pacote uuid, p_pago boolean default false, p_forma text default null)
returns public.pacotes language plpgsql security definer set search_path = public as $$
declare pc pacotes; ag uuid;
begin
  select * into pc from pacotes where id = p_pacote and barbeiro_id = auth.uid() for update;
  if pc.id is null or not is_aprovado() then raise exception 'Combo não encontrado'; end if;
  if pc.status <> 'ativo' then raise exception 'Todos os cortes deste combo já foram usados'; end if;
  select id into ag from agendamentos
   where pacote_id = pc.id and status in ('agendado','confirmado','aguardando','atendendo')
     and inicio < (date_trunc('day', now() at time zone 'America/Sao_Paulo') + interval '1 day') at time zone 'America/Sao_Paulo'
   order by inicio limit 1;
  if ag is not null then
    perform set_config('malazarte.combo_pago', case when p_pago then 'sim' else 'nao' end, true);
    perform set_config('malazarte.combo_forma', coalesce(p_forma, ''), true);
    update agendamentos set status = 'concluido', concluido_em = now(), forma_pagamento = 'Combo' where id = ag;
  else
    perform pacote_registrar_uso(pc.id, null, p_pago, p_forma);
  end if;
  select * into pc from pacotes where id = p_pacote;
  return pc;
end $$;
grant execute on function public.usar_combo(uuid, boolean, text) to authenticated;
