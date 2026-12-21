-- 30.11.2026 · /ekip/razgovori и /ekip/trenirovka
-- 1) razgovor_analizi — разборът на проведената среща (от преписа), по една редица на среща.
--    Редицата се ражда като 'pending' от бутона „🧠 Поискай анализ“ в /ekip/razgovori;
--    планираната задача на Claude прави разбора и го пише през POST /api/crm/razgovor-analiz (status 'done').
-- 2) trenirovki — ролевите тренировки с AI лийда (диалогът, разборът, оценката).

create table if not exists public.razgovor_analizi (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  contact_id uuid null,
  team_member_id uuid null,
  status text not null default 'pending' check (status in ('pending', 'done', 'failed')),
  requested_by text,
  obobshtenie text,
  dobre jsonb,
  za_podobrenie jsonb,
  ocenki jsonb,
  citati jsonb,
  sledvashta_stapka text,
  model text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint razgovor_analizi_booking_id_key unique (booking_id)
);

create index if not exists razgovor_analizi_status_idx on public.razgovor_analizi (status);
create index if not exists razgovor_analizi_team_member_idx on public.razgovor_analizi (team_member_id);

alter table public.razgovor_analizi enable row level security;

create table if not exists public.trenirovki (
  id uuid primary key default gen_random_uuid(),
  team_member_id uuid null,
  scenarii_id text not null,
  dialog jsonb not null default '[]'::jsonb,
  razbor text,
  ocenka int check (ocenka is null or (ocenka between 1 and 10)),
  created_at timestamptz not null default now()
);

create index if not exists trenirovki_member_created_idx on public.trenirovki (team_member_id, created_at desc);
create index if not exists trenirovki_created_idx on public.trenirovki (created_at desc);

alter table public.trenirovki enable row level security;
