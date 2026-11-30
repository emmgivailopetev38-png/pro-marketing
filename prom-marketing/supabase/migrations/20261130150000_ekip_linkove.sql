-- 30.11.2026 · /ekip/trenirovka
-- ekip_linkove — външните линкове на екипа на едно място:
--   'sesia'  = booking линковете за лична сесия за разбор при RevStream (Рей и екипа му);
--   'skript' = скриптовете за продажби.
-- Подредба по red (по-малкото е по-горе); active = false го скрива, без да се трие.

create table if not exists public.ekip_linkove (
  id uuid primary key default gen_random_uuid(),
  vid text not null check (vid in ('sesia', 'skript')),
  ime text not null,
  url text not null,
  opisanie text,
  red int not null default 0,
  active boolean not null default true,
  created_at timestamptz default now()
);

create index if not exists ekip_linkove_vid_red_idx on public.ekip_linkove (vid, red);

alter table public.ekip_linkove enable row level security;
