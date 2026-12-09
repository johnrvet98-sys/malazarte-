-- =========================================================
-- Malazarte — Ordem de chegada (atendimento sem hora marcada)
-- e agenda sem trava de horário
-- =========================================================

-- 1) Sem trava: dois atendimentos podem ocupar o mesmo horário
alter table public.agendamentos drop constraint if exists sem_conflito;

-- 2) Novos status: na fila (aguardando) e na cadeira (atendendo)
alter table public.agendamentos drop constraint if exists agendamentos_status_check;
alter table public.agendamentos add constraint agendamentos_status_check
  check (status in ('agendado','confirmado','aguardando','atendendo','concluido','cancelado','faltou'));

-- 3) Dados da chegada
alter table public.agendamentos
  add column if not exists ordem_chegada boolean not null default false,
  add column if not exists numero_chegada int,
  add column if not exists iniciado_em timestamptz;

-- 4) Registra a chegada: vira "Cliente N" do dia, na hora em que chegou
create or replace function public.registrar_chegada(p_servicos jsonb, p_cliente uuid default null)
returns public.agendamentos language plpgsql security definer set search_path = public as $$
declare
  n int; dur int; nome text; ag agendamentos;
  hoje_ini timestamptz := date_trunc('day', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo';
begin
  if not is_aprovado() then raise exception 'Acesso não aprovado'; end if;
  if jsonb_array_length(coalesce(p_servicos, '[]')) = 0 then raise exception 'Escolha o serviço'; end if;
  perform pg_advisory_xact_lock(hashtext('chegada' || auth.uid()::text));
  select coalesce(max(numero_chegada), 0) + 1 into n
    from agendamentos
   where barbeiro_id = auth.uid() and ordem_chegada and inicio >= hoje_ini;
  select coalesce(sum((s->>'duracao_min')::int), 30) into dur from jsonb_array_elements(p_servicos) s;
  if p_cliente is not null then
    select c.nome into nome from clientes c where c.id = p_cliente and c.barbeiro_id = auth.uid();
    if nome is null then raise exception 'Cliente não encontrado'; end if;
  end if;
  insert into agendamentos (barbeiro_id, cliente_id, cliente_nome, servicos, servico_nome, valor_servico,
                            inicio, fim, status, ordem_chegada, numero_chegada)
  values (auth.uid(), p_cliente, coalesce(nome, 'Cliente ' || n), p_servicos,
          (select string_agg(s->>'nome', ' + ') from jsonb_array_elements(p_servicos) s),
          (select coalesce(sum((s->>'preco')::numeric), 0) from jsonb_array_elements(p_servicos) s),
          now(), now() + make_interval(mins => dur), 'aguardando', true, n)
  returning * into ag;
  return ag;
end $$;
grant execute on function public.registrar_chegada(jsonb, uuid) to authenticated;

-- 5) Fechar atendimento: para quem chegou na hora, o fim é o momento em que terminou
--    (assim o app calcula o tempo real de cada serviço)
create or replace function public.fechar_atendimento(
  p_agendamento uuid, p_itens jsonb, p_forma text, p_desconto numeric default 0)
returns void language plpgsql security definer set search_path = public as $$
declare ag agendamentos; it jsonb; pr produtos; q int;
begin
  select * into ag from agendamentos where id = p_agendamento for update;
  if ag.id is null or ag.barbeiro_id <> auth.uid() or not is_aprovado() then
    raise exception 'Agendamento não encontrado';
  end if;
  if ag.status = 'concluido' then raise exception 'Atendimento já foi fechado'; end if;

  for it in select * from jsonb_array_elements(coalesce(p_itens,'[]'::jsonb)) loop
    q := (it->>'quantidade')::int;
    select * into pr from produtos where id = (it->>'produto_id')::uuid for update;
    if pr.id is null then raise exception 'Produto não encontrado'; end if;
    if pr.quantidade < q then raise exception 'Estoque insuficiente de %', pr.nome; end if;
    update produtos set quantidade = quantidade - q where id = pr.id;
    insert into vendas_produtos (barbeiro_id, agendamento_id, cliente_id, cliente_nome,
      produto_id, produto_nome, quantidade, preco_unit, forma_pagamento)
    values (auth.uid(), ag.id, ag.cliente_id, ag.cliente_nome, pr.id, pr.nome, q, pr.preco, p_forma);
  end loop;

  update agendamentos set status = 'concluido', forma_pagamento = p_forma,
    desconto = coalesce(p_desconto,0), concluido_em = now(),
    iniciado_em = case when ordem_chegada then coalesce(iniciado_em, inicio) else iniciado_em end,
    fim = case when ordem_chegada then greatest(now(), inicio + interval '1 minute') else fim end
  where id = ag.id;
end $$;

-- 6) Reabrir: quem chegou na hora volta para "atendendo"
create or replace function public.reabrir_atendimento(p_agendamento uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v vendas_produtos;
begin
  if not exists(select 1 from agendamentos where id = p_agendamento and barbeiro_id = auth.uid() and status='concluido') then
    raise exception 'Atendimento não encontrado';
  end if;
  for v in select * from vendas_produtos where agendamento_id = p_agendamento loop
    update produtos set quantidade = quantidade + v.quantidade where id = v.produto_id;
  end loop;
  delete from vendas_produtos where agendamento_id = p_agendamento;
  update agendamentos set status = case when ordem_chegada then 'atendendo' else 'agendado' end,
    concluido_em = null, forma_pagamento = null, desconto = 0
  where id = p_agendamento;
end $$;
