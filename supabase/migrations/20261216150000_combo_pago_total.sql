-- =========================================================
-- Malazarte — Combo pago inteiro (carimbo "PAGO")
-- O combo é pago de uma vez (valor total), em qualquer momento.
-- Marcar como pago soma o valor no financeiro na data do pagamento.
-- =========================================================
alter table public.pacotes
  add column if not exists pago_em timestamptz,
  add column if not exists pago_forma text;

-- combos antigos que já foram pagos na venda
update public.pacotes set pago_em = created_at, pago_forma = forma_pagamento
 where forma_pagamento is not null and pago_em is null;

create or replace function public.pagar_combo(p_pacote uuid, p_pago boolean, p_forma text default null)
returns public.pacotes language plpgsql security definer set search_path = public as $$
declare pc pacotes;
begin
  if not is_aprovado() then raise exception 'Acesso não aprovado'; end if;
  update pacotes set
    pago_em = case when p_pago then coalesce(pago_em, now()) else null end,
    pago_forma = case when p_pago then coalesce(p_forma, pago_forma, 'Pix') else null end
  where id = p_pacote and barbeiro_id = auth.uid()
  returning * into pc;
  if pc.id is null then raise exception 'Combo não encontrado'; end if;
  return pc;
end $$;
grant execute on function public.pagar_combo(uuid, boolean, text) to authenticated;
