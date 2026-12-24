import { describe, expect, it } from "vitest";
import { ABOUT, COMPARE_ROWS, MODULES, MODULE_BY_KEY, DEFAULT_TEMPLATES } from "./katalog";
import { buildSchema, describeIssues } from "./schema";
import { CLIENT_CASES, SHOW_CLIENT_NAMES } from "@/lib/site/clients";
import {
  buildAlternatives,
  buildItems,
  altPasvaNaDds,
  defaultVatMode,
  eliPlyusUsluga,
  greshkiPriSlivane,
  mergeItems,
  paziStaroto,
  paziVnoskite,
  rezhimNaOfertata,
  samoNeutralniRedove,
  setupKratko,
  cleanSections,
  compareNote,
  compareTable,
  compareTitle,
  fill,
  fmtEur,
  greeting,
  isToken,
  latin,
  offerNumber,
  offerTitle,
  pdfFilename,
  summaryLines,
  totals,
  validUntilIso,
} from "./smetki";
import { newToken } from "./token";
import { tbiMonthly, tbiSchemeFor } from "@/lib/tbi";

describe("каталогът", () => {
  it("има стълбата с цените от 06.11.2026", () => {
    expect(MODULE_BY_KEY["nivo-1"].price).toBe(3900);
    expect(MODULE_BY_KEY["nivo-2"].price).toBe(6900);
    expect(MODULE_BY_KEY["nivo-3"].price).toBe(9900);
    expect(MODULE_BY_KEY["nivo-0"].price).toBe(2500);
    expect(MODULE_BY_KEY["komanden"].price).toBe(7900);
    expect(MODULE_BY_KEY["eli"]).toMatchObject({ price: 300, unit: "/мес", setup_price: 2500 });
    expect(MODULE_BY_KEY["nivo-2"].installments?.map((i) => i.monthly)).toEqual([1211, 632, 344]);
  });
  it("маркетингът има цена от 24.12.2026: 2 500 € инсталация и 1 800 € на месец", () => {
    expect(MODULE_BY_KEY["marketing"]).toMatchObject({ price: 1800, unit: "/мес", setup_price: 2500, setup_label: "инсталация" });
    expect(MODULE_BY_KEY["marketing"].needs_price).toBeFalsy();
    const { items, errors } = buildItems([{ key: "marketing" }]);
    expect(errors).toEqual([]);
    expect(totals(items, 0, "excl")).toMatchObject({ one_time: 2500, monthly: 1800 });
    // Услуга за фирма: шаблонът е без ДДС, както цените при търговците. Обученията остават с ДДС.
    const poKey = (key: string) => DEFAULT_TEMPLATES.find((t) => t.key === key);
    expect(poKey("marketing")?.vat_mode).toBe("excl");
    expect(poKey("samoobuchenie")?.vat_mode).toBe("incl");
    expect(poKey("programa-1")?.vat_mode).toBe("incl");
  });
  it("без шаблон: оферта само с услуги за фирма е без ДДС, всичко друго е с ДДС", () => {
    expect(defaultVatMode([{ key: "marketing" }])).toBe("excl");
    expect(defaultVatMode([{ key: "sait" }, { key: "avtomatizacia" }, { key: "custom" }])).toBe("excl");
    expect(defaultVatMode([{ key: "nivo-0" }])).toBe("incl");
    expect(defaultVatMode([{ key: "programa-1" }, { key: "sait" }])).toBe("incl");
    expect(defaultVatMode([{ key: "eli" }])).toBe("incl");
    expect(defaultVatMode([])).toBe("incl");
    // Ели не решава режима: до услуга за фирма офертата остава без ДДС, до обучение е с ДДС
    expect(defaultVatMode([{ key: "marketing" }, { key: "eli" }])).toBe("excl");
    expect(defaultVatMode([{ key: "nivo-2" }, { key: "eli" }])).toBe("incl");
    expect(defaultVatMode([{ key: "marketing" }, { key: "petevai" }])).toBe("incl");
  });
  it("ДДС режимът: решава режимът, в който е казана цената на всеки ред", () => {
    const r = (key: string, price: number | null = MODULE_BY_KEY[key]?.price ?? null) => ({ key, price });
    const rez = rezhimNaOfertata;
    const SH_MARKETING = { vat_mode: "excl" as const, items: [r("marketing")] };
    const SH_PARI = { vat_mode: "incl" as const, items: [r("nivo-1")] };
    // казан изрично: печели, а редът с цена в другия режим се показва като предупреждение
    expect(rez({ explicit: "none", items: [r("marketing")] })).toEqual({ vat_mode: "none", konflikt: [] });
    expect(rez({ explicit: "incl", template: SH_MARKETING, items: [r("marketing")] })).toEqual({ vat_mode: "incl", konflikt: ["marketing"] });
    // нова оферта по шаблон: режимът на шаблона
    expect(rez({ template: SH_MARKETING, items: [r("marketing")] })).toEqual({ vat_mode: "excl", konflikt: [] });
    expect(rez({ template: SH_PARI, items: [r("nivo-1")] })).toEqual({ vat_mode: "incl", konflikt: [] });
    expect(rez({ template: { vat_mode: "incl", items: [r("eli")] }, items: [r("eli")] }).vat_mode).toBe("incl");
    expect(rez({ template: { vat_mode: "incl", items: [r("nivo-2"), r("eli")] }, items: [r("eli"), r("nivo-2")] }).vat_mode).toBe("incl");
    // шаблон, който Ивайло нарочно е направил с друг режим, се уважава за своите редове (и с пипната цена)
    expect(rez({ template: { vat_mode: "incl", items: [r("custom", 3000)] }, items: [r("custom", 3000)] }).vat_mode).toBe("incl");
    expect(rez({ template: { vat_mode: "incl", items: [r("custom", 3000)] }, items: [r("custom", 3300)] }).vat_mode).toBe("incl");
    // старият шаблон „marketing“ в базата (без цена, „с ДДС“): цената идва от каталога и е без ДДС
    expect(rez({ template: { vat_mode: "incl", items: [r("marketing", null)] }, items: [r("marketing")] })).toEqual({ vat_mode: "excl", konflikt: [] });
    // без шаблон: по цените от каталога
    expect(rez({ items: [r("marketing")] }).vat_mode).toBe("excl");
    expect(rez({ items: [r("marketing"), r("eli")] })).toEqual({ vat_mode: "excl", konflikt: [] });
    expect(rez({ items: [r("nivo-0")] }).vat_mode).toBe("incl");
    expect(rez({ items: [r("eli")] }).vat_mode).toBe("incl");
    expect(rez({ items: [r("custom", 3000), r("sait", 2500)] }).vat_mode).toBe("excl");
    expect(rez({ items: [] }).vat_mode).toBe("incl");
    // услуга за фирма и обучение с каталожни цени в една оферта → конфликт (сървърът отказва, формата предупреждава)
    expect(rez({ items: [r("nivo-1"), r("marketing")] })).toEqual({ vat_mode: "incl", konflikt: ["marketing"] });
    expect(rez({ template: SH_MARKETING, items: [r("marketing"), r("nivo-1")] })).toEqual({ vat_mode: "excl", konflikt: ["nivo-1"] });
    expect(rez({ template: SH_PARI, items: [r("nivo-1"), r("marketing")] })).toEqual({ vat_mode: "incl", konflikt: ["marketing"] });
    // ред с цена, казана за тази оферта, не е конфликт
    expect(rez({ items: [r("nivo-1"), r("sait", 3000)] })).toEqual({ vat_mode: "incl", konflikt: [] });
    expect(rez({ items: [r("nivo-1"), r("marketing", 2000)] })).toEqual({ vat_mode: "incl", konflikt: [] });
    // обучение или пакет с ДОГОВОРЕНА цена до маркетинг по каталог: офертата е с ДДС и маркетингът се отказва (не 3 500 → 4 200)
    expect(rez({ items: [r("nivo-1", 3500), r("marketing")] })).toEqual({ vat_mode: "incl", konflikt: ["marketing"] });
    expect(rez({ items: [r("komanden", 7000), r("marketing")] })).toEqual({ vat_mode: "incl", konflikt: ["marketing"] });
    expect(rez({ template: SH_PARI, items: [r("nivo-1", 3500), r("marketing")] })).toEqual({ vat_mode: "incl", konflikt: ["marketing"] });
    // обучение с договорена цена в оферта „без ДДС“ също е конфликт: цената му е крайна
    expect(rez({ template: SH_MARKETING, items: [r("marketing"), r("nivo-1", 3500)] })).toEqual({ vat_mode: "excl", konflikt: ["nivo-1"] });
    expect(rez({ explicit: "excl", items: [r("nivo-1", 3500)] })).toEqual({ vat_mode: "excl", konflikt: ["nivo-1"] });
    // шаблон, направен нарочно „без ДДС“ с обучение в него, не се отказва за своите редове
    expect(rez({ template: { vat_mode: "excl", items: [r("nivo-1"), r("marketing")] }, items: [r("nivo-1"), r("marketing")] })).toEqual({ vat_mode: "excl", konflikt: [] });
    // договорена цена, но инсталацията е от каталога (2 500 € без ДДС) → пак конфликт в оферта „с ДДС“
    const mk2000 = { key: "marketing", price: 2000, setup_price: MODULE_BY_KEY["marketing"].setup_price };
    expect(rez({ items: [r("nivo-1"), mk2000] })).toEqual({ vat_mode: "incl", konflikt: ["marketing"] });
    expect(rez({ items: [r("nivo-1"), { ...mk2000, setup_price: 3000 }] })).toEqual({ vat_mode: "incl", konflikt: [] });
    expect(rez({ items: [r("nivo-1"), { ...mk2000, setup_price: 0 }] })).toEqual({ vat_mode: "incl", konflikt: [] });
    // сама, с договорена цена и каталожна инсталация: услуга за фирма, без ДДС (и при стария шаблон в базата)
    expect(rez({ items: [mk2000] })).toEqual({ vat_mode: "excl", konflikt: [] });
    expect(rez({ template: { vat_mode: "incl", items: [{ key: "marketing", price: null, setup_price: null }] }, items: [mk2000] })).toEqual({ vat_mode: "excl", konflikt: [] });
    // Ели от шаблон не решава режима: до маркетинг офертата е без ДДС и нищо не се отказва
    const eli = { key: "eli", price: MODULE_BY_KEY["eli"].price, setup_price: MODULE_BY_KEY["eli"].setup_price };
    const mkKat = { key: "marketing", price: MODULE_BY_KEY["marketing"].price, setup_price: MODULE_BY_KEY["marketing"].setup_price };
    expect(rez({ template: { vat_mode: "incl", items: [eli] }, items: [eli, mkKat] })).toEqual({ vat_mode: "excl", konflikt: [] });
    expect(rez({ template: { vat_mode: "incl", items: [eli] }, items: [eli] })).toEqual({ vat_mode: "incl", konflikt: [] });
    expect(rez({ template: { vat_mode: "incl", items: [r("nivo-2"), eli] }, items: [r("nivo-2", 6000), eli] })).toEqual({ vat_mode: "incl", konflikt: [] });
    // сумите: „Пари с AI“ остава 3 900 € крайна цена, маркетингът е 2 500 и 1 800 без ДДС
    const pari = buildItems([{ key: "nivo-1" }]).items;
    expect(totals(pari, 0, rez({ template: SH_MARKETING, items: pari }).vat_mode)).toMatchObject({ one_time: 3900, gross: 3900 });
    const mk = buildItems([{ key: "marketing" }]).items;
    expect(totals(mk, 0, rez({ existing: SH_PARI, items: mk }).vat_mode)).toMatchObject({ one_time: 2500, monthly: 1800, net: 24100, gross: 28920 });
  });
  it("ДДС режимът: старата оферта пази своя, докато в нея стои неин ред", () => {
    const r = (key: string, price: number | null = MODULE_BY_KEY[key]?.price ?? null) => ({ key, price });
    const rez = rezhimNaOfertata;
    const SH_MARKETING = { vat_mode: "excl" as const, items: [r("marketing")] };
    const N46 = { vat_mode: "incl" as const, items: [r("marketing", 500)] }; // от шаблон „marketing“, преди 24.12
    const N47 = { vat_mode: "excl" as const, items: [r("marketing", 690)] };
    const CUSTOM = { vat_mode: "incl" as const, items: [r("custom", 3000)] };
    // само нов текст или нова цена за нея (формата праща същия шаблон при всяка промяна) → режимът остава
    expect(rez({ existing: N46, template: SH_MARKETING, items: [r("marketing", 500)] })).toEqual({ vat_mode: "incl", konflikt: [] });
    expect(rez({ existing: N46, template: SH_MARKETING, items: [r("marketing", 700)] })).toEqual({ vat_mode: "incl", konflikt: [] });
    expect(rez({ existing: N47, items: [r("marketing", 690), r("sait", 3000)] }).vat_mode).toBe("excl");
    expect(rez({ existing: CUSTOM, items: [r("custom", 3000), r("sait", 2500)] }).vat_mode).toBe("incl");
    expect(rez({ existing: CUSTOM, items: [r("custom", 4000)] }).vat_mode).toBe("incl");
    expect(rez({ existing: { vat_mode: "excl", items: [r("eli")] }, template: { vat_mode: "incl", items: [r("eli")] }, items: [r("eli")] }).vat_mode).toBe("excl");
    // режим, избран на ръка, остава и при следваща промяна от продавач
    expect(rez({ existing: { vat_mode: "none", items: [r("nivo-1")] }, template: { vat_mode: "incl", items: [r("nivo-1")] }, items: [r("nivo-1")] }).vat_mode).toBe("none");
    expect(rez({ existing: { vat_mode: "incl", items: [r("marketing")] }, template: SH_MARKETING, items: [r("marketing")] }).vat_mode).toBe("incl");
    // същият шаблон е избран пак, за да дойдат новите му цени → режимът на шаблона (не 2 083 € без ДДС)
    expect(rez({ existing: N46, template: SH_MARKETING, items: [r("marketing")] })).toEqual({ vat_mode: "excl", konflikt: [] });
    // новата каталожна цена, казана без шаблон → режимът на модула
    expect(rez({ existing: N46, items: [r("marketing")] }).vat_mode).toBe("excl");
    // офертата се прави наново по друг шаблон: старият режим не участва
    expect(rez({ existing: CUSTOM, template: SH_MARKETING, items: [r("marketing")] }).vat_mode).toBe("excl");
    expect(rez({ existing: CUSTOM, template: SH_MARKETING, items: [r("marketing"), r("eli")] }).vat_mode).toBe("excl");
    expect(rez({ existing: CUSTOM, template: SH_MARKETING, items: [r("marketing"), r("sait", 3000)] }).vat_mode).toBe("excl");
    expect(rez({ existing: { vat_mode: "none", items: [r("custom", 900)] }, template: SH_MARKETING, items: [r("marketing")] }).vat_mode).toBe("excl");
    expect(rez({ existing: N47, template: { vat_mode: "incl", items: [r("nivo-1")] }, items: [r("nivo-1")] }).vat_mode).toBe("incl");
    expect(rez({ existing: { vat_mode: "incl", items: [r("nivo-1")] }, items: [r("marketing")] }).vat_mode).toBe("excl");
    expect(rez({ existing: N47, items: [r("nivo-1")] }).vat_mode).toBe("incl");
    // друг шаблон, но редът е старият със старата си цена (№ 44: 1 000 € „с ДДС“) → не поскъпва с 20 %
    expect(rez({ existing: { vat_mode: "incl", items: [r("marketing", 1000)] }, template: SH_MARKETING, items: [r("marketing", 1000)] }).vat_mode).toBe("incl");
    // нов ред с каталожна цена в другия режим до стар ред → конфликт
    expect(rez({ existing: { vat_mode: "incl", items: [r("nivo-1")] }, items: [r("nivo-1"), r("marketing")] })).toEqual({ vat_mode: "incl", konflikt: ["marketing"] });
    expect(rez({ existing: { vat_mode: "incl", items: [r("nivo-1", 3500)] }, items: [r("nivo-1", 3500), r("marketing")] })).toEqual({ vat_mode: "incl", konflikt: ["marketing"] });
    expect(rez({ existing: N47, items: [r("marketing", 690), r("nivo-1")] })).toEqual({ vat_mode: "excl", konflikt: ["nivo-1"] });
    expect(rez({ existing: { vat_mode: "incl", items: [r("eli")] }, items: [r("eli"), r("marketing")] })).toEqual({ vat_mode: "incl", konflikt: ["marketing"] });
    expect(rez({ existing: CUSTOM, items: [r("custom", 3200), r("marketing")] })).toEqual({ vat_mode: "incl", konflikt: ["marketing"] });
    // нов маркетинг с договорена цена, но каталожна инсталация, до стар ред „с ДДС“ → конфликт
    expect(rez({ existing: { vat_mode: "incl", items: [r("nivo-1")] }, items: [r("nivo-1"), { key: "marketing", price: 1500, setup_price: 2500 }] })).toEqual({ vat_mode: "incl", konflikt: ["marketing"] });
    // ново обучение с договорена цена до стар ред „без ДДС“ → конфликт
    expect(rez({ existing: N47, items: [r("marketing", 690), r("nivo-1", 3500)] })).toEqual({ vat_mode: "excl", konflikt: ["nivo-1"] });
    // старо обучение в стара оферта „без ДДС“ (режим, избран от Ивайло) не е конфликт
    expect(rez({ existing: { vat_mode: "excl", items: [r("nivo-1", 3500)] }, items: [r("nivo-1", 3500)] })).toEqual({ vat_mode: "excl", konflikt: [] });
    // с цена, казана за тази оферта, новият ред влиза
    expect(rez({ existing: { vat_mode: "incl", items: [r("nivo-1")] }, items: [r("nivo-1"), r("marketing", 2000)] })).toEqual({ vat_mode: "incl", konflikt: [] });
    // оферта „без ред за ДДС“ приема всичко
    expect(rez({ existing: { vat_mode: "none", items: [r("nivo-1")] }, items: [r("nivo-1"), r("marketing")] })).toEqual({ vat_mode: "none", konflikt: [] });
    // шаблон (запис на шаблона): старият пази режима си, новият върви по редовете
    expect(rez({ existing: { vat_mode: "incl", items: [r("marketing", null)] }, items: [r("marketing", null)] }).vat_mode).toBe("incl");
    expect(rez({ items: [r("sait", null)] }).vat_mode).toBe("excl");
  });
  it("за сравнение влиза само модул с цена в режима на офертата", () => {
    expect(altPasvaNaDds("marketing", "incl")).toBe(false); // 2 500 + 1 800 под „всички цени са с ДДС“ е под минимума
    expect(altPasvaNaDds("marketing", "excl")).toBe(true);
    expect(altPasvaNaDds("nivo-1", "excl")).toBe(false); // 3 900 под „цените са без ДДС“ е 4 680
    expect(altPasvaNaDds("nivo-1", "incl")).toBe(true);
    expect(altPasvaNaDds("nivo-0", "incl")).toBe(true);
    expect(altPasvaNaDds("eli", "incl")).toBe(true);
    expect(altPasvaNaDds("eli", "excl")).toBe(true);
    expect(altPasvaNaDds("marketing", "none")).toBe(true);
    expect(altPasvaNaDds("nivo-1", "none")).toBe(true);
    // режим, избран нарочно за редовете на офертата: модул от същия вид като тях минава
    expect(altPasvaNaDds("nivo-2", "excl", [{ key: "nivo-1" }])).toBe(true);
    expect(altPasvaNaDds("marketing", "incl", [{ key: "custom" }, { key: "eli" }])).toBe(true);
    expect(altPasvaNaDds("nivo-1", "excl", [{ key: "marketing" }])).toBe(false);
    expect(altPasvaNaDds("marketing", "incl", [{ key: "custom" }, { key: "nivo-1" }])).toBe(false);
  });
  it("стара оферта пази цената и инсталацията си: неказаното не идва от каталога", () => {
    // маркетинг от преди 24.12 без инсталация: каталогът вече има 2 500 €, старата оферта не ги получава
    const stari = [{ key: "marketing", price: 690, unit: "/мес" as const, setup_price: null }];
    const bezKazano = paziStaroto(stari, [{ key: "marketing", price: 690 }]);
    expect(bezKazano).toEqual([{ key: "marketing", price: 690, unit: "/мес", setup_price: 0 }]);
    expect(totals(buildItems(bezKazano).items, 0, "excl")).toMatchObject({ one_time: 0, monthly: 690 });
    // без пазенето същият вход взима инсталацията от каталога (нова оферта)
    expect(totals(buildItems([{ key: "marketing", price: 690 }]).items, 0, "excl")).toMatchObject({ one_time: 2500, monthly: 690 });
    // само нов текст, без цена: старата цена остава, не идват 1 800 € от каталога
    const samoTekst = paziStaroto(stari, [{ key: "marketing", title: "Маркетинг за Kosara" }]);
    expect(totals(buildItems(samoTekst).items, 0, "excl")).toMatchObject({ one_time: 0, monthly: 690 });
    // № 46: 500 € на месец и 1 000 € инсталация остават и при промяна по същия шаблон
    const n46 = paziStaroto([{ key: "marketing", price: 500, unit: "/мес" as const, setup_price: 1000, setup_label: "стартиране" }], [{ key: "marketing", price: 700 }]);
    expect(n46[0]).toMatchObject({ price: 700, setup_price: 1000, setup_label: "стартиране" });
    // Ниво 0 от преди (2 000 €) не поскъпва на 2 500 €
    expect(paziStaroto([{ key: "nivo-0", price: 2000, unit: "еднократно" as const }], [{ key: "nivo-0" }])[0].price).toBe(2000);
    // казана изрично → важи казаното
    expect(paziStaroto(stari, [{ key: "marketing", setup_price: 2500 }])[0].setup_price).toBe(2500);
    expect(paziStaroto(stari, [{ key: "marketing", price: 1800 }])[0].price).toBe(1800);
    // старата инсталация се пази (Ели 500 € от преди)
    expect(paziStaroto([{ key: "eli", price: 300, unit: "/мес" as const, setup_price: 500 }], [{ key: "eli" }])[0]).toMatchObject({ price: 300, setup_price: 500 });
    // нов ред върви по каталога
    expect(paziStaroto(stari, [{ key: "eli" }])[0].setup_price).toBeUndefined();
    // два свободни реда се хващат по заглавие, не по ред: „Поддръжка“ не взима цената на „Сайт“
    const dvaStari = [
      { key: "custom", title: "Сайт", price: 3000, unit: "еднократно" as const },
      { key: "custom", title: "Поддръжка", price: 200, unit: "/мес" as const },
    ];
    expect(paziStaroto(dvaStari, [{ key: "custom", title: "Поддръжка" }])[0]).toMatchObject({ price: 200, unit: "/мес", setup_price: 0 });
    const obratno = paziStaroto(dvaStari, [{ key: "custom", title: "поддръжка " }, { key: "custom", title: "Сайт" }]);
    expect(obratno.map((x) => [x.price, x.unit])).toEqual([[200, "/мес"], [3000, "еднократно"]]);
    // свободен ред без еднозначно заглавие не наследява нищо: цената му се казва наново
    const neyasni = paziStaroto(dvaStari, [{ key: "custom", title: "а" }, { key: "custom", title: "б" }, { key: "custom", title: "в" }]);
    expect(neyasni.map((x) => x.price)).toEqual([undefined, undefined, undefined]);
    expect(buildItems(neyasni).errors.length).toBe(3);
    // свободен ред с друго заглавие е НОВ ред и при един стар: не взима неговата цена, единица, брой и инсталация
    const hotel = [{ key: "custom", title: "Хотел", price: 2100, unit: "еднократно" as const, setup_price: 400, qty: 2 }];
    expect(paziStaroto(hotel, [{ key: "custom", title: "Поддръжка", unit: "/мес" }])[0]).toEqual({ key: "custom", title: "Поддръжка", unit: "/мес" });
    expect(buildItems(paziStaroto(hotel, [{ key: "custom", title: "Поддръжка", unit: "/мес" }])).errors.length).toBe(1);
    expect(paziStaroto([dvaStari[1]], [{ key: "custom", title: "Сайт", price: 3000 }])[0].unit).toBeUndefined(); // 3 000 € еднократно, не на месец
    expect(paziStaroto(hotel, [{ key: "custom", title: "Поддръжка", price: 200, unit: "/мес" }])[0]).toEqual({ key: "custom", title: "Поддръжка", price: 200, unit: "/мес" });
    // първият ред не „изяжда“ стария: „Поддръжка“ без цена си намира своя и след нов „Сайт“
    expect(paziStaroto([dvaStari[1]], [{ key: "custom", title: "Сайт", price: 3000 }, { key: "custom", title: "Поддръжка" }])[1]).toMatchObject({ price: 200, unit: "/мес" });
    // същото заглавие → същият ред, наследява
    expect(paziStaroto(hotel, [{ key: "custom", title: " хотел" }])[0]).toMatchObject({ price: 2100, unit: "еднократно", setup_price: 400, qty: 2 });
    // единицата върви с цената: № 44 (1 000 € еднократно) не става 1 000 € на месец, когато цената се каже пак
    const n44 = [{ key: "marketing", price: 1000, unit: "еднократно" as const, setup_price: null }];
    expect(totals(buildItems(paziStaroto(n44, [{ key: "marketing", price: 1000 }])).items, 0, "incl")).toMatchObject({ one_time: 1000, monthly: 0 });
    expect(totals(buildItems(paziStaroto(n44, [{ key: "marketing", price: 1200 }])).items, 0, "incl")).toMatchObject({ one_time: 1200, monthly: 0 });
    // новата каталожна цена идва с единицата от каталога (1 800 € на месец), казаната единица важи винаги
    expect(totals(buildItems(paziStaroto(n44, [{ key: "marketing", price: 1800, setup_price: 2500 }])).items, 0, "excl")).toMatchObject({ one_time: 2500, monthly: 1800 });
    expect(paziStaroto(n44, [{ key: "marketing", price: 1000, unit: "/мес" }])[0].unit).toBe("/мес");
    // броят се пази: 3 × „Пари с AI“ не става 1 ×
    const tri = paziStaroto([{ key: "nivo-1", price: 3900, unit: "еднократно" as const, qty: 3 }], [{ key: "nivo-1", title: "Пари с AI за екипа" }]);
    expect(totals(buildItems(tri).items, 0, "incl")).toMatchObject({ one_time: 11700 });
    expect(paziStaroto([{ key: "nivo-1", price: 3900, qty: 3 }], [{ key: "nivo-1", qty: 1 }])[0].qty).toBe(1);
    // формата праща 0 за празно поле: 0 значи „без инсталация“ и не се брои
    expect(totals(buildItems([{ key: "marketing", setup_price: 0 }]).items, 0, "excl")).toMatchObject({ one_time: 0, monthly: 1800 });
  });
  it("поправки по редовете (merge): свободните редове се познават по заглавието", () => {
    const dva = [
      { key: "custom", title: "Чатбот", price: 3000, unit: "еднократно" as const, setup_price: 0 },
      { key: "custom", title: "Отчети", price: 2500, unit: "еднократно" as const, setup_price: 0 },
    ];
    // поправка по втория ред не презаписва първия
    const cena = mergeItems(dva, [{ key: "custom", title: "Отчети", price: 2800 }]);
    expect(cena.map((x) => [x.title, x.price])).toEqual([["Чатбот", 3000], ["Отчети", 2800]]);
    // махане по заглавие маха точния ред; без заглавие при два реда не маха нищо
    expect(mergeItems(dva, [{ key: "custom", title: "Отчети", remove: true }]).map((x) => x.title)).toEqual(["Чатбот"]);
    expect(mergeItems(dva, [{ key: "custom", remove: true }]).map((x) => x.title)).toEqual(["Чатбот", "Отчети"]);
    // ново заглавие до други свободни редове е нов ред (без цена → грешка „няма цена“, старите стоят)
    const nov = mergeItems(dva, [{ key: "custom", title: "Обучение на екипа", price: 900 }]);
    expect(nov.map((x) => [x.title, x.price])).toEqual([["Чатбот", 3000], ["Отчети", 2500], ["Обучение на екипа", 900]]);
    expect(buildItems(mergeItems(dva, [{ key: "custom", title: "Друго" }])).errors.length).toBe(1);
    // единствен свободен ред се преименува: цената и всичко неказано остават
    expect(mergeItems([dva[0]], [{ key: "custom", title: "AI чатбот" }])[0]).toMatchObject({ title: "AI чатбот", price: 3000, unit: "еднократно" });
    expect(mergeItems([dva[0]], [{ key: "custom", remove: true }])).toEqual([]);
    // другите модули: по key, както досега
    const eli = [{ key: "eli", title: "Ели", price: 300, unit: "/мес" as const, setup_price: 500 }];
    expect(mergeItems(eli, [{ key: "eli", title: "Гласов агент" }])[0]).toMatchObject({ title: "Гласов агент", price: 300, setup_price: 500 });
    expect(mergeItems(eli, [{ key: "sait", price: 3000 }]).map((x) => x.key)).toEqual(["eli", "sait"]);
    // единицата върви с цената: № 44 (1 000 € еднократно) с новата каталожна цена става 1 800 € на месец, с друга остава еднократно
    const n44 = [{ key: "marketing", price: 1000, unit: "еднократно" as const, setup_price: 0 }];
    expect(totals(buildItems(mergeItems(n44, [{ key: "marketing", price: 1800 }])).items, 0, "excl")).toMatchObject({ one_time: 0, monthly: 1800 });
    expect(totals(buildItems(mergeItems(n44, [{ key: "marketing", price: 1200 }])).items, 0, "incl")).toMatchObject({ one_time: 1200, monthly: 0 });
    expect(mergeItems(n44, [{ key: "marketing", price: 1800, unit: "еднократно" }])[0].unit).toBe("еднократно");
  });
  it("поправки по редовете (merge): добавен свободен ред не „изяжда“ стария; неясното е грешка", () => {
    const sistema = [{ key: "custom", title: "Система", price: 200, unit: "/мес" as const, setup_price: 4000 }];
    const vid = (xs: ReturnType<typeof mergeItems>) => buildItems(xs).items.map((i) => [i.title, i.price, i.unit, i.setup_price ?? 0]);
    // ново заглавие С цена върху единствения свободен ред = НОВ ред, старият остава
    expect(vid(mergeItems(sistema, [{ key: "custom", title: "Поддръжка", price: 300, unit: "/мес" }]))).toEqual([["Система", 200, "/мес", 4000], ["Поддръжка", 300, "/мес", 0]]);
    expect(vid(mergeItems(sistema, [{ key: "custom", title: "Втори модул", price: 2500 }]))).toEqual([["Система", 200, "/мес", 4000], ["Втори модул", 2500, "еднократно", 0]]);
    // ново заглавие БЕЗ цена го преименува (цената, единицата и инсталацията остават)
    expect(vid(mergeItems(sistema, [{ key: "custom", title: "CRM система" }]))).toEqual([["CRM система", 200, "/мес", 4000]]);
    // същото заглавие (и с други главни букви) = същият ред
    expect(vid(mergeItems(sistema, [{ key: "custom", title: "СИСТЕМА", price: 250 }]))).toEqual([["СИСТЕМА", 250, "/мес", 4000]]);
    // редът на поправките не решава: точното заглавие си намира реда и когато е второ
    const ocakvano = [["Система", 250, "/мес", 4000], ["Нов", 2500, "еднократно", 0]];
    expect(vid(mergeItems(sistema, [{ key: "custom", title: "Нов", price: 2500 }, { key: "custom", title: "Система", price: 250 }]))).toEqual(ocakvano);
    expect(vid(mergeItems(sistema, [{ key: "custom", title: "Система", price: 250 }, { key: "custom", title: "Нов", price: 2500 }]))).toEqual(ocakvano);
    expect(vid(mergeItems(sistema, [{ key: "custom", title: "Нов", price: 2500 }, { key: "custom", title: "Система", remove: true }]))).toEqual([["Нов", 2500, "еднократно", 0]]);
    // „Нов“ без цена до точно съвпадение не взима стария ред: остава без цена → грешка „няма цена“
    expect(buildItems(mergeItems(sistema, [{ key: "custom", title: "Нов" }, { key: "custom", title: "Система", price: 250 }])).errors.length).toBe(1);
    // без заглавие при един свободен ред е той
    expect(vid(mergeItems(sistema, [{ key: "custom", price: 220 }]))).toEqual([["Система", 220, "/мес", 4000]]);
    expect(greshkiPriSlivane(sistema, [{ key: "custom", price: 220 }, { key: "custom", remove: true }])).toEqual([]);

    // неясното е грешка и не пипа нищо
    const dva = [
      { key: "custom", title: "Сайт", price: 3600, unit: "еднократно" as const },
      { key: "custom", title: "Поддръжка", price: 390, unit: "/мес" as const },
    ];
    expect(greshkiPriSlivane(dva, [{ key: "custom", remove: true }])[0]).toContain("кажи заглавието на този, който махаш");
    expect(greshkiPriSlivane(dva, [{ key: "custom", price: 100 }])[0]).toContain("кажи заглавието на този, който поправяш");
    expect(mergeItems(dva, [{ key: "custom", price: 100 }]).map((x) => x.price)).toEqual([3600, 390]);
    expect(greshkiPriSlivane(dva, [{ key: "custom", title: "Поддръжката", remove: true }])[0]).toBe("няма свободен ред „Поддръжката“; в офертата са: „Сайт“, „Поддръжка“");
    expect(mergeItems(dva, [{ key: "custom", title: "Поддръжката", remove: true }]).length).toBe(2);
    expect(greshkiPriSlivane(sistema, [{ key: "custom", title: "Съвсем друго", remove: true }]).length).toBe(1);
    expect(mergeItems(sistema, [{ key: "custom", title: "Съвсем друго", remove: true }]).length).toBe(1);
    // ясните поправки нямат грешки; другите модули не се засягат
    expect(greshkiPriSlivane(dva, [{ key: "custom", title: "поддръжка", price: 350 }, { key: "custom", title: "Нов ред", price: 900 }, { key: "eli", remove: true }])).toEqual([]);
    expect(greshkiPriSlivane([], [{ key: "custom", title: "Нов ред", price: 900 }])).toEqual([]);
    // махане без заглавие не става „по изключване“: при два свободни реда винаги иска заглавие
    expect(greshkiPriSlivane(dva, [{ key: "custom", remove: true }, { key: "custom", title: "Сайт", price: 3000 }]).length).toBe(1);
    expect(mergeItems(dva, [{ key: "custom", remove: true }, { key: "custom", title: "Сайт", price: 3000 }]).map((x) => [x.title, x.price])).toEqual([["Сайт", 3000], ["Поддръжка", 390]]);
    // един свободен ред е взет по заглавие, вторият без заглавие отива на останалия
    expect(mergeItems(dva, [{ key: "custom", title: "Сайт", price: 3000 }, { key: "custom", price: 400 }]).map((x) => [x.title, x.price])).toEqual([["Сайт", 3000], ["Поддръжка", 400]]);
  });
  it("ДДС режимът: стара оферта само с Ели и шаблон „без ДДС“ с обучение", () => {
    const r = (key: string, price: number | null = MODULE_BY_KEY[key]?.price ?? null) => ({ key, price });
    const rez = rezhimNaOfertata;
    expect(samoNeutralniRedove([{ key: "eli" }])).toBe(true);
    expect(samoNeutralniRedove([{ key: "eli" }, { key: "sait" }])).toBe(false);
    expect(samoNeutralniRedove([])).toBe(false);
    const ELI = { vat_mode: "incl" as const, items: [r("eli")] };
    // услуга за фирма с договорена цена към стара оферта само с Ели: не се чете с ДДС (2 500 → 2 083), отказва се
    expect(rez({ existing: ELI, items: [r("eli"), r("sait", 2500)] })).toEqual({ vat_mode: "incl", konflikt: ["sait"] });
    expect(rez({ existing: ELI, items: [r("eli"), r("custom", 3000)] })).toEqual({ vat_mode: "incl", konflikt: ["custom"] });
    // с обучение в новите редове офертата е с ДДС по право: услугата с договорена цена се чете с ДДС, както в нова оферта
    expect(eliPlyusUsluga([{ key: "eli" }], [{ key: "eli" }, { key: "sait" }])).toBe(true);
    expect(eliPlyusUsluga([{ key: "eli" }], [{ key: "eli" }, { key: "nivo-1" }, { key: "sait" }])).toBe(false);
    expect(eliPlyusUsluga([{ key: "eli" }, { key: "nivo-1" }], [{ key: "eli" }, { key: "sait" }])).toBe(false);
    expect(rez({ existing: ELI, items: [r("eli"), r("nivo-1"), r("sait", 3000)] })).toEqual({ vat_mode: "incl", konflikt: [] });
    expect(rez({ items: [r("eli"), r("nivo-1"), r("sait", 3000)] })).toEqual({ vat_mode: "incl", konflikt: [] });
    // а каталожният маркетинг до обучение си остава отказ, и към стара Ели
    expect(rez({ existing: ELI, items: [r("eli"), r("nivo-1"), r("marketing")] }).konflikt).toEqual(["marketing"]);
    // обучение към нея минава (и двете са с ДДС); режим, избран от Ивайло, не се спира
    expect(rez({ existing: ELI, items: [r("eli"), r("nivo-1")] })).toEqual({ vat_mode: "incl", konflikt: [] });
    expect(rez({ explicit: "incl", existing: ELI, items: [r("eli"), r("sait", 2500)] })).toEqual({ vat_mode: "incl", konflikt: [] });
    // нова оферта с двете излиза без ДДС; стара Ели „без ДДС“ приема услугата
    expect(rez({ items: [r("eli"), r("sait", 2500)] })).toEqual({ vat_mode: "excl", konflikt: [] });
    expect(rez({ existing: { vat_mode: "excl", items: [r("eli")] }, items: [r("eli"), r("sait", 2500)] })).toEqual({ vat_mode: "excl", konflikt: [] });
    // стара оферта с обучение или със свободен ред „с ДДС“ приема услуга с договорена цена, както досега
    expect(rez({ existing: { vat_mode: "incl", items: [r("nivo-1"), r("eli")] }, items: [r("nivo-1"), r("eli"), r("sait", 2500)] }).konflikt).toEqual([]);
    expect(rez({ existing: { vat_mode: "incl", items: [r("custom", 5000)] }, items: [r("custom", 5000), r("sait", 2500)] }).konflikt).toEqual([]);
    // шаблон, направен нарочно „без ДДС“ с обучение: и с друга цена за човека редът не е конфликт
    const SH = { vat_mode: "excl" as const, items: [r("nivo-1", 3250)] };
    expect(rez({ template: SH, items: [r("nivo-1", 3250)] })).toEqual({ vat_mode: "excl", konflikt: [] });
    expect(rez({ template: SH, items: [r("nivo-1", 3000)] })).toEqual({ vat_mode: "excl", konflikt: [] });
    // но друго обучение, добавено към него, е конфликт
    expect(rez({ template: SH, items: [r("nivo-1", 3250), r("nivo-2", 6000)] })).toEqual({ vat_mode: "excl", konflikt: ["nivo-2"] });
  });
  it("стар ред с непроменена цена пази вноските си", () => {
    // Ниво 0 от преди: 2 000 € с 12 × 187 €. Каталогът вече е 2 500 €, затова сам не дава вноски за 2 000 €.
    const stara = { ...buildItems([{ key: "nivo-0", price: 2000 }]).items[0], installments: [{ term: "12 мес.", monthly: 187 }] };
    const sashtata = buildItems([{ key: "nivo-0", price: 2000 }]).items;
    expect(sashtata[0].installments).toBeUndefined();
    expect(paziVnoskite([stara], sashtata)[0].installments).toEqual([{ term: "12 мес.", monthly: 187 }]);
    // нова цена → по каталога (12 × 229 € за 2 500 €), старите вноски не се пренасят
    const nova = buildItems([{ key: "nivo-0" }]).items;
    expect(paziVnoskite([stara], nova)[0].installments).toEqual(nova[0].installments);
    expect(paziVnoskite([stara], buildItems([{ key: "nivo-0", price: 2200 }]).items)[0].installments).toBeUndefined();
    // ред без вноски в старата оферта не получава нищо
    expect(paziVnoskite(buildItems([{ key: "marketing", price: 690 }]).items, buildItems([{ key: "marketing", price: 690 }]).items)[0].installments).toBeUndefined();
  });
  it("еднократната част се казва с името си: „инсталация“ при маркетинга, „внедряване“ при Ели", () => {
    expect(setupKratko(MODULE_BY_KEY["marketing"].setup_label)).toBe("инсталация");
    expect(setupKratko(MODULE_BY_KEY["eli"].setup_label)).toBe("внедряване");
    expect(setupKratko(undefined)).toBe("внедряване");
    expect(setupKratko("")).toBe("внедряване");
  });
  it("вноската на Ниво 0 е по калкулатора на TBI", () => {
    const { price, installments } = MODULE_BY_KEY["nivo-0"];
    expect(installments).toEqual([{ term: "12 мес.", monthly: Math.round(tbiMonthly(price!, 12, tbiSchemeFor(price!, 12).apr)) }]);
  });
  it("модулите без цена са обявени — цената е от Ивайло", () => {
    for (const m of MODULES) {
      if (m.price === null) expect(m.needs_price).toBe(true);
    }
  });
  it("всеки шаблон сочи към съществуващи модули и има стъпки и условия", () => {
    for (const t of DEFAULT_TEMPLATES) {
      for (const it of t.items) expect(MODULE_BY_KEY[it.key]).toBeDefined();
      expect(t.content.next_steps?.length).toBeGreaterThan(1);
      expect(t.content.terms?.length).toBeGreaterThan(1);
    }
  });
});

