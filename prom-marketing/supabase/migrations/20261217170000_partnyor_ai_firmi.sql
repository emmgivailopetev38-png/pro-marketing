-- 17.12.2026 · AI задачата всяка нощ вписва по 50 проучени фирми за партньора (Камелия, Русе)
alter table public.partner_leads add column if not exists source text not null default 'partner';
alter table public.partner_leads drop constraint if exists partner_leads_source_check;
alter table public.partner_leads add constraint partner_leads_source_check check (source in ('partner','ai'));
alter table public.partner_leads add column if not exists score smallint;
alter table public.partner_leads drop constraint if exists partner_leads_score_check;
alter table public.partner_leads add constraint partner_leads_score_check check (score is null or (score between 0 and 100));
alter table public.partner_leads add column if not exists batch_date date;
alter table public.partner_leads add column if not exists research jsonb;
create index if not exists partner_leads_ai_idx on public.partner_leads (partner_id, source, status, batch_date desc, score desc);
