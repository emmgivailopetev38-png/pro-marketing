-- 22.12.2026 · „Пулс“ — приложението на собственика (/puls)
--
--   puls_sabitia     — лентата: всяко събитие в бизнеса (лийд, среща, плащане, имейл…)
--   puls_abonamenti  — устройствата с включени известия (web push)
--   puls_nastroiki   — един ред: изключени теми и тихи часове (София)
--
-- Темите и важностите са същите като в lib/puls/types.ts (PULS_TEMI, PULS_VAZHNOSTI).
-- Достъп само през сървъра (service role): RLS включен, без политики. Идемпотентна.

create table if not exists public.puls_sabitia (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  tema text not null check (tema in ('zapitvane', 'sreshta', 'prodazhba', 'pari', 'ekip', 'reklama', 'imeil', 'seo', 'sait', 'sistema', 'obzor')),
  vazhnost text not null default 'normalno' check (vazhnost in ('tiho', 'normalno', 'vazhno')),
  zaglavie text not null,
  tekst text null,
  url text null,
  izvor text not null default 'crm',
  -- едно и също събитие не влиза два пъти (null се повтаря свободно)
  dedupe_key text null unique,
  danni jsonb not null default '{}'::jsonb,
  procheteno_at timestamptz null
);

create index if not exists puls_sabitia_created_idx on public.puls_sabitia (created_at desc);
create index if not exists puls_sabitia_tema_idx on public.puls_sabitia (tema, created_at desc);
create index if not exists puls_sabitia_neprocheteni_idx on public.puls_sabitia (tema) where procheteno_at is null;

alter table public.puls_sabitia enable row level security;

create table if not exists public.puls_abonamenti (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  ustroistvo text null,
  posledno_ok_at timestamptz null,
  greshki int not null default 0
);

alter table public.puls_abonamenti enable row level security;

create table if not exists public.puls_nastroiki (
  id int primary key default 1 check (id = 1),
  temi jsonb not null default '{}'::jsonb,
  tih_ot smallint not null default 22 check (tih_ot between 0 and 23),
  tih_do smallint not null default 8 check (tih_do between 0 and 23),
  updated_at timestamptz not null default now()
);

alter table public.puls_nastroiki enable row level security;