describe("сумите", () => {
  it("програма: еднократно, с ДДС вътре", () => {
    const { items } = buildItems([{ key: "nivo-2" }]);
    const t = totals(items, 0, "incl");
    expect(t.one_time).toBe(6900);
    expect(t.monthly).toBe(0);
    expect(t.year_value).toBe(6900);
    expect(t.gross).toBe(6900);
    expect(t.net).toBe(5750);
    expect(t.vat).toBe(1150);
  });
  it("Ели: внедряване + месечно → стойност за година", () => {
    const { items } = buildItems([{ key: "eli" }]);
    const t = totals(items, 0, "incl");
    expect(t.one_time).toBe(2500);
    expect(t.monthly).toBe(300);
    expect(t.year_value).toBe(2500 + 3600);
  });
  it("отстъпката пада върху еднократното; без еднократно — върху месечното", () => {
    const a = totals(buildItems([{ key: "nivo-2" }]).items, 400, "incl");
    expect(a.one_time_after).toBe(6500);
    const b = totals(buildItems([{ key: "petevai" }]).items, 50, "incl");
    expect(b.monthly_after).toBe(149);
  });
  it("без ДДС в цените → ДДС-ът се добавя", () => {
    const { items } = buildItems([{ key: "custom", title: "Система за Kosara", price: 800 }]);
    const t = totals(items, 0, "excl");
    expect(t.net).toBe(800);
    expect(t.vat).toBe(160);
    expect(t.gross).toBe(960);
  });
});

