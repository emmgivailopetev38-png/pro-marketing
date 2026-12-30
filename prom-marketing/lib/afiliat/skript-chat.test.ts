import { describe, expect, it } from "vitest";
import { AKO_KAZHE, DALZHINI, MAX_BELEZHKA, PRAZNI, STAPKI, belezhkaZaKonsultanta, dvaChasa, oshteOtNego, predlozhiDva, sglobi, type Dve, type Otgovori, type ZaTeksta } from "./skript-chat";
import { GOST, NACHALO, pomoshtnik } from "./pomoshtnik";
import { CENA_OTGOVOR } from "./tekstove";

const OT_STAPKI = STAPKI.flatMap((s) => [...s.saobshtenia, ...(s.sluchai?.saobshtenia ?? [])]);
const VSICHKI = [...OT_STAPKI, ...AKO_KAZHE];
/** Всички варианти на текста, включително този за празни полета. */
const varianti = (s: Dve & { bezPoleta?: Dve }): Dve[] => [s, ...(s.bezPoleta ? [s.bezPoleta] : [])];
const PALNI: Otgovori = { ime: "Петър Димитров", problem: "Всичко минава през Вас.", deynost: "сервиз", sega: "в Excel", cel: "Офертите да тръгват същия ден!", reshava: "той" };
const V: ZaTeksta = { vie: true, otgovori: PALNI, az: "Мария Иванова", link: "https://promarketing.pw/r/abc2345", chas: null };
const nameri = (id: string) => VSICHKI.find((s) => s.id === id)!;

/** Поканата е с отделен въпрос, а отговорът за цената е одобреният, цял. */
const MNOGO: Record<string, number> = { most: 4, cena: 5 };

const FORMI_VIE = /(?<!\p{L})(?:Вие|Ви|Вас|Ваш\p{L}*)(?!\p{L})/u;
const FORMI_TI = /(?<!\p{L})(?:ти|те|теб|твой|твоя|твоят|твоята|твоето|твоите)(?!\p{L})/iu;
const GLAGOLI_VIE = /(?<!\p{L})(?:Здравейте|бихте|искате|правите|имате|видите|взимате|разгледа(?:й)?те|използвате|успеете|успяхте|казвате|помислете|питате)(?!\p{L})/iu;
const GLAGOLI_TI = /(?<!\p{L})(?:Здравей|искаш|правиш|имаш|видиш|взимаш|разгледаш|разгледай|използваш|успееш|успя|казваш|помисли|питаш)(?!\p{L})/iu;

describe("текстовете на скрипта", () => {
  it("осем стъпки, id-тата не се повтарят", () => {
    expect(STAPKI.map((s) => s.id)).toEqual(["nachalo", "otkrivane", "situacia", "cel", "reshenie", "chas", "zapis", "sled"]);
    expect(new Set(VSICHKI.map((s) => s.id)).size).toBe(VSICHKI.length);
    expect(AKO_KAZHE.map((s) => s.id)).toEqual(["za-kakvo", "veche-polzvam-ai", "plashtam-na-ai", "kakvo-se-iska", "pismeno", "cena", "informacia", "vreme", "po-kasno", "pomislya", "ne-me-interesuva"]);
    expect(STAPKI.flatMap((s) => s.poleta.map((p) => p.kluch)).sort()).toEqual(["cel", "deynost", "problem", "reshava", "sega"]);
  });

  it.each(VSICHKI.map((s) => [s.id, s] as const))("%s: двете обръщения не се смесват", (_, s) => {
    for (const t of varianti(s)) {
      expect(t.vie).toBeTruthy();
      expect(t.ti).toBeTruthy();
      expect(t.vie).not.toMatch(FORMI_TI);
      expect(t.vie).not.toMatch(GLAGOLI_TI);
      expect(t.ti).not.toMatch(FORMI_VIE);
      expect(t.ti).not.toMatch(GLAGOLI_VIE);
      // „Ви“ към един човек е винаги с главна буква
      expect(t.vie).not.toMatch(/(?<!\p{L})(?:ви|вас|ваш\p{L}*)(?!\p{L})/u);
    }
  });
  it("всяка стъпка наистина има текст на „Вие“ и на „ти“", () => {
    for (const st of STAPKI) {
      expect(st.saobshtenia.some((s) => FORMI_VIE.test(s.vie) || GLAGOLI_VIE.test(s.vie)), st.id).toBe(true);
      expect(st.saobshtenia.some((s) => FORMI_TI.test(s.ti) || GLAGOLI_TI.test(s.ti)), st.id).toBe(true);
    }
  });

  it.each(VSICHKI.map((s) => [s.id, s] as const))("%s: кратко е и пита едно нещо", (id, s) => {
    for (const t of varianti(s).flatMap((x) => [x.vie, x.ti])) {
      const bezPozdrav = t.replace(/^Здраве[^!.]*[!.] /, "");
      expect(bezPozdrav.match(/[.!?](?=\s|$)/g)!.length).toBeLessThanOrEqual(MNOGO[id] ?? 3);
      // Отказалият получава само благодарност
      expect(t.match(/\?/g)?.length ?? 0).toBe(id === "ne-me-interesuva" ? 0 : 1);
    }
  });

  it("без пари, обещания, адреси и дълги тирета; за цена се говори само в „Ако каже…“", () => {
    const vsichko = JSON.stringify([STAPKI, AKO_KAZHE]);
    expect(vsichko).not.toMatch(/гаранц|гарантир|инвест|доход|http|[—–]/i);
    expect(JSON.stringify(STAPKI)).not.toMatch(/€|(?<!\p{L})лв|цена|струва/iu);
    expect(vsichko).not.toMatch(/тестов период/);
    // Първите въпроси са без линк: той е само там, където оставяме презентацията
    expect(OT_STAPKI.filter((s) => s.vie.includes("{LINK}")).map((s) => s.id)).toEqual(["ne-sega", "predi-sreshtata"]);
    for (const s of VSICHKI) expect(s.vie.includes("{LINK}"), s.id).toBe(s.ti.includes("{LINK}"));
    // Срещата я води консултант, не лично Ивайло
    expect(vsichko).not.toMatch(/(?:с|от) Ивайло(?! Петев)/);
  });
});

