-- =========================================================
-- Malazarte — Combo semanal (pacote de 4 cortes pago na compra)
-- =========================================================

create table if not exists public.pacotes (
  id uuid primary key default gen_random_uuid(),
  barbeiro_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  cliente_id uuid references public.clientes(id) on delete set null,
  cliente_nome text not null,
  servico_id uuid references public.servicos(id) on delete set null,
  combo_nome text not null,
  valor numeric(10,2) not null default 0,
  forma_pagamento text,
  total int not null default 4 check (total between 1 and 12),
  cortes jsonb not null default '[]',   -- [{data:'2026-12-12', hora:'14:00'|null}]
  usos jsonb not null default '[]',     -- [{em: timestamptz, agendamento_id: uuid|null}]
  status text not null default 'ativo' check (status in ('ativo','completo','encerrado','renovado')),
  created_at timestamptz not null default now()
);
create index if not exists pacotes_barbeiro_idx on public.pacotes(barbeiro_id, status);
alter table public.pacotes enable row level security;
drop policy if exists "pacotes do barbeiro" on public.pacotes;
create policy "pacotes do barbeiro" on public.pacotes for all
  using (barbeiro_id = auth.uid() and is_aprovado())
  with check (barbeiro_id = auth.uid() and is_aprovado());
grant select, insert, update, delete on public.pacotes to authenticated;

alter table public.agendamentos add column if not exists pacote_id uuid references public.pacotes(id) on delete set null;

-- registra um uso (corte) no pacote e marca "completo" quando chega no total
create or replace function public.pacote_registrar_uso(p_pacote uuid, p_ag uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update pacotes set
    usos = usos || jsonb_build_array(jsonb_build_object('em', now(), 'agendamento_id', p_ag)),
    status = case when jsonb_array_length(usos) + 1 >= total then 'completo' else status end
  where id = p_pacote and status = 'ativo'
    and (p_ag is null or not exists (select 1 from jsonb_array_elements(usos) u where u->>'agendamento_id' = p_ag::text));
end $$;
revoke all on function public.pacote_registrar_uso(uuid, uuid) from public, anon, authenticated;

-- horário de combo concluído pela agenda também conta o corte; reaberto, devolve
create or replace function public.sync_pacote_agenda() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.pacote_id is null then return new; end if;
  if new.status = 'concluido' and old.status is distinct from 'concluido' then
    perform pacote_registrar_uso(new.pacote_id, new.id);
  elsif old.status = 'concluido' and new.status <> 'concluido' then
    update pacotes set
      usos = coalesce((select jsonb_agg(u) from jsonb_array_elements(usos) u where u->>'agendamento_id' is distinct from new.id::text), '[]'),
      status = case when status = 'completo' then 'ativo' else status end
    where id = new.pacote_id;
  end if;
  return new;
end $$;
drop trigger if exists sync_pacote_agenda on public.agendamentos;
create trigger sync_pacote_agenda after update of status on public.agendamentos
for each row execute function public.sync_pacote_agenda();

-- cria o combo: recebe o pagamento e marca os cortes (com hora, já entram na agenda)
create or replace function public.criar_combo(
  p_cliente uuid, p_servico uuid, p_valor numeric, p_forma text, p_cortes jsonb, p_renova uuid default null)
returns public.pacotes language plpgsql security definer set search_path = public as $$
declare pc pacotes; cli clientes; sv servicos; c jsonb; n int := 0; ini timestamptz; dur int;
begin
  if not is_aprovado() then raise exception 'Acesso não aprovado'; end if;
  select * into cli from clientes where id = p_cliente and barbeiro_id = auth.uid();
  if cli.id is null then raise exception 'Escolha um cliente cadastrado'; end if;
  select * into sv from servicos where id = p_servico and barbeiro_id = auth.uid();
  if sv.id is null then raise exception 'Escolha o combo'; end if;
  if jsonb_array_length(coalesce(p_cortes, '[]')) = 0 then raise exception 'Coloque as datas dos cortes'; end if;
  dur := sv.duracao_min;

  insert into pacotes (barbeiro_id, cliente_id, cliente_nome, servico_id, combo_nome, valor, forma_pagamento, total, cortes)
  values (auth.uid(), cli.id, cli.nome, sv.id, sv.nome, coalesce(p_valor, sv.preco), p_forma,
          jsonb_array_length(p_cortes), p_cortes)
  returning * into pc;

  for c in select * from jsonb_array_elements(p_cortes) loop
    n := n + 1;
    if nullif(c->>'hora', '') is not null and nullif(c->>'data', '') is not null then
      ini := ((c->>'data') || ' ' || (c->>'hora'))::timestamp at time zone 'America/Sao_Paulo';
      insert into agendamentos (barbeiro_id, cliente_id, cliente_nome, servicos, servico_nome, valor_servico,
                                inicio, fim, status, observacoes, pacote_id)
      values (auth.uid(), cli.id, cli.nome,
              jsonb_build_array(jsonb_build_object('id', sv.id, 'nome', sv.nome, 'preco', 0, 'duracao_min', dur)),
              'Combo: ' || sv.nome || ' (' || n || '/' || pc.total || ')', 0,
              ini, ini + make_interval(mins => dur), 'agendado', 'Corte do combo já pago', pc.id);
    end if;
  end loop;

  if p_renova is not null then
    update pacotes set status = 'renovado' where id = p_renova and barbeiro_id = auth.uid();
  end if;
  return pc;
end $$;
grant execute on function public.criar_combo(uuid, uuid, numeric, text, jsonb, uuid) to authenticated;

-- confirma um corte do combo (pela tela inicial)
create or replace function public.usar_combo(p_pacote uuid)
returns public.pacotes language plpgsql security definer set search_path = public as $$
declare pc pacotes; ag uuid;
begin
  select * into pc from pacotes where id = p_pacote and barbeiro_id = auth.uid() for update;
  if pc.id is null or not is_aprovado() then raise exception 'Combo não encontrado'; end if;
  if pc.status <> 'ativo' then raise exception 'Todos os cortes deste combo já foram usados'; end if;
  -- se tem horário do combo na agenda em aberto, conclui ele (o gatilho conta o corte)
  select id into ag from agendamentos
   where pacote_id = pc.id and status in ('agendado','confirmado','aguardando','atendendo')
     and inicio < (date_trunc('day', now() at time zone 'America/Sao_Paulo') + interval '1 day') at time zone 'America/Sao_Paulo'
   order by inicio limit 1;
  if ag is not null then
    update agendamentos set status = 'concluido', concluido_em = now(), forma_pagamento = 'Combo' where id = ag;
  else
    perform pacote_registrar_uso(pc.id, null);
  end if;
  select * into pc from pacotes where id = p_pacote;
  return pc;
end $$;
grant execute on function public.usar_combo(uuid) to authenticated;
