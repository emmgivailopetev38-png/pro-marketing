-- Афилиейт програмата (26.12.2026): бележки за бизнеса на клиента, които афилиейтът добавя
-- по всяко време от „Моите клиенти“, със снимки и скрийншоти към тях. Всяка бележка е отделен
-- ред и стига до картона в CRM-а като активност (v_kartona = true), щом клиентът е приет.
-- Плюс готовият линк за записване на среща на всеки профил. Идемпотентна.
-- RLS е включен БЕЗ политики: чете и пише само service role от сървъра.

create table if not exists public.afiliat_belezhki (
  id uuid primary key default gen_random_uuid(),
  klient_id uuid not null references public.afiliat_klienti(id) on delete cascade,
  afiliat_id uuid not null references public.afiliati(id) on delete cascade,
  -- празен текст е позволен само за бележка със снимки (пази го кодът)
  tekst text not null check (char_length(tekst) <= 1500),
  -- записана ли е вече в картона (contact_activities); при „дубликат“ чака „Признай“
  v_kartona boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists afiliat_belezhki_klient_idx on public.afiliat_belezhki (klient_id, created_at);
create index if not exists afiliat_belezhki_afiliat_idx on public.afiliat_belezhki (afiliat_id, created_at desc);

alter table public.afiliat_belezhki enable row level security;

-- Снимките и скрийншотите към бележките. Файлът е в частния бъкет afiliat-snimki и се раздава
-- само с подписан линк. belezhka_id е празно, докато бележката не е записана.
create table if not exists public.afiliat_snimki (
  id uuid primary key default gen_random_uuid(),
  afiliat_id uuid not null references public.afiliati(id) on delete cascade,
  klient_id uuid not null references public.afiliat_klienti(id) on delete cascade,
  belezhka_id uuid null references public.afiliat_belezhki(id) on delete cascade,
  storage_path text not null unique,
  mime text not null check (mime in ('image/jpeg', 'image/png', 'image/webp')),
  razmer integer not null check (razmer > 0 and razmer <= 8388608),
  created_at timestamptz not null default now()
);
create index if not exists afiliat_snimki_belezhka_idx on public.afiliat_snimki (belezhka_id);
create index if not exists afiliat_snimki_afiliat_idx on public.afiliat_snimki (afiliat_id, created_at desc);

alter table public.afiliat_snimki enable row level security;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('afiliat-snimki', 'afiliat-snimki', false, 8388608, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- Всеки профил има един готов линк за записване на среща (/booking). Прави се сам при първото
-- отваряне на профила; индексът пази от два еднакви при едновременни заявки. Линковете към
-- /booking с друго име (за отделна група) остават колкото иска човекът.
create unique index if not exists afiliat_linkove_edin_za_sreshta
  on public.afiliat_linkove (afiliat_id)
  where cel = '/booking' and etiket = 'Линк за среща';
