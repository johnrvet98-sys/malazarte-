-- Dados públicos para o site (somente leitura, sem dados de clientes)

create or replace function public.vitrine_publica()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'barbeiros', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id, 'nome', p.nome, 'cor', p.cor,
        'hora_inicio', to_char(p.hora_inicio, 'HH24:MI'),
        'hora_fim', to_char(p.hora_fim, 'HH24:MI'),
        'dias_folga', coalesce(p.dias_folga, '{}')
      ) order by p.created_at)
      from profiles p where p.status = 'aprovado'
    ), '[]'::jsonb),
    'servicos', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', s.id, 'barbeiro_id', s.barbeiro_id, 'nome', s.nome,
        'preco', s.preco, 'duracao_min', s.duracao_min,
        'combo', s.combo_itens is not null and jsonb_array_length(s.combo_itens) > 0
      ) order by s.preco)
      from servicos s
      join profiles p on p.id = s.barbeiro_id and p.status = 'aprovado'
      where s.ativo
    ), '[]'::jsonb)
  );
$$;

-- Horários realmente livres de um barbeiro num dia (passo de 15 min)
create or replace function public.horarios_livres(p_barbeiro uuid, p_data date, p_duracao int)
returns setof text
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_ini time; v_fim time; v_folga smallint[];
  t timestamptz; t_fim timestamptz; v_lim timestamptz;
  tz text := 'America/Sao_Paulo';
begin
  if p_duracao is null or p_duracao < 5 or p_duracao > 300 then return; end if;
  if p_data < (now() at time zone tz)::date or p_data > (now() at time zone tz)::date + 60 then return; end if;

  select hora_inicio, hora_fim, coalesce(dias_folga, '{}') into v_ini, v_fim, v_folga
  from profiles where id = p_barbeiro and status = 'aprovado';
  if not found or v_ini is null or v_fim is null then return; end if;
  if extract(dow from p_data)::smallint = any(v_folga) then return; end if;

  t := (p_data + v_ini) at time zone tz;
  v_lim := (p_data + v_fim) at time zone tz;
  while t + make_interval(mins => p_duracao) <= v_lim loop
    t_fim := t + make_interval(mins => p_duracao);
    if t > now() + interval '30 minutes'
       and not exists (
         select 1 from agendamentos a
         where a.barbeiro_id = p_barbeiro
           and a.status not in ('cancelado', 'faltou', 'concluido')
           and coalesce(a.ordem_chegada, false) = false
           and a.inicio < t_fim and a.fim > t)
       and not exists (
         select 1 from bloqueios b
         where b.barbeiro_id = p_barbeiro and b.inicio < t_fim and b.fim > t)
    then
      return next to_char(t at time zone tz, 'HH24:MI');
    end if;
    t := t + interval '15 minutes';
  end loop;
end;
$$;

revoke all on function public.vitrine_publica() from public;
revoke all on function public.horarios_livres(uuid, date, int) from public;
grant execute on function public.vitrine_publica() to anon, authenticated;
grant execute on function public.horarios_livres(uuid, date, int) to anon, authenticated;
