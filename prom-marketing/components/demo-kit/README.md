# demo-kit: личните демота за лийдове

Ново демо = `danni.ts` + едно собствено „уау“ + малко CSS. Целта е до 600 собствени реда. Редът на страницата, рамката, водачът, отчетът, краят и правилата за телефона са тук.
Живият образец: `app/demo/kit/primer/` (`/demo/kit/primer`). Чети него вместо старо демо.

## 6 стъпки
Всичко е от `prom-marketing/`.
1. **Избери уау-то.** `UAU.md` (14 парчета) и таблицата в `KATALOG.md` (`head -40`). Едно, най-близкото до неговата болка.
2. **Скелет.** `node scripts/demo-kit/novo.mjs ekip <тема> <име> --vid topla --shrift lora-commissioner --obrashtenie ti` или `novo.mjs partnyor <тема> <име> --slug kamelia` (на „Вие“, само за нейния адрес). Виж последните две демота и вземи друга тема и други шрифтове.
3. **`danni.ts`.** Попълни всяко място в двойни ъглови кавички. `SABITIA` е единственият масив: всички числа се смятат от него. После `page.tsx` и `opengraph-image.tsx`.
4. **`Uau.tsx`.** Тук отива времето. Тухлите долу + парчето от `UAU.md`. Цветовете са само през променливите.
5. **Проверка.** `node scripts/demo-kit/proveri.mjs <папка>` · `proveri-demoto.sh` · при пуснат `next dev`: `node scripts/demo-kit/pregled.mjs http://localhost:<порт>/demo/… <папка за снимки>`.
6. **Преди commit:** `node scripts/demo-kit/katalog.mjs` (обновява `KATALOG.md`). Ново силно уау → ред в `UAU.md`. Демо, направено извън задачата `demo-zayavki` → и ред в `lib/demo/registar.ts` (при задачата го записва API-то).

## Страницата
```tsx
const den = useDen(SABITIA);
<DemoStranica danni={DANNI} tema="topla" akcent="#0a6b5e" den={den} kartina={<OtchetMini … />}
  ekrani={{ uau: <Uau den={den} />, spisak: <Spisak />, otchet: <OtchetChat … />, nastroiki: <Nastroiki /> }} />
```
| Проп | Какво е |
|---|---|
| `danni` | `DemoDanni` от `tipove.ts`: всички текстове. Празна секция не се рисува |
| `ekrani` | id на екран → съдържание; id-тата са от `danni.ekrani` |
| `kartina` | готовият резултат, в Началото и в Края |
| `tema`, `akcent` | палитрата и по желание свой цвят (контрастът се доизчислява) |
| `podredba` | `do` (картинката вдясно) или `pod` (огромно заглавие, широка картинка под него) |
| `den` | `useDen` на първия екран: бутонът в Началото го пуска, часовникът върви с него |
| `priPusni`, `priOtnachalo` | ако уау-то е друго; нулиране на твоето състояние |

Екран, отворен веднъж, остава монтиран и пази каквото човекът е направил. Стъпка с `cel: "id"` докарва това място пред очите и го осветява. Тежък екран: `next/dynamic`.

