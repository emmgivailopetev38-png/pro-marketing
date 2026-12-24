# Как се пише образец на договор

Правният текст е данни, не код. Работи се само в `lib/dogovori/obrazci/<образец>.ts` и `obshti.ts` (общите членове, приложения и отметки). Един и същ образец се рисува на страницата за подпис, в PDF-а и като празна бланка.

## Проверка: една команда

```bash
export PATH=$HOME/.local/xcode-shim:$HOME/.local/bin:$HOME/.local/node/bin:$PATH
OBRAZEC=sistema npx vitest run lib/dogovori/obrazci/pechat.test.ts
```

`OBRAZEC` е един от `ai_instalacia · sistema · mesechni · akademia_fl · obuchenie_firma`; без него минават всички. Тестът:

- проверява ключовете, условията, таблиците и знаците;
- сглобява образеца за всеки допустим вид клиент и за всеки избор и „да/не“, сменени едно по едно, плюс празната бланка;
- записва текста за четене в `<папка>/<vid>-<klient>.txt` и `<vid>-blanka.txt`. Папката се отпечатва; сменя се с `DOGOVOR_TEKST_DIR=/път`.

Един избор наведнъж не хваща комбинации от два. Ако два блока зависят от два избора заедно, прочети и този случай.

## Правилата

1. **Номер на член не се пише на ръка.** Към член се сочи с `{{chl:id}}` → „чл. 7“, към алинея с `{{al:член:алинея}}` → „чл. 7, ал. 2“, към приложение с `{{pril:id}}` → „Приложение № 1“. Отпадне ли член, номерата се преместват сами.
2. **Препратка към нещо условно стои в блок със същото условие.** Иначе сглобяването спира с „Препратка към липсващо място“.
3. **Единствената алинея в члена излиза без номер**, както е прието. Две и повече: (1), (2)…
4. **Незадължително поле се пише само в блок с `{ pole, popalneno: true }`.** Празно поле извън такъв блок спира изпращането. В бланката вместо него излизат точки.
5. **Числата по подразбиране не се пишат в текста.** Взимат се с `{{st_…}}` от `stoinosti.ts`. Нужно ли е ново число, добавя се там, в `STOINOSTI` и в `STOINOSTI_TEKST`.
6. **Без емоджита, стрелки и отметки** (шрифтът ги няма). Кавичките са „…“, тирето е „–“.
7. **Всяка промяна на текста = нова `versia`** (`2026-12-24.1`, `.2`…). Докато във версията има `zagotovka`, образецът не се одобрява и не се изпраща.
8. **Никакви истински клиенти, ключове и вътрешни цени**: репото е публично.
9. **Местата за подпис (`podpisi`) са точно едно.** Приложенията обикновено са след него.
10. **Чл. от закон се цитира само ако е „ПРОВЕРЕНО“** в проучването. Пише се със закона: „чл. 94 от ЗЗД“.

## Блоковете

| Блок | Как се пише |
|---|---|
| Заглавие | `{ vid: "zaglavie", tekst: "…", nivo: 1 }` · `nivo: 2` е по-малкото |
| Абзац без номер | `{ vid: "abzac", tekst: "…", debel: true }` |
| Член | `{ vid: "chlen", id: "cena", zaglavie: "Цена и плащане", blokove: [ … ] }` · вътре: `alineya`, `spisak`, `tablica`, `abzac` |
| Алинея | `{ vid: "alineya", id: "dds", tekst: "…", tochki: [{ tekst: "…" }] }` · `id` само ако към нея се сочи; точките излизат 1., 2.… |
| Списък | `{ vid: "spisak", nomeriran: true, redove: [{ tekst: "…" }] }` · без `nomeriran` е с „•“ |
| Таблица от данните | `{ vid: "tablica", koloni: KOLONI.vnoski, ot_spisak: "vnoski" }` |
| Постоянна таблица | `{ vid: "tablica", koloni: [{ tekst: "Услуга", dyal: 5 }, { tekst: "Кой плаща", dyal: 3 }], redove: [["Хостинг", "Възложителят"]] }` |
| Приложение | `{ vid: "prilozhenie", id: "obhvat", zaglavie: "Обхват" }` · започва на нова страница и само получава номер; съдържанието му са следващите блокове |
| Нова страница | `{ vid: "nova_stranica" }` |
| Подписи | `{ vid: "podpisi" }` |

