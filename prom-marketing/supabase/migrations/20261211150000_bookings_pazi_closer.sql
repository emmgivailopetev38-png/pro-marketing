-- 11.12.2026 · „да се направи това при кой е букнат никога да не изчезва в Sales CRM-а“ (Ивайло)
-- Срещата пази своя клоузър в самата себе си:
--   bookings.raw_payload.closer = { id, name, at, by }
--     id   — team_members.id; null = Ивайло / без клоузър (също замразено, историята е заключена);
--     name — името в момента на записа; at — кога (UTC, ISO); by — кой: човекът от екипа,
--            „сайта“, „Ели“, „система“, или „baza:…“ (замразено от тази миграция / тригера).
-- Дотук клоузърът се смяташе всеки път от СЕГАШНИЯ собственик на картона (contacts.owner_id) →
-- освободен лийд, даден на сетър или на друг клоузър, и клоузърът изчезваше или се сменяше
-- и на миналите срещи (на 11.12 две минали срещи „води Теодор“ показваха Джордж).
-- Правилото за четене е в lib/team/sreshta-closer-rules.ts (ключът има ли го — печели той).
--
-- Тук е гаранцията в базата — каквото и да пише в bookings (приложението, синхронът на календара,
-- Cal.com webhook-ът, Хермес, ръчно):
--   1. BEFORE UPDATE: новият raw_payload без `closer` / `booked_by` / подписа „Записа: …“ в
--      `notes` ги взима от стария. Изрично подадена нова стойност (и `closer: null`) печели;
--      сметнатата от самата база (by: 'baza…') само попълва празно — не заменя замразения.
--   2. BEFORE INSERT OR UPDATE: няма ли `closer` — клоузърът на картона (последните 9 цифри на
--      телефона или имейла, както в lib/team/sreshta-kontakt.ts; при два картона — този със
--      собственик), ако е активен член с роля `sales` → замразява се (by: 'baza:karton').
--      Не е намерен → ключът остава липсващ (бъдещата среща ще го получи при даването на
--      картона), ОСВЕН ако срещата получава краен статус (completed / no_show / cancelled /
--      rejected) → замразява се null (by: 'baza:bez-klouzar').
--   3. Еднократно попълване на всички срещи без `closer`, по реда на сигурност:
--      поканата към Ивайло (owner_invite.closer, име) → „води <Име>“ в бележката →
--      получателят на поканата към клоузъра (closer_invite.to, имейл) → сегашният собственик
--      на картона с роля sales → минала среща: null; бъдеща: без ключ.
-- Двете правила (1 и 2) са в една функция и един тригер — за да вървят винаги в този ред.
-- Идемпотентна: create or replace, drop trigger if exists; попълването пипа само редове без `closer`.

