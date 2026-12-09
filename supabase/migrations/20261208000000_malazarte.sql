-- =========================================================
-- Malazarte Barbearia — banco de dados
-- Rode este arquivo inteiro no SQL Editor do Supabase.
-- =========================================================

create extension if not exists btree_gist;

-- ---------- PERFIS (equipe) ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null default '',
  telefone text,
  role text not null default 'barbeiro' check (role in ('admin','barbeiro')),
  status text not null default 'pendente' check (status in ('pendente','aprovado','recusado')),
  cor text not null default '#D4AF37',
  hora_inicio time not null default '08:00',
  hora_fim time not null default '20:00',
  created_at timestamptz not null default now()
);

create or replace function public.is_aprovado() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from profiles where id = auth.uid() and status = 'aprovado');
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from profiles where id = auth.uid() and role = 'admin' and status = 'aprovado');
$$;

-- Cria o perfil no cadastro. O PRIMEIRO usuário vira admin aprovado.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare primeiro boolean;
begin
  select not exists(select 1 from profiles where role = 'admin') into primeiro;
  insert into profiles (id, nome, telefone, role, status)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'nome', split_part(new.email,'@',1)),
    new.raw_user_meta_data->>'telefone',
    case when primeiro then 'admin' else 'barbeiro' end,
    case when primeiro then 'aprovado' else 'pendente' end
  );
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- Só o admin pode mudar cargo/status
create or replace function public.guard_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (new.role is distinct from old.role or new.status is distinct from old.status) and not is_admin() then
    raise exception 'Apenas o admin pode alterar cargo ou aprovação';
  end if;
  if old.id = auth.uid() and new.role <> 'admin' and old.role = 'admin'
     and (select count(*) from profiles where role='admin' and status='aprovado') <= 1 then
    raise exception 'A barbearia precisa de pelo menos um admin';
  end if;
  return new;
end $$;
drop trigger if exists guard_profile on public.profiles;
create trigger guard_profile before update on public.profiles
for each row execute function public.guard_profile();

alter table public.profiles enable row level security;
drop policy if exists "ver equipe" on public.profiles;
create policy "ver equipe" on public.profiles for select
  using (id = auth.uid() or is_aprovado());
drop policy if exists "editar proprio ou admin" on public.profiles;
create policy "editar proprio ou admin" on public.profiles for update
  using (id = auth.uid() or is_admin());

-- ---------- CLIENTES (cada barbeiro tem os seus) ----------
create table if not exists public.clientes (
  id uuid primary key default gen_random_uuid(),
  barbeiro_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  nome text not null,
  telefone text,
  aniversario date,
  observacoes text,
  created_at timestamptz not null default now()
);
create index if not exists clientes_barbeiro_idx on public.clientes(barbeiro_id);
alter table public.clientes enable row level security;
drop policy if exists "clientes do barbeiro" on public.clientes;
create policy "clientes do barbeiro" on public.clientes for all
  using (barbeiro_id = auth.uid() and is_aprovado())
  with check (barbeiro_id = auth.uid() and is_aprovado());