describe("сглобяването на редовете", () => {
  it("модул без цена спира офертата с ясна грешка", () => {
    const r = buildItems([{ key: "sait" }]);
    expect(r.items).toHaveLength(0);
    expect(r.errors[0]).toMatch(/Ивайло/);
  });
  it("маркетинг с друга цена от Ивайло минава", () => {
    const r = buildItems([{ key: "marketing", price: 450 }]);
    expect(r.errors).toEqual([]);
    expect(r.items[0]).toMatchObject({ price: 450, unit: "/мес" });
  });
  it("сменена цена маха вноските от стълбата", () => {
    const r = buildItems([{ key: "nivo-1", price: 3500 }]);
    expect(r.items[0].installments).toBeUndefined();
    const s = buildItems([{ key: "nivo-1" }]);
    expect(s.items[0].installments?.length).toBe(3);
  });
  it("непознат модул и празен свободен ред са грешки", () => {
    expect(buildItems([{ key: "nqma" }]).errors[0]).toMatch(/непознат/);
    expect(buildItems([{ key: "custom", price: 100 }]).errors[0]).toMatch(/заглавие/);
  });
  it("заглавие и редове за имейла", () => {
    const { items } = buildItems([{ key: "nivo-2" }, { key: "eli" }]);
    expect(offerTitle(items)).toBe("Ниво II · Пари с AI + Ели · гласов AI агент");
    expect(summaryLines(items)[0]).toBe("Ниво II · Пари с AI — 6 900 € еднократно");
    expect(summaryLines(items)[1]).toMatch(/300 €\/мес \+ 2 500 €/);
  });
});

