-- ⏸ НЕ Е ПРИЛОЖЕНА (26.12.2026): чака „да“.
-- Таблици, които се четат и пишат само от сървъра (service role): без права за anon и
-- authenticated. RLS остава включен както досега; това е втората преграда до него.
-- Същото вече е направено за dogovori, team_members и ekip_eod. Идемпотентна.
-- НЕ се пипат: contacts, contact_activities, contact_files (админ страниците ги четат от
-- браузъра), таблиците с политики и sg_* / ak_*.

revoke all on
  public.afiliati,
  public.afiliat_belezhki,
  public.afiliat_dvizhenia,
  public.afiliat_klienti,
  public.afiliat_linkove,
  public.afiliat_snimki,
  public.partners,
  public.partner_activities,
  public.partner_demo_zayavki,
  public.partner_leads,
  public.partner_messages,
  public.partner_showcases,
  public.ekip_linkove,
  public.ekip_operativki,
  public.puls_abonamenti,
  public.puls_nastroiki,
  public.puls_sabitia,
  public.demo_zayavki,
  public.team_invites
from anon, authenticated;

-- Всяка НОВА таблица в public е само за сървъра. Чете ли се от браузъра или с входа на
-- потребителя (и таблиците на играта sg_*) → миграцията ѝ иска изричен grant.
alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated;
