-- Афилиейт програмата (30.12.2026): „Моят екип“. Всеки партньор може да има хора под себе си.
-- Пуска се ПРЕДИ новия код: той чете новите колони при всеки вход. Старият код не ги забелязва.
-- Идемпотентна. RLS е включен БЕЗ политики: чете и пише само service role от сървъра.

-- (а) Кой е над профила, откога и какъв процент взима от сделките на екипа си.
-- procent_ekip е null, докато Ивайло не го зададе: тогава нищо не се смята и не се обещава.
alter table public.afiliati add column if not exists nadreden_id uuid null references public.afiliati(id) on delete set null;
alter table public.afiliati add column if not exists nadreden_ot timestamptz null;
alter table public.afiliati add column if not exists procent_ekip numeric null;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'afiliati_procent_ekip_check' and conrelid = 'public.afiliati'::regclass) then
    alter table public.afiliati add constraint afiliati_procent_ekip_check check (procent_ekip is null or (procent_ekip >= 0 and procent_ekip <= 0.5));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'afiliati_nadreden_ne_e_sam' and conrelid = 'public.afiliati'::regclass) then
    alter table public.afiliati add constraint afiliati_nadreden_ne_e_sam check (nadreden_id is null or nadreden_id <> id);
  end if;
end $$;

create index if not exists afiliati_nadreden_idx on public.afiliati (nadreden_id);

-- (б) Поканите по телефон („➕ Добави човек“). По-дългите вериги ги пази кодът (ekip-rules.ts).
create table if not exists public.afiliat_pokani (
  id uuid primary key default gen_random_uuid(),
  afiliat_id uuid not null references public.afiliati(id) on delete cascade,
  ime text not null check (char_length(ime) between 2 and 120),
  phone text not null,
  phone_key text not null check (phone_key ~ '^[0-9]{7,9}$'),
  sastoyanie text not null default 'chaka' check (sastoyanie in ('chaka', 'v_ekipa', 'ima_profil', 'otkazana')),
  profil_id uuid null references public.afiliati(id) on delete set null,
  created_at timestamptz not null default now()
);
create unique index if not exists afiliat_pokani_afiliat_phone_uidx on public.afiliat_pokani (afiliat_id, phone_key);
create index if not exists afiliat_pokani_phone_idx on public.afiliat_pokani (phone_key, created_at) where sastoyanie = 'chaka';
alter table public.afiliat_pokani enable row level security;

-- (в) Всеки профил има най-много един линк за покана и един „Линк за среща“ (право към календара).
create unique index if not exists afiliat_linkove_edna_pokana
  on public.afiliat_linkove (afiliat_id)
  where cel = '/afiliat/registracia' and etiket = 'Покана за екипа ми';
create unique index if not exists afiliat_linkove_edna_sreshta
  on public.afiliat_linkove (afiliat_id)
  where cel = '/chas' and etiket = 'Линк за среща';
