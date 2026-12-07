-- 07.12.2026 · /ekip/materiali + картата на лийда
-- „🔥 Затоплящи материали“ (оперативката на екипа по продажбите, 07.12): линковете за follow-up на
-- едно място — видео отзиви, „какво правим“, доказателства, за фирми, PDF след разговор. При неявил се,
-- „не вдига“ или „ще помисля“ клоузърът и сетърът копират линка (или линка с готово съобщение) с едно
-- докосване. Добавя всеки от екипа по продажбите; скрива (active = false) само мениджърът или Ивайло.
--
--   vid 'zatoplyane' — нов вид в ekip_linkove (дотук само 'sesia' и 'skript');
--   kategoriya       — ключът на категорията: otzivi · kakvo-pravim · dokazatelstva · firmi · pdf
--                      (проверява се в кода, lib/team/zatoplyane-rules.ts);
--   opisanie         — при 'zatoplyane' това е „кога да го пратиш“ (един ред);
--   dobavil          — кой го е добавил от екипа (null = засято от нас).
-- Само добавящо: check-ът на vid става по-широк, две nullable колони, индекс срещу двоен активен линк.

alter table public.ekip_linkove drop constraint if exists ekip_linkove_vid_check;
alter table public.ekip_linkove
  add constraint ekip_linkove_vid_check check (vid in ('sesia', 'skript', 'zatoplyane'));

alter table public.ekip_linkove add column if not exists kategoriya text;
alter table public.ekip_linkove add column if not exists dobavil text;

-- Един и същ линк е активен най-много веднъж във вида си (скритият не пречи да се добави пак).
create unique index if not exists ekip_linkove_vid_url_active_key
  on public.ekip_linkove (vid, url)
  where active;

comment on column public.ekip_linkove.kategoriya is
  'Само за vid = zatoplyane: otzivi | kakvo-pravim | dokazatelstva | firmi | pdf.';
comment on column public.ekip_linkove.dobavil is
  'Кой от екипа е добавил линка (името от CRM-а); null = засято от Ивайло.';

