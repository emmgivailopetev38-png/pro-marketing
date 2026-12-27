-- Афилиейт програмата (27.12.2026): партньорите вече не записват срещи. Готовият линк на всеки
-- профил води към презентацията (/prezentacia), където човекът оставя телефона си.
-- Пуска се веднага СЛЕД новия код: старият код прави линк към /booking, ако не намери такъв.
-- Идемпотентна.

-- (а) Всеки профил има най-много една „Моята презентация“.
create unique index if not exists afiliat_linkove_edna_prezentacia
  on public.afiliat_linkove (afiliat_id)
  where cel = '/prezentacia' and etiket = 'Моята презентация';

-- (б) Старият готов линк за среща става линк с презентацията. Кодът, кликовете и клиентите остават.
-- Профил, който вече има новия линк, се пропуска, за да не спре индексът горе цялата миграция;
-- старият му ред се чете като презентация от кода (ePrezentacia).
update public.afiliat_linkove as l
set cel = '/prezentacia', etiket = 'Моята презентация'
where l.cel = '/booking'
  and l.etiket = 'Линк за среща'
  and not exists (
    select 1
    from public.afiliat_linkove as n
    where n.afiliat_id = l.afiliat_id
      and n.cel = '/prezentacia'
      and n.etiket = 'Моята презентация'
  );

-- (в) Старият индекс вече не пази нищо. Линковете към /booking с друго име не се пипат:
-- /r/<код> ги води към презентацията.
drop index if exists public.afiliat_linkove_edin_za_sreshta;