describe("текстовете", () => {
  it("форматира евро по български", () => {
    expect(fmtEur(6900)).toBe("6 900 €");
    expect(fmtEur(0.4)).toBe("0,40 €");
    expect(fmtEur(187)).toBe("187 €");
  });
  it("обръщение по формата и галено име", () => {
    expect(greeting("ti", "Лъчезар Генов")).toBe("Здравей, Лъчезар!");
    expect(greeting("vie", "Галина Трендафилова")).toBe("Здравейте, Галина!");
    expect(greeting("ti", null)).toBe("Здравей!");
  });
  it("попълва {име}, {фирма}, {продавач}, {дата}", () => {
    expect(fill("Благодаря за разговора с {продавач}. За {фирма}, {име}.", { name: "Лъчезар Генов", company: "Funky 360", seller: "georgi" })).toBe(
      "Благодаря за разговора с Георги. За Funky 360, Лъчезар."
    );
    expect(fill("до {дата}", { date: "20.11.2026" })).toBe("до 20.11.2026");
  });
  it("код, номер и име на файл", () => {
    const t = newToken();
    expect(isToken(t)).toBe(true);
    expect(t).toHaveLength(10);
    expect(offerNumber(17, "2026-11-06T10:00:00Z")).toBe("2026-017");
    expect(latin("Лъчезар Генов")).toBe("Lachezar-Genov");
    expect(pdfFilename("Лъчезар Генов", "Funky 360")).toBe("ProMarketing-Oferta-Funky-360.pdf");
    expect(validUntilIso(14, new Date("2026-11-06T10:00:00Z"))).toBe("2026-11-20");
  });
});