-- ── Клоузърът на картона ─────────────────────────────────────────────────────
-- Картонът на човека от срещата: първо по телефона (последните 9 цифри), после по имейла
-- (без запълвачите „bez-imeil@…“, „unknown@unknown“ и „+glas-“ от Ели); при два — този със
-- собственик. Връща собственика, ако е с роля sales (p_samo_aktivni — и активен).
create or replace function public.bookings_karton_closer(p_phone text, p_email text, p_samo_aktivni boolean default true)
returns table (id uuid, full_name text)
language sql
stable
set search_path = public
as $$
  with k as (
    select
      case when length(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')) >= 9
        then right(regexp_replace(p_phone, '\D', '', 'g'), 9) end as p9,
      nullif(lower(btrim(coalesce(p_email, ''))), '') as em
  ),
  karton as (
    select c.owner_id
    from public.contacts c, k
    where (k.p9 is not null
            and length(regexp_replace(coalesce(c.phone, ''), '\D', '', 'g')) >= 9
            and right(regexp_replace(c.phone, '\D', '', 'g'), 9) = k.p9)
       or (k.em is not null
            and k.em !~ '^(bez-imeil@promarketing\.pw|unknown@unknown)$'
            and k.em !~ '\+glas-'
            and lower(btrim(c.email)) = k.em)
    order by
      (k.p9 is not null
        and length(regexp_replace(coalesce(c.phone, ''), '\D', '', 'g')) >= 9
        and right(regexp_replace(c.phone, '\D', '', 'g'), 9) = k.p9) desc,
      (c.owner_id is not null) desc,
      c.id desc
    limit 1
  )
  select m.id, m.full_name
  from karton
  join public.team_members m on m.id = karton.owner_id
  where m.role = 'sales' and (m.active or not p_samo_aktivni)
$$;

comment on function public.bookings_karton_closer(text, text, boolean) is
  'Клоузърът (роля sales) на картона на човека от срещата — по последните 9 цифри на телефона или имейла; при два картона печели този със собственик (11.12.2026)';

-- Само сървърът: функцията не е за публичния API (/rest/v1/rpc), не я вика никой отвън.
revoke all on function public.bookings_karton_closer(text, text, boolean) from public, anon, authenticated;
grant execute on function public.bookings_karton_closer(text, text, boolean) to service_role;

-- ── Тригерът ─────────────────────────────────────────────────────────────────
create or replace function public.bookings_pazi_closer()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_podpis text;
  v_id uuid;
  v_name text;
  v_sega text := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
begin
  if new.raw_payload is null or jsonb_typeof(new.raw_payload) <> 'object' then
    return new;
  end if;

  -- 1. Повторен запис не забравя кой я води и кой я записа.
  if tg_op = 'UPDATE' and old.raw_payload is not null and jsonb_typeof(old.raw_payload) = 'object' then
    -- Стойност, сметната от базата (by: 'baza…'), само попълва — не заменя замразения клоузър.
    -- Нужно за INSERT … ON CONFLICT DO UPDATE (Cal.com webhook-ът): BEFORE INSERT вече е
    -- сложил клоузъра от картона в EXCLUDED, преди да стане ясно, че редът съществува.
    if (old.raw_payload ? 'closer')
       and (not (new.raw_payload ? 'closer')
            or (coalesce(new.raw_payload -> 'closer' ->> 'by', '') like 'baza%'
                and (new.raw_payload -> 'closer') is distinct from (old.raw_payload -> 'closer'))) then
      new.raw_payload := new.raw_payload || jsonb_build_object('closer', old.raw_payload -> 'closer');
    end if;
    if not (new.raw_payload ? 'booked_by') and (old.raw_payload ? 'booked_by') then
      new.raw_payload := new.raw_payload || jsonb_build_object('booked_by', old.raw_payload -> 'booked_by');
    end if;
    -- Подписът „… · Записа: Сезер Дурмуш“ („Записа се сам“ няма двоеточие и не е подпис).
    v_podpis := nullif(btrim(substring(coalesce(old.raw_payload ->> 'notes', '') from 'Записа:\s*([^·(\n]+)')), '');
    if v_podpis is not null and coalesce(new.raw_payload ->> 'notes', '') !~ 'Записа:' then
      new.raw_payload := new.raw_payload || jsonb_build_object(
        'notes',
        concat_ws(' · ', nullif(btrim(coalesce(new.raw_payload ->> 'notes', '')), ''), 'Записа: ' || v_podpis)
      );
    end if;
  end if;

  -- 2. Няма замразен клоузър → от картона; краен статус без клоузър → замразява се „без клоузър“.
  if not (new.raw_payload ? 'closer') then
    select kc.id, kc.full_name into v_id, v_name
    from public.bookings_karton_closer(new.attendee_phone, new.attendee_email, true) kc;
    if v_id is not null then
      new.raw_payload := new.raw_payload || jsonb_build_object(
        'closer', jsonb_build_object('id', v_id, 'name', v_name, 'at', v_sega, 'by', 'baza:karton')
      );
    elsif new.status in ('completed', 'no_show', 'cancelled', 'rejected') then
      new.raw_payload := new.raw_payload || jsonb_build_object(
        'closer', jsonb_build_object('id', null, 'name', null, 'at', v_sega, 'by', 'baza:bez-klouzar')
      );
    end if;
  end if;

  return new;
end;
$$;

comment on function public.bookings_pazi_closer() is
  'raw_payload.closer / booked_by / подписът „Записа:“ не изчезват при запис; липсващ closer се замразява от картона (11.12.2026)';

revoke all on function public.bookings_pazi_closer() from public, anon, authenticated;

drop trigger if exists bookings_pazi_closer on public.bookings;
create trigger bookings_pazi_closer
  before insert or update on public.bookings
  for each row execute function public.bookings_pazi_closer();

-- ── Еднократно попълване на старите срещи ────────────────────────────────────
-- Само редовете без `closer`. updated_at не се пипа — това е попълване, не промяна по срещата.
with b as (
  select b.id, b.scheduled_at, b.raw_payload as r, b.attendee_phone, b.attendee_email
  from public.bookings b
  where jsonb_typeof(b.raw_payload) = 'object'
    and not (b.raw_payload ? 'closer')
),
kandidati as (
  select
    b.id,
    b.scheduled_at,
    coalesce(
      -- поканата към Ивайло пази името на клоузъра, с когото е записана (/ekip, /booking)
      (select jsonb_build_object('id', m.id, 'name', m.full_name, 'by', 'baza:pokana')
         from public.team_members m
        where lower(btrim(m.full_name)) = lower(btrim(b.r -> 'owner_invite' ->> 'closer'))
        order by m.active desc, m.created_at
        limit 1),
      -- „… · води <Име>“ в бележката (/booking, /razgovor); последното срещане
      (select jsonb_build_object('id', m.id, 'name', m.full_name, 'by', 'baza:belezhka')
         from public.team_members m
        where lower(btrim(m.full_name)) = lower(btrim(substring(coalesce(b.r ->> 'notes', '') from '^.*води\s+([^·(\n]+)')))
        order by m.active desc, m.created_at
        limit 1),
      -- получателят на поканата за календара на клоузъра
      (select jsonb_build_object('id', m.id, 'name', m.full_name, 'by', 'baza:pokana-klouzar')
         from public.team_members m
        where lower(btrim(m.email)) = lower(btrim(b.r -> 'closer_invite' ->> 'to'))
        order by m.active desc, m.created_at
        limit 1),
      -- сегашният собственик на картона, ако е клоузър (както се показваше досега — и неактивен)
      (select jsonb_build_object('id', kc.id, 'name', kc.full_name, 'by', 'baza:karton')
         from public.bookings_karton_closer(b.attendee_phone, b.attendee_email, false) kc
        limit 1)
    ) as c
  from b
)
update public.bookings t
set raw_payload = t.raw_payload || jsonb_build_object(
  'closer',
  case
    when k.c is not null then jsonb_build_object(
      'id', k.c ->> 'id',
      'name', k.c ->> 'name',
      'at', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
      'by', k.c ->> 'by'
    )
    else jsonb_build_object(
      'id', null,
      'name', null,
      'at', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
      'by', 'baza:bez-klouzar'
    )
  end
)
from kandidati k
where t.id = k.id
  and (k.c is not null or k.scheduled_at < now());

-- ── Проверка след прилагане ──────────────────────────────────────────────────
-- Колко срещи имат замразен клоузър, по източник; „без ключ“ трябва да са само бъдещи:
--
--   select
--     coalesce(raw_payload -> 'closer' ->> 'by', '— без ключ') as ot,
--     count(*) as sreshti,
--     count(*) filter (where raw_payload -> 'closer' ->> 'id' is null and raw_payload ? 'closer') as bez_klouzar,
--     count(*) filter (where not (raw_payload ? 'closer') and scheduled_at < now()) as minali_bez_klyuch,
--     string_agg(distinct raw_payload -> 'closer' ->> 'name', ', ') as klouzari
--   from public.bookings
--   group by 1
--   order by 2 desc;
