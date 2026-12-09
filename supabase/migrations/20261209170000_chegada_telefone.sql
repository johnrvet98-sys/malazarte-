-- Ordem de chegada: telefone/WhatsApp opcional.
-- Com telefone → vira cliente salvo (ou reaproveita o cliente com o mesmo número).
-- Só nome, ou sem nome ("Cliente N") → cliente passageiro, não é salvo.
drop function if exists public.registrar_chegada(jsonb, uuid, text);
create or replace function public.registrar_chegada(p_servicos jsonb, p_cliente uuid default null, p_nome text default null, p_telefone text default null)
returns public.agendamentos language plpgsql security definer set search_path = public as $$
declare
  n int; dur int; nome text; cli uuid := p_cliente; ag agendamentos;
  tel text := regexp_replace(coalesce(p_telefone, ''), '\D', '', 'g');
  hoje_ini timestamptz := date_trunc('day', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo';
begin
  if not is_aprovado() then raise exception 'Acesso não aprovado'; end if;
  if jsonb_array_length(coalesce(p_servicos, '[]')) = 0 then raise exception 'Escolha o serviço'; end if;
  perform pg_advisory_xact_lock(hashtext('chegada' || auth.uid()::text));
  select coalesce(max(numero_chegada), 0) + 1 into n
    from agendamentos where barbeiro_id = auth.uid() and ordem_chegada and inicio >= hoje_ini;
  select coalesce(sum((s->>'duracao_min')::int), 30) into dur from jsonb_array_elements(p_servicos) s;

  if cli is not null then
    select c.nome into nome from clientes c where c.id = cli and c.barbeiro_id = auth.uid();
    if nome is null then raise exception 'Cliente não encontrado'; end if;
  elsif length(tel) >= 10 then
    select c.id, c.nome into cli, nome from clientes c
     where c.barbeiro_id = auth.uid()
       and right(regexp_replace(coalesce(c.telefone, ''), '\D', '', 'g'), 8) = right(tel, 8)
     order by c.created_at limit 1;
    if cli is null then
      if nullif(btrim(p_nome), '') is null then raise exception 'Coloque o nome para salvar o cliente com o WhatsApp'; end if;
      insert into clientes (barbeiro_id, nome, telefone) values (auth.uid(), btrim(p_nome), p_telefone)
      returning id, clientes.nome into cli, nome;
    end if;
  elsif length(tel) > 0 then
    raise exception 'Telefone incompleto: coloque o DDD e o número';
  end if;

  nome := coalesce(nome, nullif(btrim(p_nome), ''), 'Cliente ' || n);
  insert into agendamentos (barbeiro_id, cliente_id, cliente_nome, servicos, servico_nome, valor_servico,
                            inicio, fim, status, ordem_chegada, numero_chegada)
  values (auth.uid(), cli, nome, p_servicos,
          (select string_agg(s->>'nome', ' + ') from jsonb_array_elements(p_servicos) s),
          (select coalesce(sum((s->>'preco')::numeric), 0) from jsonb_array_elements(p_servicos) s),
          now(), now() + make_interval(mins => dur), 'aguardando', true, n)
  returning * into ag;
  return ag;
end $$;
grant execute on function public.registrar_chegada(jsonb, uuid, text, text) to authenticated;
