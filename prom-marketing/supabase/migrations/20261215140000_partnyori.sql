-- 15.12.2026 · Партньорите (външни търговци на свободна практика, първата: Камелия, Русе)
--
-- ⛔ ИЗОЛИРАНО ОТ ЕКИПА: партньорът НЕ е team_members и неговите фирми НЕ са contacts.
-- Нищо от /ekip, lib/team, CRM API-то, кроновете, Hermes, JARVIS не чете тези таблици
-- (пази го тестът lib/partnyor/izolacia.test.ts). Партньорът говори само с Ивайло.
--
--   partners            — партньорът; вход с таен линк /partnyor/<token> (32 hex), без парола
--   partner_leads       — фирмите, които той си отбелязва
--   partner_activities  — обаждания, изходи, бележки, искания за среща/демо/плащане
--   partner_showcases   — подбраните видео отзиви за една фирма: /t/<slug>/<code>
--   partner_messages    — нишката партньор ↔ Ивайло (from_owner = true → от Ивайло)
--
-- Достъп само през сървъра (service role): RLS е включен, без политики. Идемпотентна.

create table if not exists public.partners (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,40}$'),
  full_name text not null,
  phone text,
  email text,
  city text,
  token text not null unique check (token ~ '^[a-f0-9]{32}$'),
  enabled boolean not null default true,
  notes text,
  views integer not null default 0,
  last_seen_at timestamptz,
  vitrina_views integer not null default 0,
  vitrina_last_viewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.partners add column if not exists vitrina_views integer not null default 0;
alter table public.partners add column if not exists vitrina_last_viewed_at timestamptz;

create table if not exists public.partner_leads (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.partners(id) on delete cascade,
  company text not null,
  person text,
  phone text,
  email text,
  city text,
  industry text,
  need text,
  status text not null default 'new'
    check (status in ('new', 'called', 'interested', 'meeting_requested', 'meeting', 'offer', 'won', 'lost', 'not_now')),
  next_step_at timestamptz,
  deal_value_eur numeric(12, 2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists partner_leads_partner_idx on public.partner_leads (partner_id, updated_at desc);
create index if not exists partner_leads_next_idx on public.partner_leads (partner_id, next_step_at);

create table if not exists public.partner_activities (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.partners(id) on delete cascade,
  lead_id uuid references public.partner_leads(id) on delete set null,
  kind text not null
    check (kind in ('call', 'no_answer', 'message', 'meeting', 'note', 'showcase_sent', 'demo_request', 'meeting_request', 'payment_request')),
  outcome text,
  body text,
  meta jsonb,
  created_at timestamptz not null default now()
);

-- Ако таблицата е създадена от по-ранна версия: check-ът с payment_request и колоната meta.
alter table public.partner_activities add column if not exists meta jsonb;
alter table public.partner_activities drop constraint if exists partner_activities_kind_check;
alter table public.partner_activities add constraint partner_activities_kind_check
  check (kind in ('call', 'no_answer', 'message', 'meeting', 'note', 'showcase_sent', 'demo_request', 'meeting_request', 'payment_request'));

create index if not exists partner_activities_partner_idx on public.partner_activities (partner_id, created_at desc);
create index if not exists partner_activities_lead_idx on public.partner_activities (lead_id, created_at desc);

create table if not exists public.partner_showcases (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.partners(id) on delete cascade,
  lead_id uuid references public.partner_leads(id) on delete set null,
  code text not null unique check (code ~ '^[a-z0-9]{8}$'),
  title text not null,
  video_ids text[] not null default '{}',
  views integer not null default 0,
  last_viewed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists partner_showcases_partner_idx on public.partner_showcases (partner_id, created_at desc);

create table if not exists public.partner_messages (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.partners(id) on delete cascade,
  from_owner boolean not null default false,
  body text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index if not exists partner_messages_partner_idx on public.partner_messages (partner_id, created_at desc);

alter table public.partners enable row level security;
alter table public.partner_leads enable row level security;
alter table public.partner_activities enable row level security;
alter table public.partner_showcases enable row level security;
alter table public.partner_messages enable row level security;