## Тухлите
| Компонент | Пропсове | За какво |
|---|---|---|
| `useDen(sabitia)` | → `minali, broi, chas, faza, gotovo, pusni, spri, prodalzhi, kraya, otnachalo` | един ден, до 30 s, без цикъл |
| `DenKontroli` | `den, pusni?, gotovo?` | ▶ / ⏸ / „Покажи края“ / печат |
| `Broiki` | `chisla: {n, t, sled?}[]` | 2–4 числа, които живеят с деня |
| `Telefon` + `Baloni` | `ime, pod?, chas?` · `baloni: {ot, tekst, ime?, vid?, sled?}[], pishe?, prazno?` | разговор; `sled` = отговорът идва след толкова ms |
| `Lenta` | `redove: Sabitie[], prazno, zaglavie?` | „Какво стана“, новото отгоре |
| `TablicaKarti` | `ime, koloni: {id, ime, kletka, glavna?, dyasno?}[], redove, kljuch, svetna?, prazno` | таблица, карти на телефон |
| `Nastroika` | `vid: prevklyuchvatel / izbor / pole, ime, stoinost, smeni, efekt?, opisanie?, izbori?, primer?` | сменя нещо и ефектът е до него |
| `PredadenoNaChovek` | `koi, na, zashto, kontekst` | видимото предаване |
| `HvanataGreshka` | `greshka, hvanata, otgovor, veche, priNauchi?` | не разбра → хванато → вече знае |
| `OtchetChat` | `ime, pod, pozdrav, redove: {ikona, tekst}[], gotovo?` | отчетът ред по ред |
| `OtchetMini` | `ime, chas, chisla, red?, gotovo?` | картинката на резултата |
| `Panel`, `DveKoloni`, `Buton`, `Znachka`, `Pechat`, `Broyach`, `Chasovnik` | виж `drebni.tsx` | дребните |
| `usePoyava`, `useRedPoRed`, `useVideni`, `useMalkoDvizhenie`, `useNaTelefon`, `useKit` | виж `kuki.ts`, `kontekst.tsx` | `useKit().otvori("spisak")` отваря друг екран |
| `Nachalo, Chuhme, Rama, Vodach, Nakratko, DnesS, Kalkulator, KakSeUchi, Dokazatelstva, Posle, Vaprosi, Krai, DolnaLenta` | данните си | и поотделно, вътре в `DemoStranica` или в корен със `stilTema()` |

`Znachka vid`: `simulacia`, `primerno`, `ai`, `ai-glas`, `ai-izobrazhenie`, `ai-tekst`. До всеки AI глас и образ стои неговата.

## Темите
| `tema` | Усещане | За кого |
|---|---|---|
| `topla` | хартия, керемида | строителство, храна, занаяти |
| `hladna` | лед, синьо | счетоводство, техника, офиси |
| `tamna` | нощ, кехлибар | видео, фитнес, събития |
| `zelena` | тъмна гора горе, светло долу, заоблено | земеделие, здраве, екология |
| `grafit` | асфалт, оранжево, прави ъгли | производство, транспорт, авто |
| `vino` | пудра, бордо | красота, хотели, подаръци |

Променливите: `--fon --fon2 --kart --lin --lin2 --t --t2 --t3 --ak --akT` (текст върху акцента) `--akM` (акцент като мастило) `--akS` (светъл акцент) `--ok --okS --vn --vnS --r --rm`, шрифтовете `--kit-display`, `--kit-tekst`.

Шрифтовете са по един файл на двойка, зарежда се само избраната: `rubik-onest` (табела), `sofia` (българска кирилица, тясно), `unbounded-golos` (широко, къси заглавия), `lora-commissioner` (серифно, топло), `geologica-manrope` (техническо).

## Вградено, не го проверявай наново
- Редът от §5 на `demo-za-liid`, „ти“ и „Вие“ във всички надписи, долната лента, „▶ Симулация“, „примерно“.
- 360 px без преливане, цели ≥ 44 px, лепкавите ленти горе и долу (без vh/dvh, с `safe-area`), таблиците стават карти.
- Намалено движение: всичко е готово веднага. Фокус, роли, контраст AA за всяка тема и всеки акцент (тест).
- Часът, ▶, ⏸, „Покажи края“, „Пусни отначало“ нулира всичко. Без цикъл, без звук, без хранилище в браузъра.
- `noindex` и картата за Viber (`demoMeta`, `ogKartina`).

## Остава твое
- Истината: само казаното от него, без цена и срокове, числата от един масив, агентът казва, че е AI.
- Подсказка до 18 думи, увод до 30, име на стъпка до 18 знака (по-дългото се реже в бутона на телефона).
- Да пипнеш всяка настройка и да видиш, че сменя и отчета.
- Viber на истински iPhone и Android.

## Капани
- Търговецът: екипно демо внася `TEODOR` (или `IVAYLO`) от `@/components/demo-kit/targovci`; за друг търговец подай свой обект `Targovec`. Партньорско демо никога не внася `targovci.ts`: контактът е `otKontakt(kontakt)`.
- Подаваш ли `vodach.kompyutar`, първата му стъпка е със същото `id` като първата на `telefon` (иначе отметките на телефона се разминават).
- Име на фирма в реплика: шаблонен низ с обратни апострофи или маркер `{firma}`, никога `${…}` в двойни кавички (`proveri.mjs` го хваща).
