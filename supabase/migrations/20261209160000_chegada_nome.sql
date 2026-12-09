-- Ordem de chegada: nome do cliente opcional (sem nome → "Cliente N")
drop function if exists public.registrar_chegada(jsonb, uuid);
create or replace function public.registrar_chegada(p_servicos jsonb, p_cliente uuid default null, p_nome text default null)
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
  nome := coalesce(nome, nullif(btrim(p_nome), ''), 'Cliente ' || n);
  insert into agendamentos (barbeiro_id, cliente_id, cliente_nome, servicos, servico_nome, valor_servico,
                            inicio, fim, status, ordem_chegada, numero_chegada)
  values (auth.uid(), p_cliente, nome, p_servicos,
          (select string_agg(s->>'nome', ' + ') from jsonb_array_elements(p_servicos) s),
          (select coalesce(sum((s->>'preco')::numeric), 0) from jsonb_array_elements(p_servicos) s),
          now(), now() + make_interval(mins => dur), 'aguardando', true, n)
  returning * into ag;
  return ag;
end $$;
grant execute on function public.registrar_chegada(jsonb, uuid, text) to authenticated;
