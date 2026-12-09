-- Combos: um "serviço" que junta outros serviços com preço especial
alter table public.servicos add column if not exists combo_itens jsonb;
comment on column public.servicos.combo_itens is 'Combo: lista [{id,nome,preco,duracao_min}] dos serviços incluídos; null = serviço simples';