describe("сглобяването", () => {
  it("името, партньорът, проблемът и целта влизат на място, насред изречение", () => {
    expect(sglobi(nameri("nachalo-interes"), V).tekst).toMatch(/^Здравейте, Петър, аз съм Мария, партньор на Pro Marketing\. Радвам се, че писахте\. Искам/);
    expect(sglobi(nameri("obobshtenie"), V)).toEqual({ tekst: "Тоест в момента всичко минава през Вас, а искате офертите да тръгват същия ден. Правилно ли Ви разбрах?", gotovo: true });
    expect(sglobi(nameri("most"), V).tekst).toContain("защо всичко минава през Вас и какво може да се направи, за да стигнете до това, което искате: офертите да тръгват същия ден.");
  });
  it("празни полета: обобщението казва какво липсва, поканата върви без тях", () => {
    const prazno = { ...V, otgovori: PRAZNI, az: null };
    expect(sglobi(nameri("obobshtenie"), prazno)).toEqual({ tekst: "Тоест в момента (проблемът от стъпка 2), а искате (целта от полето горе). Правилно ли Ви разбрах?", gotovo: false });
    expect(sglobi(nameri("most"), prazno).gotovo).toBe(true);
    expect(sglobi(nameri("nachalo-interes"), prazno).tekst).toMatch(/^Здравейте, партньор съм на Pro Marketing\. Радвам се, че писахте\./);
    for (const s of VSICHKI) for (const vie of [true, false]) for (const o of [PRAZNI, PALNI]) expect(sglobi(s, { ...V, vie, otgovori: o }).tekst).not.toMatch(/[{}]/);
  });
  it("само единият отговор не прави половин покана", () => {
    expect(sglobi(nameri("most"), { ...V, otgovori: { ...PALNI, cel: " " } }).tekst).toBe(nameri("most").bezPoleta!.vie);
  });
  it("„$&“ в отговора си остава текст, „AI“ не става „aI“", () => {
    const o = { ...PALNI, problem: "AI $& не върви" };
    expect(sglobi(nameri("obobshtenie"), { ...V, otgovori: o }).tekst).toContain("в момента AI $& не върви, а");
  });
  it("часът влиза в напомнянията след записа; без линк съобщението не е готово", () => {
    expect(sglobi(nameri("den-predi"), { ...V, chas: "2027-01-05T14:00" }).tekst).toContain("консултация утре в 14:00, онлайн");
    expect(sglobi(nameri("den-predi"), V).tekst).toContain("консултация утре, онлайн");
    expect(sglobi(nameri("dva-chasa-predi"), { ...V, chas: "2027-01-05T14:00" }).tekst).toContain("е днес в 14:00, след 2 часа.");
    expect(sglobi(nameri("predi-sreshtata"), { ...V, link: null }).gotovo).toBe(false);
  });
  it("началото: с и без името на човека и на партньора", () => {
    const nachalo = (ime: string, az: string | null, vie: boolean) => sglobi(nameri("nachalo-interes"), { ...V, vie, az, otgovori: { ...PRAZNI, ime } }).tekst.split(" Радвам")[0];
    expect(nachalo("", "Мария Иванова", true)).toBe("Здравейте, аз съм Мария, партньор на Pro Marketing.");
    expect(nachalo("Петър", null, true)).toBe("Здравейте, Петър, партньор съм на Pro Marketing.");
    expect(nachalo("Петър", "Мария", false)).toBe("Здравей, Петър, аз съм Мария, партньор на Pro Marketing.");
    expect(nachalo("", null, false)).toBe("Здравей, партньор съм на Pro Marketing.");
  });
  it("линкът е след въпроса, на отделен ред, накрая е подписът", () => {
    const sLinkove = VSICHKI.filter((s) => s.vie.includes("{LINK}"));
    expect(sLinkove.map((s) => s.id)).toEqual(["ne-sega", "predi-sreshtata", "informacia", "pomislya"]);
    for (const s of sLinkove) for (const t of [s.vie, s.ti]) expect(t, s.id).toMatch(/\?\n\n\{LINK\}\n\n🌐 petevai\.com · promarketing\.pw$/);
  });
  it("цената е одобреният отговор от помощника, после идва часът", () => {
    expect(nameri("cena").vie).toBe(`${CENA_OTGOVOR.vie} Да Ви запазя ли час за безплатната консултация?`);
    expect(nameri("cena").ti).toBe(`${CENA_OTGOVOR.ti} Да ти запазя ли час за безплатната консултация?`);
    const tema = JSON.stringify(pomoshtnik.otgovori({ kam: "klient-pita-cena" }, NACHALO, GOST).blokove);
    expect(tema).toContain(CENA_OTGOVOR.vie);
    expect(tema).toContain(AKO_KAZHE.find((s) => s.id === "cena")!.ukazanie);
  });
  /* Ивайло, 30.12.2026: „на хората не става ясно“. На „за какво става въпрос“ се казва кои са и какво е консултацията. */
  it("„за какво става въпрос“: казва AI автоматизации, кои са Pro Marketing и какво става на консултацията", () => {
    for (const t of [nameri("za-kakvo").vie, nameri("za-kakvo").ti]) {
      expect(t).toContain("AI автоматизации");
      expect(t).toContain("българската фирма Pro Marketing");
      expect(t).toContain("На безплатната консултация");
    }
    // Никой отговор не обяснява с думите, от които хората се объркаха
    expect(JSON.stringify(AKO_KAZHE)).not.toMatch(/оптимизир|дигитализ|трансформ|иновативн|решени[ея] за бизнеса/iu);
  });
  it("усеща отговор, писан от името на човека", () => {
    expect(oshteOtNego("всичко минава през мен")).toBe(true);
    expect(oshteOtNego("нашите оферти чакат")).toBe(true);
    expect(oshteOtNego("всичко минава през Вас и няма време")).toBe(false);
  });
});