`dyal` е относителната ширина на колоната, `dyasno: true` подравнява надясно (за суми).

Алинея извън член (в приложение) е без номер. За номерирани точки в приложение: `spisak` с `nomeriran: true`; за подзаглавие: `zaglavie` с `nivo: 2`.

## Условията (`ako`)

Слагат се на всеки блок, точка от списък, поле, списък и отметка.

```ts
ako: { pole: "poddrazhka", e: true }                          // равно
ako: { pole: "klient_vid", ne: "firma_es" }                   // различно
ako: { pole: "klient_vid", edno_ot: ["npo", "byudzhetna"] }   // едно от
ako: { pole: "dop_ugovorki", popalneno: true }                // попълнено
ako: { i: [ …, … ] }                                          // всички
ako: { ili: [ …, … ] }                                        // поне едно
```

Освен полетата на образеца, условие може да стъпи и на тези, които се смятат сами:

| Ключ | Стойност |
|---|---|
| `potrebitel` | `true` при физическо лице |
| `organizacia` | `true`, когато клиентът подписва чрез представител (фирма, НПО, бюджетна, чужда фирма); `false` при ЕТ, свободна професия и физическо лице |
| `dds_rezhim` | `"bg"` · `"obratno"` (ЕС с проверен номер) · `"izvan"` (извън ЕС) · `"vklyuchen"` (потребител) |
| `prez_targovec` | `true`, когато договорът се сключва чрез упълномощен представител |
| `poddrazhka_kiber` | `true`, когато поддръжката е с киберсигурност |
| `ima_depozit`, `ima_lichni` | Академията: има депозит; има лични срещи |
| `blanka` | `true` в празната бланка: там поле без избор по подразбиране е празно и условният му блок отпада |

## Полетата на формата

Общите групи са в `poleta.ts` и се слагат с `...`. Свои полета се добавят след тях.

| Група | Ключове | За кого |
|---|---|---|
| `poletaKlient(KLIENTI)` | `klient_vid`, `klient_ime`, `klient_eik`, `klient_profesia`, `klient_darzhava`, `klient_reg_nomer`, `klient_dds_nomer`, `vies_proveren`, `klient_adres`, `klient_predstavlyavasht`, `klient_dlazhnost`, `klient_imeil`, `klient_telefon`, `evropeisko_finansirane`, `zhivee_v_chuzhbina` | всички |
| `POLETA_CENA_PROEKT` | `cena_neto`, `shema_plashtane` (`avans_50_50` · `predvaritelno` · `tri_vnoski`), `sreden_etap` | `ai_instalacia`, `sistema`, `obuchenie_firma` |
| `POLE_SROK_PROEKT` | `srok_meseci` | същите |
| `POLETA_PODDRAZHKA` | `poddrazhka`, `cena_poddrazhka` (`"200"` · `"300"`) | `ai_instalacia`, `sistema` |
| `POLETA_MESECHNI` | `usluga_poddrazhka`, `usluga_agent`, `usluga_marketing`, `cena_poddrazhka`, `cena_agent`, `cena_marketing`, `cena_vnedryavane`, `nachalo`, `minimalen_srok` | `mesechni` |
| `POLETA_AKADEMIA` | `programa`, `nachalo`, `nachin_plashtane` (`ednokratno` · `vnoski` · `kredit`), `broi_vnoski`, `kredit_banka`, `depozit`, `garancia` (`nyama` · `parvi_klient`) | `akademia_fl` |
| `POLE_DOP_UGOVORKI` | `dop_ugovorki` | всички |

Свое поле:

```ts
{ grupa: "obhvat", klyuch: "broi_uchastnici", etiket: "Брой участници", tip: "chislo", zadalzhitelno: true, min: 1, max: 200 }
```

Видове (`tip`): `tekst`, `dalag_tekst`, `chislo`, `pari`, `data`, `imeil`, `telefon`, `eik`, `dds_nomer`, `izbor` (с `izbor: [{ v, etiket }]`), `da_ne`. `grupa`: `klient`, `obhvat`, `cena`, `srok`, `drugi`. Ключовете са малки латински букви, цифри и `_`. Името на ключ от таблицата по-горе не се сменя: по него се смятат цените.

