-- Афилиейт програмата (22.12.2026): профили, линкове, препоръчани клиенти и плащания.
-- Идемпотентна. RLS е включен БЕЗ политики: чете и пише само service role от сървъра.

create table if not exists public.afiliati (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(full_name) between 2 and 120),
  phone text not null,
  phone_key text not null check (phone_key ~ '^[0-9]{7,9}$'),
  email text null,
  city text null,
  password_hash text not null,
  enabled boolean not null default true,
  test boolean not null default false,
  notes text null,
  uslovia_at timestamptz null,
  last_seen_at timestamptz null,
  -- грешни пароли подред и докога входът е спрян (лимитът важи на всички инстанции)
  vhod_greshni integer not null default 0,
  vhod_blok_do timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists afiliati_phone_key_uidx on public.afiliati (phone_key);

create table if not exists public.afiliat_linkove (
  id uuid primary key default gen_random_uuid(),
  afiliat_id uuid not null references public.afiliati(id) on delete cascade,
  kod text not null check (kod ~ '^[a-z0-9]{6,10}$'),
  cel text not null default '/' check (cel ~ '^/([^/\\]|$)'),
  etiket text null,
  clicks int not null default 0,
  last_click_at timestamptz null,
  created_at timestamptz not null default now()
);
create unique index if not exists afiliat_linkove_kod_uidx on public.afiliat_linkove (kod);
create index if not exists afiliat_linkove_afiliat_idx on public.afiliat_linkove (afiliat_id, created_at desc);

create table if not exists public.afiliat_klienti (
  id uuid primary key default gen_random_uuid(),
  afiliat_id uuid not null references public.afiliati(id) on delete cascade,
  contact_id uuid null references public.contacts(id) on delete set null,
  link_id uuid null references public.afiliat_linkove(id) on delete set null,
  kak text not null check (kak in ('forma', 'link')),
  person text not null,
  company text null,
  phone text null,
  phone_key text null,
  city text null,
  industry text null,
  belezhka text null,
  govorili_na date null,
  sastoyanie text not null default 'priet' check (sastoyanie in ('priet', 'dublikat')),
  zakrila_do date null,
  baza_eur numeric null check (baza_eur is null or baza_eur >= 0),
  procent numeric null check (procent is null or (procent >= 0 and procent <= 1)),
  created_at timestamptz not null default now()
);
create index if not exists afiliat_klienti_afiliat_idx on public.afiliat_klienti (afiliat_id, created_at desc);
create index if not exists afiliat_klienti_contact_idx on public.afiliat_klienti (contact_id);
-- Един картон има най-много един приет афилиейт.
create unique index if not exists afiliat_klienti_edin_priet
  on public.afiliat_klienti (contact_id)
  where sastoyanie = 'priet' and contact_id is not null;

create table if not exists public.afiliat_dvizhenia (
  id uuid primary key default gen_random_uuid(),
  afiliat_id uuid not null references public.afiliati(id) on delete cascade,
  klient_id uuid null references public.afiliat_klienti(id) on delete set null,
  vid text not null check (vid in ('izplashtane', 'nachislenie')),
  suma_eur numeric not null check (suma_eur > 0),
  belezhka text null,
  na_data date not null default current_date,
  created_at timestamptz not null default now()
);
create index if not exists afiliat_dvizhenia_afiliat_idx on public.afiliat_dvizhenia (afiliat_id, na_data desc);

-- Кликът се брои с една атомарна заявка, за да не се губят едновременни кликове.
create or replace function public.afiliat_klik(p_link uuid) returns void
language sql security definer set search_path = '' as $$
  update public.afiliat_linkove set clicks = clicks + 1, last_click_at = now() where id = p_link;
$$;
revoke all on function public.afiliat_klik(uuid) from public, anon, authenticated;
grant execute on function public.afiliat_klik(uuid) to service_role;

-- Грешна парола: броячът расте с една атомарна заявка (едновременни опити не се губят).
-- Стигне ли p_max, броячът се нулира и входът спира за p_min минути.
create or replace function public.afiliat_greshen_vhod(p_id uuid, p_max int, p_min int) returns void
language sql security definer set search_path = '' as $$
  update public.afiliati
     set vhod_blok_do = case when vhod_greshni + 1 >= p_max then now() + make_interval(mins => p_min) else vhod_blok_do end,
         vhod_greshni = case when vhod_greshni + 1 >= p_max then 0 else vhod_greshni + 1 end
   where id = p_id;
$$;
revoke all on function public.afiliat_greshen_vhod(uuid, int, int) from public, anon, authenticated;
grant execute on function public.afiliat_greshen_vhod(uuid, int, int) to service_role;

drop trigger if exists afiliati_set_updated_at on public.afiliati;
create trigger afiliati_set_updated_at
  before update on public.afiliati
  for each row execute function public.set_updated_at();

alter table public.afiliati enable row level security;
alter table public.afiliat_linkove enable row level security;
alter table public.afiliat_klienti enable row level security;
alter table public.afiliat_dvizhenia enable row level security;
