# Най-силните „уау“ парчета от старите демота

Пише се на ръка, никой скрипт не го презаписва. Едно ново демо взима най-много едно парче: `cp` в папката му, данните от неговия `danni.ts`, цветовете през променливите на комплекта (`--ak`, `--kart`, `--t`…). Рамка, водач, отчет и секции не се копират, те са в комплекта.
Пътищата са от `prom-marketing/app/`. `T=t/[slug]/demo`. CSS: от посочения модул вземи само класовете, които парчето ползва (`grep -o "st\.[a-zA-Z]*" <файл> | sort -u`).

| # | Какво става пред очите | За кого става | Файлове за `cp` (редове) | Зависи от |
|---|---|---|---|---|
| 1 | Обаждане сменя маршрута на шофьора и бройките за кухнята за утре | доставки, кетъринг, куриери, социални услуги | `demo/patronazh/milen/EkranObazhdania.tsx` (18–213), `smetki.ts` (46–140) | `danni.ts` (SABITIA, KLIENTI), `useDen.ts`, `ekrani.module.css` |
| 2 | „Опитай сам“: избираш клиент и промяна, числата светват навсякъде | всеки, при когото една промяна тръгва към няколко души | `demo/patronazh/milen/OpitaiSam.tsx` (12–95) | `smetki.ts` (broevi, opitPromyana 229) |
| 3 | Табло с 6 обаждания наведнъж: броячи, лента, карта на избраното | дистрибуция, производство, склад, кол център | `demo/zayavki/natur-aliment/EkranObazhdania.tsx` (31–402), `Lenta.tsx` | `danni.ts`, `obshti.tsx`, `tipove.ts`, състоянието в `ZayavkiDemo.tsx` |
| 4 | Истински запис с балончета, които вървят със звука | гласов агент, щом имаме записан разговор | `demo/zayavki/natur-aliment/Pleyar.tsx` (11–167), `useRazgovor.ts` (30–180), `razgovor.ts` | mp3 в `public/`, надпис „🤖 AI глас · истински запис“ |
| 5 | Жив разговор с агента от едно натискане, с резервен текстов разговор | хотели, приемни, лекари (само с платен гласов доставчик) | `demo/hotel/park-plovdiv/ZhivRazgovor.tsx` (18–139), `Primer.tsx` (15–111), `useRazgovor.ts` | отделен демо агент, API маршрутът му, `glasov-agent-probvai-sam.md` |
| 6 | Документи влизат един по един, AI ги чете и ги въвежда | счетоводство, застраховане, логистика, администрация | `demo/schetovodstvo/ina/EkranDokumenti.tsx` (26–262) | `danni.ts` (документите), `obshti.tsx`, `sistema.module.css` |
| 7 | „📸 Снимай фактура“: избираш снимка и полетата се попълват | счетоводство, търговия, автопарк | `demo/schetovodstvo/ina/Snimai.tsx` (11–124) | `danni.ts`, `sistema.module.css`; снимките са рисувани с CSS |
| 8 | Молба със селфи → „Одобри“ → QR карта → вратата светва зелено | фитнес, паркинг, коуъркинг, къща за гости без рецепция | `demo/fitnes/kazanlak/Telefoni.tsx` (8–221), `Rama.tsx` (vrataZa 26–43) | `danni.ts`, `fitnes.module.css` |
| 9 | Гласово във Viber става оферта ред по ред, „Готова за пращане ✓“ | майстори, ремонти, градини, монтаж | `demo/programa/svilen/Oferta.tsx` (21–283) | `danni.ts` (цените), `obshti.tsx`, `svilen.module.css` |
| 10 | Запитване от сайта става оферта по неговите цени, той я одобрява | строителство, услуги с ценоразпис | `T/bulstroy/EkranOferti.tsx` (10–137), `useBulstroy.ts` | `danni.ts` (USLUGI, redoveOferta), `ekrani.module.css` |
| 11 | Родителят записва час, колоната на точния специалист светва | медицински и детски центрове, салони, сервизи | `T/nish/EkranZapisvane.tsx` (13–169), `TelefonRoditel.tsx`, `smetki.ts` | `danni.ts`, `useDen.ts`, `ekrani.module.css` |
| 12 | Клиентът пише, AI отговаря, часът светва в графика на 7 майстори | барбершоп, козметика, зъболекари | `demo/barber/grit/Recepcionist.tsx` (14–147), `Grafik.tsx` (11–88) | `danni.ts`, `chat`, `hooks.ts`, `sastoyanie.ts`, `useGrit.ts` |
| 13 | Папка със снимки става подредена седмица от публикации | маркетинг, заведения, магазини, занаяти | `demo/marketing/erik/EkranSedmica.tsx` (15–196), `Snimki.tsx` (172–216 и рисунките над тях) | `danni.ts`, `useMashina.ts`, `PaneliSedmica.tsx`, `snimki.module.css` |
| 14 | Къща от чертеж в 3D с разходка (тежко, първо умението `3d-do-posledniya-detail`) | интериор, строителство, мебели | анонимното копие `demo/3d/kashta/` цялото; за продукт в кутия `demo/3d/magazin/Kutii.tsx` (13–86) + `Kutiya3D.tsx` + `_tri/` | three, `Scena3DLazy`, резервен изглед без WebGL |

## Кога да не копираш
- Ако събитията са „обаждане → ред в списък“, стига `useDen` + `Telefon` + свой панел, както в `app/demo/kit/primer/Uau.tsx` (68 реда).
- Парчета 3, 13 и 14 са големи. Копирай само частта, която показва промяната.
- В копието не остават имена, артикули и числа от стария клиент. Търси ги с `grep` преди показване.