Измислените стойности за проба са в `obrazci/primer.ts`; ново задължително поле се пълни там само.

### Списъците, които попълва търговецът

`spisaci: [{ klyuch: "obhvat", etiket: "Какво включва", min: 1, max: 30, nachalni: [{ kakvo: "…", opisanie: "…" }] }]`

`obhvat` е с „какво“ и „описание и количество“, `kriterii` (проверките при приемането) само с „какво“. `nachalni` са редовете, с които се отваря формата.

## Какво може да се пише в `{{…}}`

Всяко поле на образеца по ключа си, вече форматирано: пари „1 500,00 €“ (и `{{<ключ>_dumi}}` словом), дата „24.12.2026 г.“, избор със своя етикет, да/не като „да“ и „не“. И тези:

| Ключове | Какво дават |
|---|---|
| `nomer`, `data`, `grad`, `adres_dogovor` | „Д-2026-017“, датата на изпращане, „гр. Русе“, пълният адрес на страницата на договора (там е и функцията за отказ) |
| `nie_strana` | цялото ни описание: име, ЕИК, ДДС №, адрес, телефон, имейл, управител и „чрез …, упълномощен представител“ |
| `klient_strana` | цялото описание на клиента според вида му |
| `nie_ime`, `nie_eik`, `nie_dds`, `nie_adres`, `nie_upravitel`, `nie_telefon`, `nie_imeil`, `targovec_ime` | поотделно; `targovec_ime` само в блок с `prez_targovec` |
| `cena_neto`, `dds_suma`, `cena_kraina` (и трите с `_dumi`), `dds_procent` („20 %“, при обратно начисляване „0 %“) | еднократната цена; при Академията `cena_kraina` е с ДДС |
| `cena_mesechno`, `cena_mesechno_kraina` (и двете с `_dumi`), `cena_mesechno_dds` | сборът на избраните месечни услуги |
| `cena_poddrazhka`, `cena_poddrazhka_dumi`, `cena_poddrazhka_kraina`, `cena_vnedryavane_kraina` | само в блок с условието на услугата |
| `srok_meseci`, `minimalen_srok` | вече с думата: „2 месеца“, „1 месец“. Не добавяй „месеца“ след тях |
| `kray`, `dni_obshto` | последният ден и „120 дни“; иска `nachalo` и срок |
| `programa_ime`, `grupovi_sreshti`, `lichni_sreshti` | от каталога; срещите са само числото |
| `ostatak`, `kredit_suma` (и двете с `_dumi`) | цената без депозита; сумата с кредит (само при `nachin_plashtane = kredit`) |

Стойности по подразбиране (вече с мерната дума):

`st_dds` 20 % · `st_srok_plashtane` 5 работни дни · `st_neustoika_den` 0,1 % · `st_neustoika_max` 10 % · `st_napomnyane_spirane` 5 работни дни · `st_priemane` 7 работни дни · `st_garancia_defekti` 3 месеца · `st_predizvestie_proekt` 14 дни · `st_predizvestie_mesechni` 30 дни · `st_indeksacia_max` 10 % · `st_indeksacia_predizvestie` 30 дни · `st_iznos_danni` 30 дни · `st_tavan_mesechni` 12 месеца · `st_poveritelnost` 5 години · `st_zapisi_sreshti` 12 месеца · `st_narushenie` 48 часа · `st_otkaz` 14 дни · `st_vrashtane` 14 дни · `st_garancia_prisastvie` 80 % · `st_garancia_kontakti` 100 · `st_garancia_pokazvania` 10 · `st_garancia_iskane` 14 дни

За общите блокове: `st_nachalo` 5 работни дни · `st_sadeistvie` 5 работни дни · `st_pauza` 30 дни · `st_popravka` 10 работни дни · `st_predavane_kod` 5 работни дни · `st_srok_izpalnenie` 14 дни · `st_urezhdane` 14 дни · `st_nov_obrabotvasht` 14 дни · `st_proverka_danni` 14 дни · `st_arhivi` 90 дни

Таблиците, които се пълнят сами (`KOLONI.<ключ>` + `ot_spisak: "<ключ>"`):

