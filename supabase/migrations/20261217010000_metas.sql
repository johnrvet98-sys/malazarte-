-- =========================================================
-- Malazarte — Meta do mês de cada barbeiro
-- Só o próprio barbeiro vê e muda a sua meta (igual ao financeiro).
-- =========================================================
create table if not exists public.metas (
  barbeiro_id uuid primary key default auth.uid() references public.profiles(id) on delete cascade,
  valor_mensal numeric(10,2) not null check (valor_mensal > 0 and valor_mensal <= 1000000),
  updated_at timestamptz not null default now()
);
alter table public.metas enable row level security;
drop policy if exists metas_proprias on public.metas;
create policy metas_proprias on public.metas for all to authenticated
  using (barbeiro_id = auth.uid() and is_aprovado()) with check (barbeiro_id = auth.uid() and is_aprovado());
grant select, insert, update, delete on public.metas to authenticated;
