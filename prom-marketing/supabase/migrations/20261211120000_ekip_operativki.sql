-- 11.12.2026 · /ekip/operativki
-- ekip_operativki — записите от ежедневните оперативки на екипа по продажбите (Fathom):
--   линкът към записа, резюмето, „Какво решихме“ (decisions: масив от низове)
--   и „Кой какво поема“ (tasks: масив от {who, what}).
-- source: 'manual' (добавено от формата) | 'fathom' (внесено от Fathom; fathom_recording_id пази от двоен внос).
-- hidden = true го скрива от екипа, без да се трие.
-- Достъп само през сървъра (service role): RLS е включен, без политики.

create table if not exists public.ekip_operativki (
  id uuid primary key default gen_random_uuid(),
  held_at timestamptz not null,
  title text not null,
  recording_url text,
  duration_min int check (duration_min is null or duration_min > 0),
  summary text,
  decisions jsonb not null default '[]'::jsonb,
  tasks jsonb not null default '[]'::jsonb,
  participants text[] not null default '{}',
  source text not null default 'manual' check (source in ('manual', 'fathom')),
  fathom_recording_id bigint unique,
  hidden boolean not null default false,
  created_by text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists ekip_operativki_held_at_idx on public.ekip_operativki (held_at desc);

alter table public.ekip_operativki enable row level security;