| Ключ | Колони | Кога |
|---|---|---|
| `vnoski` | №, кога, без ДДС, ДДС, общо | проектите |
| `vnoski_kraina` | №, кога, сума с ДДС | потребителите; при проектите дава само общото |
| `mesechni` | №, услуга, на месец без ДДС | `mesechni` |
| `programa` | №, какво включва, обем | `akademia_fl` |
| `obhvat`, `kriterii` | от формата | където са в `spisaci` |

## Отметките преди подписа

```ts
saglasia: [
  ...SAGLASIA_OBSHTI,
  { klyuch: "zapochni_vednaga", tekst: "Искам програмата да започне преди…", zadalzhitelno: false },
]
```

Никоя не е отметната предварително. Записва се дословният текст, затова той е част от хеша. Отметките за потребителя са само в `akademia-fl.ts`. Ключ `zapochni_vednaga` не се сменя: по него системата знае кога може да отвори достъпа.

## Общите блокове: кое как се вика

Всичко е в `obrazci/obshti.ts`. Блокът се взима оттам, не се преписва: така текстът е еднакъв в петте договора. Проверяват ги трите пробни образеца в `obrazci/obshti.test.ts`, там е и пълен ред на членовете за проект и за месечни услуги. Текстът им излиза до другите за четене като `obshti-proekt.txt`, `obshti-mesechni.txt` и `obshti-potrebitel.txt`.

**Трите условия, без които не се сглобява:**

1. Бизнес образец слага `...POLETA_OBSHTI_BIZNES` и `POLE_DOP_UGOVORKI` в `poleta`.
2. Член, който „сочи към“ друг, иска и другия в образеца (колоната вдясно). Приложенията са с id `specifikacia`, `lichni_danni`, `protokol`.
3. Смени ли се текст в `obshti.ts`, се вдига `versia` на всички образци, които го ползват.

В текста: „Изпълнител“ сме ние, „Възложител“ е бизнес клиентът, „Участник“ е потребителят.