describe("двата часа", () => {
  const CH = ["2027-01-05T10:00", "2027-01-05T14:00", "2027-01-06T10:00", "2027-01-06T12:00", "2027-01-06T16:00", "2027-01-07T10:00"];
  it("от два различни дни, най-близките", () => {
    expect(dvaChasa(CH)).toEqual(["2027-01-05T10:00", "2027-01-06T12:00"]);
    expect(predlozhiDva(CH, true)).toBe("Имам свободно във вторник, 5 януари, в 10:00 или в сряда, 6 януари, в 12:00. Кой час Ви е по-удобен?");
    expect(predlozhiDva(CH, false)).toMatch(/Кой час ти е по-удобен\?$/);
  });
  it("само сутрин или само следобед", () => {
    expect(dvaChasa(CH, "sutrin")).toEqual(["2027-01-05T10:00", "2027-01-06T10:00"]);
    expect(dvaChasa(CH, "sledobed")).toEqual(["2027-01-05T14:00", "2027-01-06T16:00"]);
  });
  it("един ден, един час, нито един", () => {
    expect(dvaChasa(CH.slice(0, 2))).toEqual(CH.slice(0, 2));
    expect(predlozhiDva(CH.slice(0, 1), true)).toBe("Имам свободно във вторник, 5 януари, в 10:00. Удобно ли Ви е?");
    expect(predlozhiDva([], true)).toBeNull();
  });
});

describe("бележката за консултанта", () => {
  it("само попълненото, по ред", () => {
    expect(belezhkaZaKonsultanta(PRAZNI)).toBe("");
    expect(belezhkaZaKonsultanta({ ...PRAZNI, cel: "по-малко  писане\n", problem: "няма време" })).toBe("Проблем: няма време · Цел: по-малко писане");
    expect(belezhkaZaKonsultanta(PALNI)).toBe("Проблем: Всичко минава през Вас. · Сега: в Excel · Цел: Офертите да тръгват същия ден! · Решава: той");
  });
  it("реже се до 600; пълните полета се събират, без нищо да отпадне", () => {
    const dalag = (n: number) => "а".repeat(n);
    expect(belezhkaZaKonsultanta({ ...PRAZNI, problem: dalag(900) })).toHaveLength(MAX_BELEZHKA);
    const max = { ...PRAZNI, problem: dalag(DALZHINI.problem), sega: dalag(DALZHINI.sega), cel: dalag(DALZHINI.cel), reshava: dalag(DALZHINI.reshava) };
    expect(belezhkaZaKonsultanta(max)).toMatch(new RegExp(`Решава: а{${DALZHINI.reshava}}$`));
  });
});