-- Пълнежът: само истински линкове, всеки проверен за 200 на 07.12.2026. Без цени, без записи от
-- уебинарите, без вътрешни документи. Отзивите са тези, които вече стоят публично на сайта.
insert into public.ekip_linkove (vid, kategoriya, ime, url, opisanie, red)
select 'zatoplyane', v.kategoriya, v.ime, v.url, v.opisanie, v.red
from (values
  -- ⭐ Отзиви
  ('otzivi', '🎥 Кати · психолог, Пловдив · видеата ѝ с AI',
    'https://promarketing.pw/otzivi/video/kati.mp4',
    '💜 „Ще стане ли при мен?“, „AI е студено и сложно“. За хора на свободна практика: терапевти, треньори, консултанти.', 1),
  ('otzivi', '🎥 Нели · основател на B2B платформа · AI асистент',
    'https://promarketing.pw/otzivi/video/neli.mp4',
    '„Не съм технически човек“, „какво става след покупката“. И за двата пътя.', 2),
  ('otzivi', '🎥 Иво · кредитен консултант, Плевен · AI система за документите',
    'https://promarketing.pw/otzivi/video/ivo.mp4',
    '🏢 Затрупан с документи, оферти и договори: „колко време ще ми спести?“', 3),
  ('otzivi', '🎥 Клиент от строителството · AI маркетинг (лицето е скрито)',
    'https://promarketing.pw/otzivi/video/stroitel.mp4',
    '🏢 „Ще ми донесе ли запитвания?“ Името му не казваш, само „клиент от строителството“.', 4),
  -- 📊 Доказателства
  ('dokazatelstva', '📄 Доказателствата · фирмата, числата, отзивите (10 стр.)',
    'https://promarketing.pw/bezplatno/dokazatelstvata.pdf',
    '„Кой е Ивайло?“, „Легитимни ли сте?“, „Не вярвам на AI“. И за двата пътя.', 1),
  ('dokazatelstva', '📄 4 фирми, един въпрос: работи ли AI при нас? (7 стр.)',
    'https://promarketing.pw/bezplatno/4-istinski-istorii.pdf',
    '„На кого сте го правили?“, „Ще работи ли в моя бранш?“ Става и за „Пари с AI“.', 2),
  ('dokazatelstva', '🌐 Успехи, видеа и зад кадър',
    'https://promarketing.pw/uspehi',
    'След разговора, докато мисли: числата от CRM-а, истински съобщения от клиенти, системите в действие.', 3),
  -- 🎬 Какво правим
  ('kakvo-pravim', '🎬 Видеото преди срещата · „Пари с AI“ (10 мин)',
    'https://promarketing.pw/pari-s-ai',
    '💜 Не дойде на срещата или каза „ще помисля“: за кого е програмата и как върви. Цената не е в него.', 1),
  ('kakvo-pravim', '💬 Viber каналът на Ивайло · „Допълнителен доход с AI“',
    'https://promarketing.pw/viber',
    '💜 Още не е готов за среща: вижда отблизо какво прави Ивайло с AI.', 2),
  -- 🏢 За фирми
  ('firmi', '🎬 Видеото преди срещата · собственици на фирми (10 мин)',
    'https://promarketing.pw/biznes',
    'Не дойде на срещата или каза „ще помисля“: какво прави AI във фирмата, с истински числа.', 1),
  ('firmi', '🗂 Портфолио · видеа и системи за клиенти (без имена)',
    'https://promarketing.pw/portfolio',
    'Собственикът пита „какво точно правите?“ или „покажете ми примери“.', 2),
  ('firmi', '🧩 Демо по браншове · как изглежда системата при него',
    'https://promarketing.pw/demo',
    '„Ще работи ли при мен?“ Вътре има отделно демо за 9 бранша, той си избира своя.', 3),
  ('firmi', '🎙 Гласът на Ели · гласовият агент на живо от браузъра',
    'https://promarketing.pw/glas',
    '„Гласовите на български звучат роботски“, „клиентите ми искат човек“.', 4),
  ('firmi', '📄 AI наръчник за собственика · 10 задачи за AI (14 стр.)',
    'https://promarketing.pw/narachnik/AI-narachnik-ProMarketing.pdf',
    '„Пратете ми нещо да прочета“, „не знам какво точно може AI“.', 5),
  -- 📄 PDF след разговор (💜 „Пари с AI“ · 🏢 фирми)
  ('pdf', '📄 Парите: как да го направиш, без да те притеснява (10 стр.)',
    'https://promarketing.pw/bezplatno/kak-se-plashta.pdf',
    '💜 „Нямам цялата сума наведнъж“, „имам кредити“, „TBI ми отказа“, „скъпо е“.', 1),
  ('pdf', '📄 Как да познаеш схемата за 2 минути (11 стр.)',
    'https://promarketing.pw/bezplatno/ne-e-shema.pdf',
    '💜 „Пробвах трейдинг и крипто“, „страх ме е да не е измама“.', 2),
  ('pdf', '📄 1 час на вечер: първите 30 дни (10 стр.)',
    'https://promarketing.pw/bezplatno/1-chas-na-vecher.pdf',
    '💜 „Нямам време“, „децата“, „не знам откъде да започна“.', 3),
  ('pdf', '📄 За двама: как да го обсъдите вкъщи (7 стр.)',
    'https://promarketing.pw/bezplatno/za-dvama.pdf',
    '💜 „Ще го обсъдя с жена ми“, „ще питам мъжа ми“.', 4),
  ('pdf', '📄 Тази вечер: 10 фирми без сайт в твоя град (11 стр.)',
    'https://promarketing.pw/bezplatno/10-firmi-tazi-vecher.pdf',
    '💜 „Как ще намеря клиенти?“, „не съм търговец“.', 5),
  ('pdf', '📄 Какво прави AI и какво правиш ти (11 стр.)',
    'https://promarketing.pw/bezplatno/ai-pravi-ti-pravish.pdf',
    '💜 „Не разбирам нищо от AI“, „не разбирам от програмиране“.', 6),
  ('pdf', '📄 Рекламата не Ви носи клиенти? Проверката в 7 точки (9 стр.)',
    'https://promarketing.pw/bezplatno/reklamata-ne-nosi-klienti.pdf',
    '🏢 „Рекламата не ни носи клиенти“, „агенцията не свърши работа“.', 7),
  ('pdf', '📄 Колко Ви струват изпуснатите запитвания (11 стр.)',
    'https://promarketing.pw/bezplatno/izpusnatite-zapitvania.pdf',
    '🏢 „Справяме се и така“, „скъпо е“, губят обаждания и отговарят бавно.', 8),
  ('pdf', '📄 10 въпроса, преди да поверите AI на някого (9 стр.)',
    'https://promarketing.pw/bezplatno/10-vaprosa-predi-ai.pdf',
    '🏢 „Ще помисля“, „ще потърся и други оферти“, „ще го обсъдя със съдружника“.', 9)
) as v(kategoriya, ime, url, opisanie, red)
where not exists (
  select 1 from public.ekip_linkove e
  where e.vid = 'zatoplyane' and e.url = v.url and e.active
);
