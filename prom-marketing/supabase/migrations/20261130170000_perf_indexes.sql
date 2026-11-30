-- Скорост на CRM-а (30.11.2026).
--
-- Проверено с EXPLAIN ANALYZE на живата база: горещите заявки на /ekip вече
-- имат индекси (contact_id+occurred_at, activity_type+occurred_at, occurred_at,
-- created_by) и вървят за 3–10 ms. Единственото пълно обхождане на
-- contact_activities е търсенето по префикс на metadata->>'dedupe_key'
-- (крон lead-reminders на всеки 30 мин, дневният отчет, фактурите):
-- `like 'phone-booking:%'` / 'invoice-overdue:%' / 'offer-reminder:%' →
-- Seq Scan на всичките ~10 000 реда (средно 297 ms, 1 887 пъти в pg_stat_statements).
-- text_pattern_ops позволява индекса за LIKE 'префикс%'.

create index if not exists contact_activities_dedupe_key_idx
  on public.contact_activities ((metadata->>'dedupe_key') text_pattern_ops);

-- Стабилният ред за страниците на allRows (occurred_at, id) при прозорците
-- по дата (/ekip/napredak, /ekip/ekipat, /admin): индекс вместо сортиране.
create index if not exists contact_activities_occurred_id_idx
  on public.contact_activities (occurred_at, id);
