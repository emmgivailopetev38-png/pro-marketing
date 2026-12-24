# Графиките на /admin: кратък наръчник

Комплектът рисува всички графики в `/admin`: SVG и HTML, без външна библиотека. Видът идва от токени под клас `.adm3` (новата обвивка на собственика), затова извън нея графиките остават без цветовете на режима.

| къде | какво |
|---|---|
| `components/admin/viz/*.tsx` | компонентите; всеки сам си внася `viz.css` или `reka.css` |
| `lib/viz/format.ts` | евро, проценти, бройки, дати в София |
| `lib/viz/skala.ts`, `pat.ts`, `reka.ts` | мащаби, пътища, сметката на реката |
| `app/admin/(protected)/admin-vizia.css` | токените за цвят, тъмно и светло |
| `components/admin/predpazitel/Pazi.tsx` | предпазителят около всяка част |

## Правилата

1. **Заглавието е извод с число**: „Останаха 44 700 € през 2026“, а не „Приходи по месеци“.
2. **Златото е само за пари**, които идват или остават. **Коралът е само за проблем.** Разходът е пясъчен, хората и етапите са тюркоаз, всичко друго е сиво-синьо.
3. **Цветът никога не е сам**: до него има дума, число или форма. Подава се като токен (`"var(--viz-zlato)"`), никога като hex.
4. **Бутон „Числата“**: подай `tablica` на рамката. На телефон няма посочване с мишка и част от надписите се крият, затова таблицата е единственият път до всяко число.
5. **Празното има изречение**, което казва какво да се направи: `prazno` на `VizRamka` или на самата графика, едно от двете.
6. **`izvod` е задължителен**: изречението, което чува човек с екранен четец.
7. **Дните и часовете са по София**: `denSofia()` и `chasSofia()`, никога `getHours()` или `toISOString().slice(0, 10)`.
8. **Най-дребният текст е 13 px.** Родител в grid или flex има `min-w-0`.
9. **Всяка нова част стои в `Pazi`** (виж по-долу).

## Нова част на страница

Редът е винаги `Pazi` → `cc-panel` → `VizRamka` → графика. Отстоянието (`p-5`) се слага на панела.

```tsx
<Pazi chast="Парите по месеци">
  {() => (
    <section className="cc-panel min-w-0 p-5">
      <VizRamka
        zaglavie={`Получени ${evro(sbor(meseci))} през 2026`}
        pod="Платените фактури по месец на плащане"
        tablica={{ kolony: ["Месец", "Получени"], redove: meseci.map((m) => [m.ime, evro(m.suma)]) }}
        prazno={meseci.length ? null : "Още няма платени фактури. Щом отбележиш първата, ще излезе тук."}
      >
        <Stalbove
          izvod={`Получени ${evro(sbor(meseci))} през 2026`}
          serii={[{ ime: "Получени", cvyat: "var(--viz-zlato)" }]}
          stalbove={meseci.map((m) => ({ ime: m.ime, stoinosti: [m.suma] }))}
          format="evro"
          nezavarshen
        />
      </VizRamka>
    </section>
  )}
</Pazi>
```

**`Pazi`** (`chast: string`, `children`): ако частта се счупи, на нейно място излиза „Частта … не се зареди“ с бутон „Опитай пак“, а останалото на страницата работи.

- Децата се подават **като функция** и всичко, което се смята само за частта, е вътре в нея. Сметка над `return` остава извън предпазителя.
- Във функцията не се викат hooks. `chast` е името, което човек вижда на екрана.
- Старото съдържание не се опакова, част в част също.
- `Pazi` няма собствен `Suspense`, за да излиза страницата наведнъж и да не подскача. Част, която чака свои данни, си носи свой `Suspense` вътре в `Pazi` (така са партньорите и афилиейтите в таблото).

## Кой компонент кога

| искам да покажа | компонент | вместо него |
|---|---|---|
| стойности по месеци, седмици, дни | `Stalbove` | цена или процент: `Liniya` |
| ход на цена, процент, темп | `Liniya` | под 3 точки: `Stalbove` или число |
| посока до голямо число | `Iskra` | ако се сравняват височини: `Stalbove` |
| класация, източници, дял от цел | `Lenti` | времеви ред: `Stalbove` |
| ден × час, категория × месец | `Toplinna` | един ред: `Stalbove` |
| давност в 3 до 5 части с ред | `Kofi` | категории без ред: `Lenti` |
| падежи, срокове на проекти | `VremeLiniya` | часове в деня: `DenOs` |
| срещите и обажданията днес | `DenOs` | седмица: `Toplinna` |
| преди колко дни е всяко нещо | `TochkiPoDni` | важни са имената: списък |
| етап или процент в ред и чип | `Prasten` | |
| цел с малък брой (до 30) | `Gnezda` | повече: `Lenti` с `tsel` |
| пътят от лийд до клиент | `Reka` | |
| етапите в един ред | `RekaLenta` | |
| месечна цел | `Zatamnenie` | |
| хората зад едно число | `Chekmedzhe` + `SpisakHora` | |

