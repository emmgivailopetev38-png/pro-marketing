-- 11.12.2026 · синхронът „Отчет EOD“ ↔ таблицата на Рей („EOD Tracker“, Google Sheet)
-- Скриптът scripts/eod-sinhron/Code.gs → /api/ekip/otchet-sheet на всеки 15 минути;
-- правилата са в lib/team/otchet-sheet-rules.ts. Идемпотентна: може да се пуска повече от веднъж.
--
-- ekip_eod (отчетът, който човекът дописва):
--   notes           — колоната „Notes“ на Рей (идва от таблицата);
--   sheet_synced_at — кога таблицата за последно е променила отчета („📄 от таблицата“ в „Дневник“).
--
-- ekip_eod_sheet — паметта на синхрона, по един ред на ден × вид × човек. Отделна таблица, защото
-- синхронът помни и редове, за които отчет в CRM-а няма (таблицата има ред само с числата от
-- бутоните) — ред в ekip_eod би отбелязал деня като „попълнен“, без човекът да е попълнил нищо.
--   red, ime    — редът в листа и името, както е там („George Mandazhiev“);
--   sheet_hash  — отпечатъкът на реда при последното внасяне (бързото „променен ли е“);
--   h           — отпечатък на всяко дописано поле, както е видяно в таблицата при последното внасяне;
--   c           — отпечатък на стойността в CRM-а, когато полето за последно е било същото като в таблицата;
--   n           — отпечатък на написаното от синхрона (да не се внесе обратно като писано на ръка);
--   chisla      — числата, писани НА РЪКА в таблицата (Calls Booked, Showed up…) — само за сравнение
--                 с бутоните („⚠️ в таблицата: 3“); истината са числата от CRM-а.
-- Достъп само през сървъра (service role): RLS е включен, без политики.

alter table public.ekip_eod add column if not exists notes text;
alter table public.ekip_eod add column if not exists sheet_synced_at timestamptz;

create table if not exists public.ekip_eod_sheet (
  id uuid primary key default gen_random_uuid(),
  vid text not null check (vid in ('setter', 'closer')),
  den date not null,
  chovek_key text not null,
  red int,
  ime text,
  sheet_hash text,
  h jsonb not null default '{}'::jsonb,
  c jsonb not null default '{}'::jsonb,
  n jsonb not null default '{}'::jsonb,
  chisla jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (vid, den, chovek_key)
);

create index if not exists ekip_eod_sheet_den_idx on public.ekip_eod_sheet (den desc);

alter table public.ekip_eod_sheet enable row level security;
revoke all on public.ekip_eod_sheet from anon, authenticated;
