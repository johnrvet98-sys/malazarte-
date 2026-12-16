-- =========================================================
-- Malazarte — Bloquear horário (almoço, folga, compromisso)
-- Cada barbeiro bloqueia só a própria agenda; a equipe vê o bloqueio na grade.
-- =========================================================
create table if not exists public.bloqueios (
  id uuid primary key default gen_random_uuid(),
  barbeiro_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  inicio timestamptz not null,
  fim timestamptz not null,
  motivo text not null default 'Bloqueado',
  created_at timestamptz not null default now(),
  constraint bloqueio_periodo check (fim > inicio and fim - inicio <= interval '16 hours'),
  constraint bloqueio_motivo check (char_length(motivo) between 1 and 60)
);
create index if not exists bloqueios_barbeiro_inicio on public.bloqueios (barbeiro_id, inicio);
alter table public.bloqueios enable row level security;

drop policy if exists bloqueios_ver on public.bloqueios;
create policy bloqueios_ver on public.bloqueios for select to authenticated using (is_aprovado());
drop policy if exists bloqueios_criar on public.bloqueios;
create policy bloqueios_criar on public.bloqueios for insert to authenticated with check (barbeiro_id = auth.uid() and is_aprovado());
drop policy if exists bloqueios_mudar on public.bloqueios;
create policy bloqueios_mudar on public.bloqueios for update to authenticated using (barbeiro_id = auth.uid() and is_aprovado()) with check (barbeiro_id = auth.uid());
drop policy if exists bloqueios_apagar on public.bloqueios;
create policy bloqueios_apagar on public.bloqueios for delete to authenticated using (barbeiro_id = auth.uid() and is_aprovado());
grant select, insert, update, delete on public.bloqueios to authenticated;

-- grade da equipe passa a mostrar os bloqueios (status 'bloqueio')
create or replace function public.agenda_equipe(p_inicio timestamptz, p_fim timestamptz)
returns table (id uuid, barbeiro_id uuid, cliente_nome text, servico_nome text,
               inicio timestamptz, fim timestamptz, status text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_aprovado() then raise exception 'Acesso não aprovado'; end if;
  return query
    select x.* from (
      select a.id, a.barbeiro_id, a.cliente_nome, a.servico_nome, a.inicio, a.fim, a.status::text
      from agendamentos a
      where a.inicio < p_fim and a.fim > p_inicio and a.status <> 'cancelado'
      union all
      select b.id, b.barbeiro_id, b.motivo, 'Horário bloqueado'::text, b.inicio, b.fim, 'bloqueio'::text
      from bloqueios b
      where b.inicio < p_fim and b.fim > p_inicio
    ) x
    order by x.inicio;
end $$;
grant execute on function public.agenda_equipe(timestamptz,timestamptz) to authenticated;