## Точните свойства

`?` значи незадължително, след `=` е стойността по подразбиране.
`VizFormat = "broi" | "evro" | "evro2" | "procent" | "dni" | ((n: number) => string)`

```ts
VizRamka({ zaglavie, pod?, legenda?, tablica?, prazno?, deistvie?, className?, children })
  // legenda: { ime, cvyat, forma?: "liniya" | "kvadrat" | "tochka" }[]   при две и повече серии
  // tablica: { kolony: string[]; redove: (string | number)[][] }         вече форматирани клетки
  // deistvie: линк или бутон вдясно от заглавието

Stalbove({ izvod, serii, stalbove, vid? = "obiknoveni", liniya?, nezavarshen?, nezavarshenNadpis? = "дотук",
           chisla?, sredno?, format?, visochina? = 220, prazno? })
  // vid: "obiknoveni" | "natrupani" | "ogledalni"
  // serii: { ime, cvyat, posoka?: "gore" | "dolu" }[]     при ogledalni разходът се подава с плюс и "dolu"
  // stalbove: { ime, kratko?, stoinosti: number[], href? }[]     stoinosti е в реда на serii
  // liniya: { ime, stoinosti: (number | null)[], cvyat? }     sredno: { stoinost, nadpis }

Liniya({ izvod, etiketi, serii, plosht?, prag?, nezavarshen?, nezavarshenNadpis?, format?, visochina? = 200, prazno? })
  // serii: { ime, cvyat, stoinosti: (number | null)[] }[]     1 до 3, в една мярка; null къса линията
  // prag: { stoinost, nadpis, losho? }     plosht само при една серия

Iskra({ izvod, stoinosti, cvyat?, plosht? = true, shirina? = "100%", visochina? = 36, otNula? })

Lenti({ izvod, lenti, cvyat?, format?, maks?, pokazhi?, prazno? })
  // lenti: { ime, pod?, stoinost, vtora?, href?, cvyat?, tsel? }[]     не подрежда сам
  // pokazhi: останалите редове са зад „Още N“

Toplinna({ izvod, redove, kolony, redovePalni?, kolonyPalni?, stoinosti, format?, sega?, chisla?, red? = 32, legenda?, prazno? })
  // stoinosti[ред][колона]     sega: { red, kolona } от 0     legenda: { malko, mnogo }

Kofi({ izvod, kofi, losho? = true, cvyat?, format? = "evro", prazno? })
  // kofi: { ime, stoinost, pod?, href? }[] от прясно към старо     losho: последната е в корал, ако има нещо в нея

VremeLiniya({ vid: "tochki", izvod, dnes, tochki, ot?, do?, format? = "evro", cvyat?, prazno? })
  // tochki: { data, ime, suma, href?, cvyat?, losho? }[]
VremeLiniya({ vid: "lenti", izvod, dnes, lenti, ot?, do?, prazno? })
  // lenti: { ime, pod?, nachalo?, srok?, href?, gotovo? }[]     подрежда сам по срок
izvodSrokove(lenti, dnes, edno?, mnogo?)     // „7 проекта, 2 закъсняват“

DenOs({ izvod, sreshti, sega?, propusnati?, ot? = 9, do? = 20, bezSreshti? })
  // sreshti: { chas: "14:00", ime, firma?, minuti? = 60, href? }[]     sega: "13:20", null = друг ден
  // propusnati: { broi, nadpis?, chasove?, href? }

TochkiPoDni({ izvod, dni, cvyat?, platniOt?, maksRedove? = 4, levo?, dyasno?, prazno? })     // dni: [9, 7, 5, 1]
Prasten({ izvod?, stapka?, ot?, procent?, razmer? = 16, cvyat?, sastoyanie?: "vhod" | "gotovo" | "otkaz", tekst? })
Gnezda({ izvod, palni, ot, cvyat?, visochina? = 22 })

Reka({ danni: RekaVhod, zaglavie, pod?, prazno?, deistvie?, className? })     // сама си носи VizRamka
RekaLenta({ etapi, etiket, aktiven?, naIzbor?, prazno?, className? })
  // etapi: { kluch, ime, broi, suma?, pod?, cvyat?, href? }[]     href прави линкове, naIzbor бутони
Zatamnenie({ stoinost, cel, period?, mesta? = 10, zaeti?, mestaIme?, razmer? = 320, format?, className? })
Chekmedzhe({ otvoreno, naZatvori, zaglavie, chislo?, trevoga?, opisanie?, dolu?, children? })
SpisakHora({ hora, obshto? })     // hora: { id, ime, pod?, href? }[]
```

