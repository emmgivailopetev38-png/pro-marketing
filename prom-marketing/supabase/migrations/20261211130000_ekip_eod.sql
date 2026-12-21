-- 11.12.2026 · /ekip/otchet („Отчет EOD“ — таблицата на Рей в CRM-а)
-- ekip_eod — каквото човекът дописва в края на деня; числата от бутоните (набирания, вдигнали,
-- follow-up, записани, срещи, дошли, DQ, сделки) НЕ са тук — смятат се от CRM-а като в „Табло“.
-- Един ред = един ден на един човек в едно качество (vid: 'setter' | 'closer').
--   chovek_key — slug-ът на човека (същият ключ като в „Табло“; собственикът е 'ivailo');
--   auto       — снимка на автоматичните числа в момента на записа (за проверка, не за смятане).
-- Достъп само през сървъра (service role): RLS е включен, без политики.

create table if not exists public.ekip_eod (
  id uuid primary key default gen_random_uuid(),
  chovek_key text not null,
  member_id uuid references public.team_members(id) on delete set null,
  den date not null,
  vid text not null check (vid in ('setter', 'closer')),
  messages_sent int check (messages_sent is null or messages_sent >= 0),
  cash_collected numeric(12, 2) check (cash_collected is null or cash_collected >= 0),
  revenue_generated numeric(12, 2) check (revenue_generated is null or revenue_generated >= 0),
  rating smallint check (rating is null or rating between 1 and 10),
  objections text,
  struggles text,
  auto jsonb not null default '{}'::jsonb,
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (chovek_key, den, vid)
);

create index if not exists ekip_eod_den_idx on public.ekip_eod (den desc);

alter table public.ekip_eod enable row level security;
revoke all on public.ekip_eod from anon, authenticated;