describe("поправките от 09.11.2026 (офертите на Георги)", () => {
  it("името и фирмата се пишат като в документ", async () => {
    const { niceName, niceCompany, firstName } = await import("./smetki");
    expect(niceName("даниел вучев")).toBe("Даниел Вучев");
    expect(niceName("ДАНИЕЛ ВУЧЕВ")).toBe("Даниел Вучев");
    expect(niceName("мария-елена петрова")).toBe("Мария-Елена Петрова");
    expect(niceName("МакДоналд")).toBe("МакДоналд");
    expect(niceName("Лъчезар Генов")).toBe("Лъчезар Генов");
    expect(niceCompany("cafemag.bg")).toBe("Cafemag.bg");
    expect(niceCompany("ТОТЕХ")).toBe("ТОТЕХ");
    expect(firstName("даниел вучев")).toBe("Даниел");
    expect(greeting("vie", "даниел вучев")).toBe("Здравейте, Даниел!");
  });
  it("заглавието на ръка печели; три кратки реда се събират изцяло", () => {
    const items = buildItems([
      { key: "eli", title: "Гласов агент", price: 1000, unit: "еднократно", setup_price: 0 },
      { key: "avtomatizacia", title: "Имейл и чат агент", price: 1500 },
      { key: "custom", title: "Поддръжка", price: 500, unit: "/мес" },
    ]).items;
    expect(offerTitle(items)).toBe("Гласов агент + Имейл и чат агент + Поддръжка");
    expect(offerTitle(items, "Внедряване на гласов, имейл и чат агенти")).toBe("Внедряване на гласов, имейл и чат агенти");
    expect(offerTitle(items, "  ")).toBe("Гласов агент + Имейл и чат агент + Поддръжка");
  });
  it("преименуване на ред пази цената (без нов „няма цена“)", async () => {
    const { mergeItems } = await import("./smetki");
    const base = [
      { key: "eli", title: "Внедряване на гласов агент", price: 1000, unit: "еднократно" as const, setup_price: 0 },
      { key: "avtomatizacia", title: "Агент за имейли", price: 1500, unit: "еднократно" as const },
      { key: "custom", title: "Поддръжка", price: 500, unit: "/мес" as const },
    ];
    const merged = mergeItems(base, [
      { key: "eli", title: "Гласов агент" },
      { key: "avtomatizacia", title: "Имейл и чат агент с ERP интеграция" },
      { key: "custom", title: "Поддръжка на двете системи" },
    ]);
    const built = buildItems(merged);
    expect(built.errors).toEqual([]);
    expect(built.items.map((i) => [i.title, i.price, i.unit])).toEqual([
      ["Гласов агент", 1000, "еднократно"],
      ["Имейл и чат агент с ERP интеграция", 1500, "еднократно"],
      ["Поддръжка на двете системи", 500, "/мес"],
    ]);
    // remove маха, нов key се добавя, неспоменатото остава
    const m2 = mergeItems(base, [{ key: "custom", remove: true }, { key: "petevai" }]);
    expect(m2.map((i) => i.key)).toEqual(["eli", "avtomatizacia", "petevai"]);
  });
  it("списък с имейли: запетаи, точка и запетая, повторения", async () => {
    const { emailList } = await import("./schema");
    expect(emailList("daniel@cafemag.bg, Miroslava@cafemag.bg;daniel@cafemag.bg")).toEqual(["daniel@cafemag.bg", "miroslava@cafemag.bg"]);
    expect(emailList(["a@b.bg", " c@d.bg "])).toEqual(["a@b.bg", "c@d.bg"]);
    expect(emailList("")).toBeUndefined();
  });
});