`RekaVhod` (`iztochnici`, `stapki`, `rakavi`, `tesnina`, `pari`) е описан поле по поле в `lib/viz/reka.ts`. За съвсем нова графика има `VizPole` (поле с оси, във `VizRamka.tsx`) и `Podskazka({ zaglavie, redove?, x })`, която стои в елемент с клас `viz-zona`.

## Цветове и класове

| токен | за какво |
|---|---|
| `--viz-zlato`, за тънка линия `--viz-zlato-linia` | пари, които идват или остават |
| `--viz-razhod`, за тънка линия `--viz-razhod-linia` | разход и цена (€ на лийд) |
| `--viz-voda` | хора, етапи, поток |
| `--viz-trevoga` | проблем |
| `--viz-ok` | добре |
| `--viz-neutral`, `--viz-ink` | всичко друго; линия върху колони |
| `--iz-meta`, `--iz-sait`, `--iz-akademia`, `--iz-cal`, `--iz-rachno`, `--iz-afiliat`, `--iz-drugo` | източниците |
| `--adm-tekst`, `--adm-tekst-2`, `--adm-tekst-3` | текст: главен, вторичен, третичен |
| `--adm-panel`, `--adm-povdignato`, `--adm-vdlab`, `--adm-linia` | повърхности и линии |
| `--adm-zlato-tekst`, `--adm-trevoga-tekst`, `--adm-vnimanie-tekst`, `--adm-ok` | цветен текст |

`--adm-zlato` не е за текст: в светлото е твърде блед, за това е `--adm-zlato-tekst`.

| клас | какво дава |
|---|---|
| `cc-panel p-5` | панел |
| `cc-title` | заглавие на страница (`h1`) |
| `cc-btn`, `cc-btn cc-btn-primary` | бутон; главният е един на секция |
| `cc-chip` | чип |
| `viz-cifra` | едро число с тесния шрифт; размерът се слага отвън |

Нов CSS се пише само с токени и всяко правило започва с `.adm3`, за да не пипа другите обвивки. Префиксите `viz-`, `reka-`, `lenta-`, `zatam-` и `chekm-` са заети от комплекта.

## Помощниците в `lib/viz/format.ts`

`evro(44700)` „44 700 €“ · `evro(4.34)` „4,34 €“ · `chislo(2450)` „2 450“ · `kratko(8700)` „8,7 хил.“ · `procent(64)` „64 %“ · `dyal(141, 220)` 64,09 като число · `broi(12, "лийд", "лийда")` „12 лийда“ · `preDni(9)` „преди 9 дни“ · `denSofia(d)` „2026-12-24“ · `chasSofia(d)` „14:05“ · `dataKratka(d)` „24 дек“ · `mesec("2026-12", true)` „декември“.
Липсваща стойност дава „няма“. Интервалите в числата са неразделящи (`NBSP`), което важи и при сравнение в тест.

## Какво да знаеш предварително

- Мястото решава ширината на **графиката**, не на екрана: тясно под 440 px, средно до 719, широко от 720. На тясно се показват само надписите, за които има място.
- `Reka` и `Chekmedzhe` са клиентски, останалите работят и на сървъра. Функция в `format` не минава от сървърен към клиентски компонент.
- NaN и безкрайност се рисуват като 0. `null` в линия значи „няма измерване“.
- `VremeLiniya` оставя близките кръгове без надпис, а на `Toplinna` числата на тясно са само в подсказка: подай `tablica`.
- В `Toplinna` на тясно колоната с имената е поне колкото най-дългата дума, останалото минава на втори ред. Дръж имената до две-три думи.
- Етапът `Prasten` върви с дума до него; без дума подай `izvod`.

Проверка след промяна: `npx tsc --noEmit`, `npx vitest run lib/viz components/admin`, после страницата на 1440 и 390 px в двата режима.
