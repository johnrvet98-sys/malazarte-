-- Malazarte — dias de folga fixos de cada barbeiro (0 = domingo … 6 = sábado)
alter table public.profiles add column if not exists dias_folga smallint[] not null default '{}'
  check (dias_folga <@ array[0,1,2,3,4,5,6]::smallint[]);
