-- 17.12.2026 · Поръчките за лично демо („🎁 Поръчай демо“ под всеки клиент)
--
--   demo_zayavki          — поръчките на екипа (картон в contacts)
--   partner_demo_zayavki  — поръчките на партньора (фирма в partner_leads)
--
-- Търговецът пише заданието след срещата; задачата на Мака (Claude) взима поръчката,
-- строи демото, слага го под клиента и известява търговеца.
-- ⛔ partner_demo_zayavki е изолирана като другите partner_* таблици: екипът не я чете.
-- Достъп само през сървъра (service role): RLS включен, без политики. Идемпотентна.

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end$$;

-- ── Екипът ──────────────────────────────────────────────────────────────
create table if not exists public.demo_zayavki (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid not null references public.contacts(id) on delete cascade,
  booking_id uuid null references public.bookings(id) on delete set null,
  vid text not null default 'novo' check (vid in ('novo', 'popravka')),
  popravka_na text null,
  poruchal_key text not null,
  poruchal_ime text not null,
  zadanie text not null check (char_length(zadanie) between 20 and 6000),
  zapis_url text null,
  vtori_razgovor_at timestamptz null,
  status text not null default 'nova' check (status in ('nova', 'v_rabota', 'gotovo', 'problem', 'otkazana')),
  demo_path text null,
  tema text null,
  saobshtenie_klient text null,
  belezhka text null,
  opiti int not null default 0,
  vzeta_at timestamptz null,
  gotova_at timestamptz null,
  izvestena_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists demo_zayavki_status_idx on public.demo_zayavki (status, created_at);
create index if not exists demo_zayavki_contact_idx on public.demo_zayavki (contact_id, created_at desc);
create unique index if not exists demo_zayavki_edna_otvorena
  on public.demo_zayavki (contact_id, vid, coalesce(popravka_na, ''))
  where status in ('nova', 'v_rabota');

drop trigger if exists demo_zayavki_set_updated_at on public.demo_zayavki;
create trigger demo_zayavki_set_updated_at
  before update on public.demo_zayavki
  for each row execute function public.set_updated_at();

alter table public.demo_zayavki enable row level security;

-- ── Партньорът ──────────────────────────────────────────────────────────
create table if not exists public.partner_demo_zayavki (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.partners(id) on delete cascade,
  lead_id uuid not null references public.partner_leads(id) on delete cascade,
  vid text not null default 'novo' check (vid in ('novo', 'popravka')),
  popravka_na text null,
  zadanie text not null check (char_length(zadanie) between 20 and 6000),
  zapis_url text null,
  vtori_razgovor_at timestamptz null,
  status text not null default 'nova' check (status in ('nova', 'v_rabota', 'gotovo', 'problem', 'otkazana')),
  demo_path text null,
  tema text null,
  saobshtenie_klient text null,
  belezhka text null,
  opiti int not null default 0,
  vzeta_at timestamptz null,
  gotova_at timestamptz null,
  izvestena_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists partner_demo_zayavki_status_idx on public.partner_demo_zayavki (status, created_at);
create index if not exists partner_demo_zayavki_lead_idx on public.partner_demo_zayavki (lead_id, created_at desc);
create unique index if not exists partner_demo_zayavki_edna_otvorena
  on public.partner_demo_zayavki (lead_id, vid, coalesce(popravka_na, ''))
  where status in ('nova', 'v_rabota');

drop trigger if exists partner_demo_zayavki_set_updated_at on public.partner_demo_zayavki;
create trigger partner_demo_zayavki_set_updated_at
  before update on public.partner_demo_zayavki
  for each row execute function public.set_updated_at();

alter table public.partner_demo_zayavki enable row level security;
