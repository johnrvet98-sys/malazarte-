-- =========================================================
-- Malazarte — Admin copia a própria tabela de serviços e combos para um barbeiro
-- Só copia o que o barbeiro ainda não tem (pelo nome). Nada é apagado nem alterado.
-- =========================================================
create or replace function public.copiar_servicos(p_destino uuid)
returns int language plpgsql security definer set search_path = public as $$
declare s servicos; n int := 0; itens jsonb; it jsonb; novo uuid; alvo servicos;
begin
  if not is_admin() then raise exception 'Só o administrador pode copiar serviços'; end if;
  if p_destino = auth.uid() then raise exception 'Escolha outro barbeiro'; end if;
  if not exists (select 1 from profiles where id = p_destino and status = 'aprovado') then
    raise exception 'Barbeiro não encontrado';
  end if;
  -- 1) serviços simples
  for s in select * from servicos where barbeiro_id = auth.uid() and combo_itens is null order by created_at loop
    if not exists (select 1 from servicos where barbeiro_id = p_destino and lower(nome) = lower(s.nome)) then
      insert into servicos (barbeiro_id, nome, preco, duracao_min, ativo) values (p_destino, s.nome, s.preco, s.duracao_min, s.ativo);
      n := n + 1;
    end if;
  end loop;
  -- 2) combos, ligando os itens aos serviços do barbeiro (pelo nome)
  for s in select * from servicos where barbeiro_id = auth.uid() and combo_itens is not null order by created_at loop
    if exists (select 1 from servicos where barbeiro_id = p_destino and lower(nome) = lower(s.nome)) then continue; end if;
    itens := '[]'::jsonb;
    for it in select * from jsonb_array_elements(s.combo_itens) loop
      select * into alvo from servicos where barbeiro_id = p_destino and combo_itens is null and lower(nome) = lower(it->>'nome') limit 1;
      if alvo.id is null then itens := null; exit; end if;
      itens := itens || jsonb_build_object('id', alvo.id, 'nome', alvo.nome, 'preco', alvo.preco, 'duracao_min', alvo.duracao_min);
    end loop;
    if itens is null then continue; end if;
    insert into servicos (barbeiro_id, nome, preco, duracao_min, ativo, combo_itens) values (p_destino, s.nome, s.preco, s.duracao_min, s.ativo, itens);
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.copiar_servicos(uuid) from public;
grant execute on function public.copiar_servicos(uuid) to authenticated;
