-- Помощникът в афилиейт програмата (27.12.2026): дневник на въпросите към него.
-- Един ред = един написан въпрос (бутоните не се записват), без телефони, имейли, ЕГН и сметки:
-- кодът ги маха преди записа. prateno = човекът е натиснал „Прати на Ивайло“. za_vsichki = отговорът на Ивайло
-- важи за всички и помощникът го казва на всеки, който пита същото. Идемпотентна.
-- RLS е включен БЕЗ политики: чете и пише само service role от сървъра.

create table if not exists public.afiliat_vaprosi (
  id uuid primary key default gen_random_uuid(),
  -- празно за гост без профил, а след време и за допълненията, важащи за всички
  afiliat_id uuid null references public.afiliati(id) on delete set null,
  -- отговори ли Ивайло „за всички“, тук влиза изчистеният от него въпрос, а не написаното от афилиейта
  tekst text not null check (char_length(tekst) between 1 and 600),
  -- ключът на темата, с която помощникът е отговорил („nerazbran“, ако не е познал)
  tema text not null,
  tochki numeric(6,2) not null default 0,
  razbran boolean not null,
  prateno boolean not null default false,
  otgovor text null check (otgovor is null or char_length(otgovor) <= 4000),
  otgovoren_at timestamptz null,
  -- кога питалият е видял отговора в помощника
  vidyan_at timestamptz null,
  za_vsichki boolean not null default false,
  -- други начини да се зададе същото, по един на ред (пише ги Ивайло)
  oshte text null,
  -- отговорен или отметнат: излиза от списъците за работа в админа
  reshen boolean not null default false,
  created_at timestamptz not null default now()
);

comment on table public.afiliat_vaprosi is 'Въпросите към помощника в афилиейт програмата и отговорите на Ивайло. Само service role.';

create index if not exists afiliat_vaprosi_created_idx on public.afiliat_vaprosi (created_at desc);
-- дневният таван и броят на пратените за един профил
create index if not exists afiliat_vaprosi_afiliat_idx on public.afiliat_vaprosi (afiliat_id, created_at desc);
create index if not exists afiliat_vaprosi_novi_idx on public.afiliat_vaprosi (afiliat_id) where otgovor is not null and vidyan_at is null;
create index if not exists afiliat_vaprosi_za_vsichki_idx on public.afiliat_vaprosi (otgovoren_at desc) where za_vsichki;

alter table public.afiliat_vaprosi enable row level security;
revoke all on public.afiliat_vaprosi from anon, authenticated;