describe("за сравнение — другите нива (11.11.2026)", () => {
  it("модулите за сравнение са от каталога, с цената си, без реда на офертата и без повторения", () => {
    const { items, errors } = buildAlternatives([{ key: "nivo-1" }, { key: "nivo-2" }, { key: "nivo-3" }, { key: "nivo-2" }], ["nivo-1"]);
    expect(errors).toEqual([]);
    expect(items.map((i) => i.key)).toEqual(["nivo-2", "nivo-3"]);
    expect(items.map((i) => i.price)).toEqual([6900, 9900]);
  });
  it("модул без цена и свободен ред не влизат за сравнение", () => {
    expect(buildAlternatives([{ key: "sait" }], []).errors[0]).toMatch(/няма цена/);
    expect(buildAlternatives([{ key: "custom", title: "Нещо" }], []).errors[0]).toMatch(/свободен ред/);
    expect(buildAlternatives([{ key: "nyama-takav" }], []).errors[0]).toMatch(/непознат/);
    expect(buildAlternatives([{ key: "marketing", price: 900 }], []).items[0].price).toBe(900);
  });
  it("сравнението не променя сумата — тя е само от редовете на офертата", () => {
    const main = buildItems([{ key: "nivo-1" }]).items;
    expect(totals(main, 0, "incl").one_time).toBe(3900);
  });
  it("таблицата: трите нива по реда на каталога, препоръчаното е редът на офертата, цената е от реда", () => {
    const main = buildItems([{ key: "nivo-2", price: 6500 }]).items;
    const alts = buildAlternatives([{ key: "nivo-3" }, { key: "nivo-1" }], ["nivo-2"]).items;
    const t = compareTable(main, alts)!;
    expect(t.columns.map((c) => c.key)).toEqual(["nivo-1", "nivo-2", "nivo-3"]);
    expect(t.columns.map((c) => c.recommended)).toEqual([false, true, false]);
    const row = (label: string) => t.rows.find((r) => r.label === label)!.values;
    expect(row("Лични срещи с Ивайло")).toEqual(["4 — по 1 на месец", "8 — по 2 на месец", "16 — всяка седмица"]);
    expect(row("Цена")).toEqual(["3 900 €", "6 500 €", "9 900 €"]);
    // сменена цена → вноските от стълбата не важат за този ред
    expect(row("На вноски през TBI Bank")).toEqual(["от 195 €/мес (24 мес.)", "—", "от 494 €/мес (24 мес.)"]);
    expect(compareTitle(main, alts)).toBe("Трите нива — за сравнение");
  });
  it("без факти в каталога няма таблица, а заглавието е общо", () => {
    const main = buildItems([{ key: "eli" }]).items;
    const alts = buildAlternatives([{ key: "komanden" }], ["eli"]).items;
    expect(compareTable(main, alts)).toBeNull();
    expect(compareTable(main, [])).toBeNull();
    expect(compareTitle(main, alts)).toBe("Другите варианти — за сравнение");
    expect(compareNote(main, "vie")).toMatch(/Препоръчваме Ви „Ели · гласов AI агент“/);
  });
  it("фактите за сравнение покриват всички нива на програмата", () => {
    for (const key of ["nivo-0", "nivo-1", "nivo-2", "nivo-3"]) {
      const c = MODULE_BY_KEY[key].compare!;
      for (const r of COMPARE_ROWS) expect(c[r.key], `${key}.${r.key}`).toBeTruthy();
    }
  });
});