| Име | id | Какво прави | Сочи към |
|---|---|---|---|
| `SHAPKA` (списък, `...`) | – | № и дата, двете страни по вида на клиента, изявление, че не е потребител · **и за потребител** | – |
| `CHLEN_SROK_PROEKT` | `srok` | старт след плащане и достъпи, срок, удължаване | `sadeistvie` |
| `CHLEN_SROK_MESECHNI` | `srok` | начало, минимален срок, после месец за месец | – |
| `CHLEN_CENA_PROEKT` | `cena` | цена, ДДС по режима, таблица с вноските, аванс (не задатък) | `promeni`, `dostavchici`, прил. `specifikacia` |
| `CHLEN_CENA_MESECHNI` | `cena` | таблица с услугите, ДДС, внедряване по избор, плащане напред | `dostavchici`, прил. `specifikacia` |
| `CHLEN_PLASHTANE` | `plashtane` | евро, срок, без брой, фактури, трето лице, нова сметка, европроект | – |
| `CHLEN_ZABAVA` | `zabava` | неустойка с таван, разноски, спиране, изискуемост на свършеното · **никога за потребител** | – |
| `CHLEN_INDEKSACIA` | `indeksacia` | годишна промяна по ИПЦ с право на изход | – |
| `chlenSadeistvie(oshte?)` | `sadeistvie` | какво дава клиентът, лице за контакт, забава, пауза; `oshte` са точки за услугата | – |
| `CHLEN_DOSTAVCHICI` | `dostavchici` | акаунтите и таксите са на клиента, лимити и блокирания, връзки с чужди програми, пароли | – |
| `CHLEN_REZULTAT` | `rezultat` | без гаранция за търговски резултат | – |
| `CHLEN_PRIEMANE` | `priemane` | преглед, протокол, мълчаливо приемане, дребни забележки | `promeni`, прил. `specifikacia` и `protokol` |
| `CHLEN_GARANCIA_DEFEKTI` | `garancia_defekti` | кое е дефект, срок, кое не е | прил. `specifikacia` |
| `CHLEN_PROMENI` | `promeni` | нова работа само със заявка, цена и срок | прил. `specifikacia` |
| `CHLEN_PRAVA` | `prava` | трите пласта права, код, чужди компоненти, AI съдържание | – |
| `CHLEN_DANNI_KLIENT` | `danni_klient` | данните са на клиента, износ при край, спиране на достъпите | – |
| `CHLEN_POVERITELNOST` | `poveritelnost` | тайна и референции само със съгласие | – |
| `CHLEN_LICHNI_DANNI` | `lichni_danni` | роли, тестови данни, без ЕГН, записи на срещи | прил. `lichni_danni` |
| `chlenAi(roli, { obuchenie })` | `ai` | роли по `AI_ROLYA`, човешка проверка, забранени употреби, обучение | – |
| `AI_ROLYA` | – | `gotov_instrument` · `po_porachka` · `nash_produkt` · `marketing`; алинеи за `chlenAi` | – |
| `CHLEN_AI_AGENT` | `ai_agent` | казва, че е AI, съгласия за обаждания, записи, граници | – |
| `CHLEN_AI_SADARZHANIE` | `ai_sadarzhanie` | обозначаване, образ и глас на реален човек | – |
| `chlenOtgovornost("proekt" \| "mesechni")` | `otgovornost` | таван и изключенията му | – |
| `chlenPrekratyavane("proekt" \| "mesechni")` | `prekratyavane` | предизвестие и разваляне | `posledici` |
| `chlenPosledici("proekt" \| "mesechni")` | `posledici` | какво се плаща, връща и предава | `danni_klient` |
| `CHLEN_SILA` | `sila` | непреодолима сила · **и за потребител** | – |
| `CHLEN_SKLYUCHVANE` | `sklyuchvane` | подписът с код, границите на представителя, потвърждаване с първото плащане · **и за потребител** | – |
| `CHLEN_SAOBSHTENIA` | `saobshtenia` | имейлът е писмена форма · **и за потребител** | – |
| `CHLEN_DOP_UGOVORKI` | `ugovorki` | вписаното от търговеца; празно поле = няма член. Към него не се сочи · **и за потребител** | – |
| `CHLEN_ZAKLYUCHITELNI` | `zaklyuchitelni` | изменения, предимство, право и съд, език · **и за потребител** | – |
| `PODPISI` | – | мястото за подписите | – |
| `KRAI` (списък, `...`) | – | последните пет члена и подписите наведнъж. Не слагай `PODPISI` и тях втори път · **и за потребител** | – |
| `prilozhenieSpecifikacia({ kriterii, ne_vlizat, oshte })` (списък) | `specifikacia` | таблица с обхвата, проверки при приемане, какво не влиза. Иска `obhvat` (и `kriterii`) в `spisaci` | – |
| `PRILOZHENIE_LICHNI_DANNI` (списък) | `lichni_danni` | споразумението по чл. 28 с описание и доставчици | – |
| `PRILOZHENIE_PROTOKOL` (списък) | `protokol` | празен приемо-предавателен протокол | прил. `specifikacia` |
| `SAGLASIA_OBSHTI` | – | трите задължителни отметки; третата само за организация | – |
| `SAGLASIE_REFERENCIA` | – | незадължителна: име и лого сред клиентите | – |
| `POLETA_OBSHTI_BIZNES` | – | `lice_kontakt`, `ne_vklyuchva`, `danni_lica`, `danni_vidove`, `danni_dostavchici` | – |

Помощни: `sAko(блок, условие)` слага условие на готов блок, `BIZNES` и `POTREBITEL` са условия по вида на клиента, `popalnenoIliBlanka("поле")` показва незадължително поле и оставя място за него в празната бланка.

```ts
chlenAi([sAko(AI_ROLYA.nash_produkt, { pole: "usluga_agent", e: true }), sAko(AI_ROLYA.marketing, { pole: "usluga_marketing", e: true })]),
sAko(CHLEN_AI_AGENT, { pole: "usluga_agent", e: true }),
```

## Пълен пример

