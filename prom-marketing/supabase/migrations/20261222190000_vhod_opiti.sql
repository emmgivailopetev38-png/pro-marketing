-- ⏸ НЕ Е ПРИЛОЖЕНА (22.12.2026): чака „да“. Кодът още не я ползва.
-- Траен брояч на грешните опити за вход (/admin, /ekip, /razgovorat), общ за всички инстанции.
-- Днес броячът е в паметта на инстанцията (lib/security/vhod-limit.ts).
-- Идемпотентна. RLS е включен БЕЗ политики: чете и пише само service role от сървъра.

create table if not exists public.vhod_opiti (
  -- отпечатък (sha256) на „вход:акаунт:ip“ — без имейли и IP адреси в явен вид
  klyuch text primary key check (klyuch ~ '^[0-9a-f]{64}$'),
  broi integer not null default 0,
  prozorec_do timestamptz not null
);
create index if not exists vhod_opiti_prozorec_idx on public.vhod_opiti (prozorec_do);
alter table public.vhod_opiti enable row level security;

-- Брои опита с една атомарна заявка (паралелните не се губят). true = над лимита.
create or replace function public.vhod_opit(p_klyuch text, p_max int, p_min int) returns boolean
language sql security definer set search_path = '' as $$
  insert into public.vhod_opiti as v (klyuch, broi, prozorec_do)
  values (p_klyuch, 1, now() + make_interval(mins => p_min))
  on conflict (klyuch) do update
     set broi = case when v.prozorec_do <= now() then 1 else v.broi + 1 end,
         prozorec_do = case when v.prozorec_do <= now() then now() + make_interval(mins => p_min) else v.prozorec_do end
  returning broi > p_max;
$$;
revoke all on function public.vhod_opit(text, int, int) from public, anon, authenticated;
grant execute on function public.vhod_opit(text, int, int) to service_role;