describe("свободните раздели и „Кой е Ивайло Петев“", () => {
  it("празните раздели отпадат, текстът се подрязва", () => {
    expect(
      cleanSections([
        { title: " Графикът ", text: " всеки вторник " },
        { title: "", text: "без заглавие" },
        { title: "Само заглавие" },
        { title: "Точки", bullets: [" едно ", ""] },
      ])
    ).toEqual([
      { title: "Графикът", text: "всеки вторник" },
      { title: "Точки", bullets: ["едно"] },
    ]);
  });
  it("разделът за Ивайло носи числата от CRM-а с дата и линкове към сайта", () => {
    expect(ABOUT.proof).toMatch(/клиента · \d+ проведени срещи от август · \d+ активни месечни услуги · към \d{2}\.\d{2}\.\d{4}/);
    for (const l of ABOUT.links) expect(/^https:\/\/(promarketing\.pw|youtu\.be|www\.youtube\.com)\//.test(l.url)).toBe(true);
    // случаите са тези от сайта; имената на фирмите излизат само с изричното „да“ (SHOW_CLIENT_NAMES)
    expect(ABOUT.cases).toHaveLength(CLIENT_CASES.length);
    if (!SHOW_CLIENT_NAMES) for (const c of CLIENT_CASES) expect(ABOUT.cases.join(" ")).not.toContain(c.name);
    // нашето съдържание — без емоджита (NotoSans няма глифове) и без обещания
    expect(ABOUT.paragraphs.join(" ")).not.toMatch(/гарантир|№\s*1|най-добр/i);
  });
});

describe("грешките на човешки", () => {
  it("дълъг P.S. казва колко е позволено и колко е подадено", () => {
    const raw = { contact_id: "93693295-3b32-4924-a88a-c3699a26e81d", template_key: "programa-1", ps: "x".repeat(2656) };
    const parsed = buildSchema.safeParse(raw);
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const errs = describeIssues(parsed.error.issues, raw);
      expect(errs).toHaveLength(1);
      expect(errs[0]).toMatch(/P\.S\. \(ps\): най-много 400 знака, а са 2656/);
      expect(errs[0]).toMatch(/свободен раздел/);
    }
  });
  it("схемата приема сравнение, раздели и „Кой е Ивайло“", () => {
    const parsed = buildSchema.safeParse({
      contact_id: "93693295-3b32-4924-a88a-c3699a26e81d",
      template_key: "programa-1",
      alternatives: [{ key: "nivo-2" }, { key: "nivo-3" }],
      about: true,
      sections: [{ title: "Графикът", text: "Всеки вторник и четвъртък." }],
    });
    expect(parsed.success).toBe(true);
  });
});