```ts
import { POLETA_CENA_PROEKT, POLETA_PODDRAZHKA, POLE_DOP_UGOVORKI, POLE_SROK_PROEKT, poletaKlient } from "../poleta";
import { KOLONI } from "../spisaci";
import { KLIENTI_BIZNES, type Obrazec } from "../tipove";
import { CHLEN_ZAKLYUCHITELNI, SAGLASIA_OBSHTI } from "./obshti";

export const SISTEMA: Obrazec = {
  vid: "sistema",
  versia: "2026-12-24.1",
  ime: "Договор за изработка и внедряване на система по поръчка",
  za_kogo: "фирма, ЕТ, свободна професия, НПО, фирма от ЕС",
  klienti: KLIENTI_BIZNES,
  poleta: [...poletaKlient(KLIENTI_BIZNES), ...POLETA_CENA_PROEKT, POLE_SROK_PROEKT, ...POLETA_PODDRAZHKA, POLE_DOP_UGOVORKI],
  spisaci: [
    { klyuch: "obhvat", etiket: "Какво включва", min: 1, max: 30, nachalni: [{ kakvo: "CRM система", opisanie: "Картони, задачи и напомняния, до 5 потребители" }] },
    { klyuch: "kriterii", etiket: "Проверки при приемането", min: 1, max: 30 },
  ],
  blokove: [
    { vid: "abzac", tekst: "Днес, {{data}}, в {{grad}} между:" },
    { vid: "spisak", nomeriran: true, redove: [
      { tekst: "{{nie_strana}}, наричано „Изпълнител“, и" },
      { tekst: "{{klient_strana}}, наричан по-долу „Възложител“," },
    ] },
    { vid: "abzac", tekst: "се сключи договор № {{nomer}} за следното:" },

    { vid: "chlen", id: "predmet", zaglavie: "Предмет", blokove: [
      { vid: "alineya", tekst: "Изпълнителят изработва и внедрява системата, описана в {{pril:obhvat}}, в срок до {{srok_meseci}}." },
    ] },

    { vid: "chlen", id: "cena", zaglavie: "Цена и плащане", blokove: [
      { vid: "alineya", tekst: "Цената е {{cena_neto}} ({{cena_neto_dumi}}) без ДДС." },
      { vid: "alineya", id: "dds", ako: { pole: "dds_rezhim", e: "bg" }, tekst: "ДДС {{dds_procent}} е {{dds_suma}}. Общата сума е {{cena_kraina}} ({{cena_kraina_dumi}})." },
      { vid: "alineya", id: "dds", ako: { pole: "dds_rezhim", e: "obratno" }, tekst: "ДДС се начислява от Възложителя (обратно начисляване)." },
      { vid: "alineya", ako: { pole: "dds_rezhim", e: "izvan" }, tekst: "Мястото на изпълнение е извън България и български ДДС не се начислява." },
      { vid: "alineya", tekst: "Плаща се на следните вноски, всяка в срок {{st_srok_plashtane}} от фактурата:" },
      { vid: "tablica", koloni: KOLONI.vnoski, ot_spisak: "vnoski" },
      { vid: "alineya", tekst: "При забава се прилага {{chl:zabava}}." },
    ] },

    { vid: "chlen", id: "zabava", zaglavie: "Забава", blokove: [
      { vid: "alineya", tekst: "При забава Възложителят дължи {{st_neustoika_den}} на ден, но не повече от {{st_neustoika_max}} от закъснялата сума." },
    ] },

    { vid: "chlen", id: "poddrazhka", zaglavie: "Поддръжка", ako: { pole: "poddrazhka", e: true }, blokove: [
      { vid: "alineya", tekst: "След приемането Изпълнителят поддържа системата срещу {{cena_poddrazhka}} на месец без ДДС. Поддръжката включва:", tochki: [
        { tekst: "отстраняване на грешки и обновяване;" },
        { tekst: "наблюдение на сигурността и резервни копия.", ako: { pole: "poddrazhka_kiber", e: true } },
      ] },
    ] },

    { vid: "chlen", id: "ugovorki", zaglavie: "Допълнителни уговорки", ako: { pole: "dop_ugovorki", popalneno: true }, blokove: [
      { vid: "alineya", tekst: "{{dop_ugovorki}}" },
    ] },

    CHLEN_ZAKLYUCHITELNI,
    { vid: "podpisi" },

    { vid: "prilozhenie", id: "obhvat", zaglavie: "Обхват и приемане" },
    { vid: "tablica", koloni: KOLONI.obhvat, ot_spisak: "obhvat" },
    { vid: "zaglavie", nivo: 2, tekst: "Проверки при приемането" },
    { vid: "tablica", koloni: KOLONI.kriterii, ot_spisak: "kriterii" },
  ],
  saglasia: SAGLASIA_OBSHTI,
};
```

Двете алинеи с `id: "dds"` са позволени, защото условията им никога не са верни заедно. Верни ли са и двете, сглобяването спира.