-- ---------- SERVIÇOS (cada barbeiro cria os seus) ----------
create table if not exists public.servicos (
  id uuid primary key default gen_random_uuid(),
  barbeiro_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  nome text not null,
  preco numeric(10,2) not null default 0,
  duracao_min int not null default 30 check (duracao_min between 5 and 480),
  ativo boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.servicos enable row level security;
drop policy if exists "servicos do barbeiro" on public.servicos;
create policy "servicos do barbeiro" on public.servicos for all
  using (barbeiro_id = auth.uid() and is_aprovado())
  with check (barbeiro_id = auth.uid() and is_aprovado());

-- ---------- ESTOQUE (compartilhado na barbearia) ----------
create table if not exists public.produtos (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  categoria text,
  preco numeric(10,2) not null default 0,
  quantidade int not null default 0,
  estoque_minimo int not null default 2,
  ativo boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.produtos enable row level security;
drop policy if exists "ver produtos" on public.produtos;
create policy "ver produtos" on public.produtos for select using (is_aprovado());
drop policy if exists "criar produtos" on public.produtos;
create policy "criar produtos" on public.produtos for insert with check (is_aprovado());
drop policy if exists "editar produtos" on public.produtos;
create policy "editar produtos" on public.produtos for update using (is_aprovado());
drop policy if exists "apagar produtos" on public.produtos;
create policy "apagar produtos" on public.produtos for delete using (is_admin());

-- ---------- AGENDAMENTOS ----------
create table if not exists public.agendamentos (
  id uuid primary key default gen_random_uuid(),
  barbeiro_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  cliente_id uuid references public.clientes(id) on delete set null,
  cliente_nome text not null,
  servicos jsonb not null default '[]',      -- [{id,nome,preco,duracao_min}]
  servico_nome text not null default '',
  valor_servico numeric(10,2) not null default 0,
  desconto numeric(10,2) not null default 0,
  inicio timestamptz not null,
  fim timestamptz not null,
  status text not null default 'agendado'
    check (status in ('agendado','confirmado','concluido','cancelado','faltou')),
  forma_pagamento text,
  observacoes text,
  concluido_em timestamptz,
  created_at timestamptz not null default now(),
  check (fim > inicio),
  constraint sem_conflito exclude using gist (
    barbeiro_id with =, tstzrange(inicio, fim) with &&
  ) where (status in ('agendado','confirmado','concluido'))
);
create index if not exists ag_barbeiro_inicio_idx on public.agendamentos(barbeiro_id, inicio);
alter table public.agendamentos enable row level security;
drop policy if exists "agendamentos do barbeiro" on public.agendamentos;
create policy "agendamentos do barbeiro" on public.agendamentos for all
  using (barbeiro_id = auth.uid() and is_aprovado())
  with check (barbeiro_id = auth.uid() and is_aprovado());

-- ---------- PRODUTOS VENDIDOS ----------
create table if not exists public.vendas_produtos (
  id uuid primary key default gen_random_uuid(),
  barbeiro_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  agendamento_id uuid references public.agendamentos(id) on delete cascade,
  cliente_id uuid references public.clientes(id) on delete set null,
  cliente_nome text,
  produto_id uuid references public.produtos(id) on delete set null,
  produto_nome text not null,
  quantidade int not null check (quantidade > 0),
  preco_unit numeric(10,2) not null,
  forma_pagamento text,
  created_at timestamptz not null default now()
);
create index if not exists vp_barbeiro_idx on public.vendas_produtos(barbeiro_id, created_at);
alter table public.vendas_produtos enable row level security;
drop policy if exists "vendas do barbeiro" on public.vendas_produtos;
create policy "vendas do barbeiro" on public.vendas_produtos for select
  using (barbeiro_id = auth.uid() and is_aprovado());

-- ---------- AGENDA DA EQUIPE (sem valores) ----------
create or replace function public.agenda_equipe(p_inicio timestamptz, p_fim timestamptz)
returns table (id uuid, barbeiro_id uuid, cliente_nome text, servico_nome text,
               inicio timestamptz, fim timestamptz, status text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_aprovado() then raise exception 'Acesso não aprovado'; end if;
  return query
    select a.id, a.barbeiro_id, a.cliente_nome, a.servico_nome, a.inicio, a.fim, a.status
    from agendamentos a
    where a.inicio < p_fim and a.fim > p_inicio and a.status <> 'cancelado'
    order by a.inicio;
end $$;

-- ---------- FECHAR ATENDIMENTO (comanda) ----------
-- p_itens: [{"produto_id":"...","quantidade":1}]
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
    desconto = coalesce(p_desconto,0), concluido_em = now()
  where id = ag.id;
end $$;

-- ---------- VENDA AVULSA (cliente comprou sem cortar) ----------
create or replace function public.vender_produtos(
  p_cliente uuid, p_cliente_nome text, p_itens jsonb, p_forma text)
returns void language plpgsql security definer set search_path = public as $$
declare it jsonb; pr produtos; q int;
begin
  if not is_aprovado() then raise exception 'Acesso não aprovado'; end if;
  if p_cliente is not null and not exists(select 1 from clientes where id = p_cliente and barbeiro_id = auth.uid()) then
    raise exception 'Cliente não encontrado';
  end if;
  for it in select * from jsonb_array_elements(coalesce(p_itens,'[]'::jsonb)) loop
    q := (it->>'quantidade')::int;
    select * into pr from produtos where id = (it->>'produto_id')::uuid for update;
    if pr.id is null then raise exception 'Produto não encontrado'; end if;
    if pr.quantidade < q then raise exception 'Estoque insuficiente de %', pr.nome; end if;
    update produtos set quantidade = quantidade - q where id = pr.id;
    insert into vendas_produtos (barbeiro_id, cliente_id, cliente_nome, produto_id,
      produto_nome, quantidade, preco_unit, forma_pagamento)
    values (auth.uid(), p_cliente, p_cliente_nome, pr.id, pr.nome, q, pr.preco, p_forma);
  end loop;
end $$;

-- ---------- REABRIR ATENDIMENTO (devolve produtos ao estoque) ----------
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
  update agendamentos set status='agendado', concluido_em=null, forma_pagamento=null, desconto=0
  where id = p_agendamento;
end $$;

grant execute on function public.agenda_equipe(timestamptz,timestamptz) to authenticated;
grant execute on function public.fechar_atendimento(uuid,jsonb,text,numeric) to authenticated;
grant execute on function public.vender_produtos(uuid,text,jsonb,text) to authenticated;
grant execute on function public.reabrir_atendimento(uuid) to authenticated;

-- Acesso pela API (projetos novos do Supabase não liberam tabelas novas por padrão)
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.profiles, public.clientes, public.servicos,
  public.produtos, public.agendamentos to authenticated;
grant select on public.vendas_produtos to authenticated;
grant select, insert, update, delete on all tables in schema public to service_role;
