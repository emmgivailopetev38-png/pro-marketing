import { describe, expect, it } from "vitest";
import type { DashChovek } from "./dashboard-types";
import { NULA_CLOSER, NULA_SETTER, closerAvto, dnevnikRedove, razlikiSTablicata, type AvtoPeriod, type CloserAvto, type EodVid, type EodZapis, type SetterAvto } from "./otchet-rules";
import {
  SHEET_START,
  crmRedove,
  denZaRey,
  ednakvi,
  hesh,
  imenaOtSettings,
  kartaNaKolonite,
  kluch,
  kolonaSFormuli,
  novoSastoyanie,
  parseBroi,
  parseOcenka,
  parsePari,
  parseSheetData,
  parseTekst,
  planZaLista,
  procetiList,
  redZaRey,
  sPromenite,
  sapostaviIme,
  sgani,
  vnesiRed,
  type CrmRed,
  type ListPlan,
  type PlanStoinost,
  type SheetListVhod,
  type SheetRedVhod,
  type SheetSastoyanie,
  type SheetStoinost,
} from "./otchet-sheet-rules";

// Петък 11.12.2026, 18:00 София — денят, в който Рей пусна таблицата.
const DNES = "2026-12-11";

// Хората, както са в CRM-а на живо (имената на кирилица, ключът = slug).
const HORA: DashChovek[] = [
  { key: "ivailo", name: "Ивайло", role: "owner", memberId: null, active: true },
  { key: "sezer-durmush", name: "Сезер Дурмуш", role: "setter", memberId: "m1", active: true },
  { key: "dzhordzh-mandadzhiev", name: "Джордж Мандаджиев", role: "sales", memberId: "m2", active: true },
  { key: "teodor", name: "Теодор", role: "sales", memberId: "m3", active: true },
  { key: "resan-hamid", name: "Ресан Хамид", role: "manager", memberId: "m4", active: true },
  { key: "ivan-tashev", name: "Ivan Tashev", role: "delivery", memberId: "m5", active: true },
  { key: "elena", name: "Елена", role: "sales", memberId: "m6", active: false },
  { key: "dimitar", name: "Димитър", role: "setter", memberId: "m7", active: false },
];
const SEZER = "sezer-durmush";
const GEORGE = "dzhordzh-mandadzhiev";
const TEO = "teodor";

// ── Имената ─────────────────────────────────────────────────────────────────

describe("съпоставянето на имената (латиница в таблицата ↔ кирилица в CRM-а)", () => {
  it("свива изписванията: Mandazhiev = Мандаджиев, Ivaylo = Ивайло", () => {
    expect(sgani("Mandazhiev")).toBe(sgani("Мандаджиев"));
    expect(sgani("Ivaylo")).toBe(sgani("Ивайло"));
    expect(sgani("Durmush")).toBe(sgani("Дурмуш"));
  });

  it("тримата от листа на Рей → точните хора", () => {
    expect(sapostaviIme("Sezer Durmush", HORA, "setter")).toEqual({ key: SEZER });
    expect(sapostaviIme("George Mandazhiev", HORA, "closer")).toEqual({ key: GEORGE }); // George ↔ Джордж (псевдоними)
    expect(sapostaviIme("Teodor Stoev", HORA, "closer")).toEqual({ key: TEO }); // в CRM-а е само „Теодор“
  });

  it("други изписвания и галени имена", () => {
    expect(sapostaviIme("Георги Мандаджиев", HORA, "closer")).toEqual({ key: GEORGE });
    expect(sapostaviIme("  sezer  durmush ", HORA, "setter")).toEqual({ key: SEZER });
    expect(sapostaviIme("Жоро", HORA, "closer")).toEqual({ key: GEORGE });
    expect(sapostaviIme("Тео", HORA, "closer")).toEqual({ key: TEO });
  });

  it("непознато, празно, различна фамилия → нищо", () => {
    expect(sapostaviIme("Petar Petrov", HORA, "closer")).toEqual({ greshka: "nepoznato" });
    expect(sapostaviIme("George Ivanov", HORA, "closer")).toEqual({ greshka: "nepoznato" });
    expect(sapostaviIme("   ", HORA, "closer")).toEqual({ greshka: "prazno" });
  });

  it("само първо име се приема само за човек с ролята на листа (и активен пред неактивен)", () => {
    // „Ivan“ е delivery — не е клоузър → не се приема само по първо име
    expect(sapostaviIme("Ivan", HORA, "closer")).toEqual({ greshka: "nepoznato" });
    // „Elena“ (неактивна продавачка) — единствената Елена с роля sales
    expect(sapostaviIme("Elena", HORA, "closer")).toEqual({ key: "elena" });
  });

  it("двама еднакво подходящи → двусмислено, нищо не се пише", () => {
    const dvama = [...HORA, { key: "teodor-2", name: "Теодор Иванов", role: "sales" as const, memberId: "m9", active: true }];
    expect(sapostaviIme("Teodor", dvama, "closer")).toEqual({ greshka: "dvusmisleno" });
    // с фамилия — пак ясно
    expect(sapostaviIme("Teodor Ivanov", dvama, "closer")).toEqual({ key: "teodor-2" });
  });

  it("Settings на Рей → човек → името, както е в листа", () => {
    const m = imenaOtSettings(["George Mandazhiev", "Teodor Stoev", ""], HORA, "closer");
    expect([...m]).toEqual([
      [GEORGE, "George Mandazhiev"],
      [TEO, "Teodor Stoev"],
    ]);
  });
});

// ── Датите, парите, „N/A“ ───────────────────────────────────────────────────

describe("датите", () => {
  it("истинска дата от таблицата, dd.mm.yy, dd.mm.yyyy, ISO, сериен номер", () => {
    expect(parseSheetData({ d: "2026-12-11" }, "11.12.2026", DNES)).toEqual({ ok: true, den: "2026-12-11", tekst: false, popravena: false });
    expect(parseSheetData("11.12.26", "11.12.26", DNES)).toEqual({ ok: true, den: "2026-12-11", tekst: true, popravena: false });
    expect(parseSheetData("11.12.2026", "", DNES)).toMatchObject({ ok: true, den: "2026-12-11" });
    expect(parseSheetData("2026-12-11", "", DNES)).toMatchObject({ ok: true, den: "2026-12-11" });
    expect(parseSheetData(46367, "46367", DNES)).toMatchObject({ ok: true, den: "2026-12-11", tekst: false });
    expect(parseSheetData("11/12/2026", "", DNES)).toMatchObject({ ok: true, den: "2026-12-11" });
  });

  it("11.12.27 (печатна грешка) → 11.12.2026, отбелязано като поправка", () => {
    expect(parseSheetData("11.12.27", "11.12.27", DNES)).toEqual({ ok: true, den: "2026-12-11", tekst: true, popravena: true });
    expect(parseSheetData({ d: "2027-12-11" }, "11.12.2027", DNES)).toEqual({ ok: true, den: "2026-12-11", tekst: false, popravena: true });
  });

  it("бъдеще извън прозореца, преди началото, невалидна → пропуска се с причина", () => {
    expect(parseSheetData("12.12.26", "", DNES)).toEqual({ ok: false, prichina: "дата в бъдещето" }); // утре
    expect(parseSheetData("10.12.26", "", DNES)).toMatchObject({ ok: false }); // преди 11.12.2026
    expect(parseSheetData("31.02.26", "", DNES)).toEqual({ ok: false, prichina: "непозната дата" });
    expect(parseSheetData("утре", "", DNES)).toEqual({ ok: false, prichina: "непозната дата" });
    expect(parseSheetData(null, "", DNES)).toEqual({ ok: false, prichina: "празна дата" });
  });

  it("поправката е само в прозореца: след 35 дни 11.12.27 вече не е 11.12.2026", () => {
    // 20.01.2027: прозорецът е 16.12.2026–20.01.2027 → 11.12.2026 не влиза
    expect(parseSheetData("11.12.27", "", "2027-01-20")).toEqual({ ok: false, prichina: "дата в бъдещето" });
    // 05.01.2027: „05.01.28“ → 05.01.2027
    expect(parseSheetData("05.01.28", "", "2027-01-05")).toMatchObject({ ok: true, den: "2027-01-05", popravena: true });
  });

  it("форматът на Рей е dd.mm.yyyy", () => {
    expect(denZaRey("2026-12-11")).toBe("11.12.2026");
  });
});

describe("парите, бройките, оценката, текстовете", () => {
  it("пари: „$0“, „0 €“, „1 200“, „$1,200.50“, число; „N/A“ и празно → null", () => {
    expect(parsePari("$0")).toEqual({ n: 0 });
    expect(parsePari("0 €")).toEqual({ n: 0 });
    expect(parsePari("1 200")).toEqual({ n: 1200 });
    expect(parsePari("$1,200.50")).toEqual({ n: 1200.5 });
    expect(parsePari("1.200,50 лв.")).toEqual({ n: 1200.5 });
    expect(parsePari(1500)).toEqual({ n: 1500 });
    expect(parsePari("N/A")).toEqual({ n: null });
    expect(parsePari("")).toEqual({ n: null });
    expect(parsePari(null, "$0")).toEqual({ n: 0 }); // само каквото се вижда
    expect(parsePari("много")).toEqual({ n: null, greshka: true });
    expect(parsePari(-5)).toEqual({ n: null, greshka: true });
  });

  it("бройки: цели ≥ 0; „N/A“ → null; дроб/текст → грешка", () => {
    expect(parseBroi(3)).toEqual({ n: 3 });
    expect(parseBroi("12")).toEqual({ n: 12 });
    expect(parseBroi("1 200")).toEqual({ n: 1200 });
    expect(parseBroi("n/a")).toEqual({ n: null });
    expect(parseBroi(2.5)).toEqual({ n: null, greshka: true });
    expect(parseBroi("три")).toEqual({ n: null, greshka: true });
  });

  it("оценка 1–10: „7“, „7/10“, 7.5 → 8; 0 и 11 → грешка", () => {
    expect(parseOcenka(7)).toEqual({ n: 7 });
    expect(parseOcenka("7/10")).toEqual({ n: 7 });
    expect(parseOcenka(7.5)).toEqual({ n: 8 });
    expect(parseOcenka("-")).toEqual({ n: null });
    expect(parseOcenka(11)).toEqual({ n: null, greshka: true });
    expect(parseOcenka("0")).toEqual({ n: null, greshka: true });
  });

  it("текстове: „N/A“, „-“, „—“, „няма“ → празно; новите редове се пазят", () => {
    for (const s of ["N/A", "n/a", "-", "—", "няма", "  "]) expect(parseTekst(s)).toBe(null);
    expect(parseTekst("ред 1\r\nред 2 ")).toBe("ред 1\nред 2");
    expect(parseTekst(5, "5")).toBe("5");
  });

  it("еднакви: числата до стотинка, текстовете точно", () => {
    expect(ednakvi(1200, 1200.001)).toBe(true);
    expect(ednakvi("а", "а ")).toBe(false);
    expect(ednakvi(null, undefined)).toBe(true);
    expect(ednakvi(0, null)).toBe(false);
  });
});

// ── Заглавията и формулите ──────────────────────────────────────────────────

const CLOSER_Z = ["Date", "Name", "Calls Booked", "Showed up", "Closed Sets", "Cash Collected", "Revenue Generated", "Daily Rating (1-10)", "Objections Preventing Close", "Struggles/Help Needed", "Notes", "Show Up Rate", "DQ's", "Qualified Calls (Showed up minus DQ's)"];
const SETTER_Z = ["Date", "Name", "Dials", "People Contacted", "Messages Sent", "Follow Ups", "Calls Booked", "Cash Collected", "Revenue Generated", "Daily Rating (1-10)", "Objections Preventing Sets", "Struggles/Help Needed"];
const SHOW_F = "=ARRAYFORMULA(IF(LEN(A2:A),IF(C2:C=0,0,D2:D/C2:C),))";
const KACH_F = "=ARRAYFORMULA(IF(LEN(A2:A),IF(D2:D-M2:M<0,0,D2:D-M2:M),))";

describe("колоните по заглавие (Рей мести и добавя)", () => {
  it("листът на Рей с „Notes“ след „Struggles“ → правилните колони", () => {
    const { kol, dvoini } = kartaNaKolonite(CLOSER_Z, "closer");
    expect(kol).toMatchObject({ den: 0, ime: 1, sreshti: 2, dojdoha: 3, zatvoreni: 4, cash: 5, revenue: 6, rating: 7, objections: 8, struggles: 9, notes: 10, showUp: 11, dq: 12, kachestveni: 13 });
    expect(dvoini).toEqual([]);
  });

  it("разбъркани колони, друг регистър и пунктуация — пак се намират", () => {
    const z = ["notes", "DQS", "  Name ", "Struggles / help needed", "DATE", "Showed Up", "calls booked", "Closed sets"];
    const { kol } = kartaNaKolonite(z, "closer");
    expect(kol).toMatchObject({ notes: 0, dq: 1, ime: 2, struggles: 3, den: 4, dojdoha: 5, sreshti: 6, zatvoreni: 7 });
    expect(kol.cash).toBeUndefined();
  });

  it("повторено заглавие → първото, с предупреждение", () => {
    const { kol, dvoini } = kartaNaKolonite(["Date", "Name", "Notes", "Notes"], "closer");
    expect(kol.notes).toBe(2);
    expect(dvoini).toEqual(["Notes"]);
  });

  it("сетърският лист", () => {
    const { kol } = kartaNaKolonite(SETTER_Z, "setter");
    expect(kol).toMatchObject({ den: 0, ime: 1, nabirania: 2, vdignali: 3, messages: 4, followUp: 5, zapisani: 6, cash: 7, revenue: 8, rating: 9, objections: 10, struggles: 11 });
  });

  it("колона с ARRAYFORMULA е забранена цялата (и разлятите клетки без формула)", () => {
    const f = (i: number, x: string) => Array.from({ length: 14 }, (_, j) => (j === i ? x : ""));
    const blok = kolonaSFormuli([], [{ f: [...f(11, SHOW_F).slice(0, 13), KACH_F] }, { f: f(2, "=1+2") }]);
    expect([...blok].sort((a, b) => a - b)).toEqual([11, 13]); // обикновена формула в една клетка не забранява колоната
    expect([...kolonaSFormuli(["", "={\"Name\";A2:A}"], [])]).toEqual([1]); // формула в заглавието
  });
});

// ── Листът на Рей, както е на живо на 11.12 ─────────────────────────────────

function red(n: number, v: SheetStoinost[], d?: string[], f?: string[]): SheetRedVhod {
  const disp = d ?? v.map((x) => (x === null ? "" : typeof x === "object" ? denZaRey(x.d) : String(x)));
  return { red: n, v, d: disp, f: f ?? v.map(() => "") };
}

const GEORGE_TEKST = "2те срещи бяха за автоматизация, и с двете букнахме следваща среща";

function closerList(): SheetListVhod {
  const f2 = Array.from({ length: 14 }, (_, j) => (j === 11 ? SHOW_F : j === 13 ? KACH_F : ""));
  return {
    zaglavia: CLOSER_Z,
    redove: [
      red(2, ["11.12.26", "George Mandazhiev", 3, 2, 0, 0, 0, 7, "N/A", GEORGE_TEKST, null, 0.6667, null, 2], ["11.12.26", "George Mandazhiev", "3", "2", "0", "$0", "$0", "7", "N/A", GEORGE_TEKST, "", "66.7%", "", "2"], f2),
      red(3, ["11.12.27", "Teodor Stoev", 4, 2, 0, 0, 0, 5, null, null, "Единият разговор е презаписан за друг ден ", 0.5, null, 2], ["11.12.27", "Teodor Stoev", "4", "2", "0", "$0", "$0", "5", "", "", "Единият разговор е презаписан за друг ден ", "50.0%", "", "2"]),
    ],
  };
}

function setterList(): SheetListVhod {
  return { zaglavia: SETTER_Z, redove: [red(2, [null, "Sezer Durmush", null, null, null, null, null, null, null, null, null, null])] };
}

describe("прочитането на листа", () => {
  it("Closer EOD: двата реда, датите (вкл. 11.12.27), парите, „N/A“, бележката; формулите на Рей са забранени", () => {
    const l = procetiList(closerList(), "closer", HORA, DNES);
    expect(l.ok).toBe(true);
    expect(l.blokirani).toEqual([11, 13]);
    expect(l.posleden).toBe(3);
    expect(l.redove.map((r) => [r.red, r.den, r.chovekKey, r.dataTekst, r.dataPopravena])).toEqual([
      [2, "2026-12-11", GEORGE, true, false],
      [3, "2026-12-11", TEO, true, true],
    ]);
    const [g, t] = l.redove;
    expect(g.chisla).toEqual({ sreshti: 3, dojdoha: 2, zatvoreni: 0, dq: null });
    expect(g.poleta).toEqual({ cash: 0, revenue: 0, rating: 7, objections: null, struggles: GEORGE_TEKST, notes: null });
    expect(t.poleta.notes).toBe("Единият разговор е презаписан за друг ден");
    expect(l.preduprezhdenia).toEqual(["Closer EOD ред 3: датата „11.12.27“ е поправена на 11.12.2026"]);
  });

  it("Setter EOD: редът само с името на Сезер е шаблон, не е ред с данни", () => {
    const l = procetiList(setterList(), "setter", HORA, DNES);
    expect(l.redove).toEqual([]);
    expect(l.shabloni).toEqual([expect.objectContaining({ red: 2, chovekKey: SEZER })]);
    expect(l.posleden).toBe(2);
  });

  it("непознато име, без дата, повторен ден+човек, лошо число → пропуска се / предупреждение без текстове и имена", () => {
    const v0 = closerList();
    const v: SheetListVhod = {
      ...v0,
      redove: [
      ...v0.redove,
      red(4, ["11.12.2026", "Petar Petrov", 1, 1, 0, 0, 0, 5, null, null, null, null, null, null]),
      red(5, [null, null, 2, 1, 0, 0, 0, null, "скъпо", null, null, null, null, null]),
      red(6, [{ d: "2026-12-11" }, "George Mandazhiev", 9, 9, 9, 0, 0, null, null, null, null, null, null, null]),
      red(7, ["бъдеще", "Teodor Stoev", 1, 1, 0, 0, 0, null, null, null, null, null, null, null]),
      ],
    };
    const l = procetiList(v, "closer", HORA, DNES);
    expect(l.redove.map((r) => r.red)).toEqual([2, 3]);
    expect(l.preduprezhdenia.slice(1)).toEqual([
      "Closer EOD ред 4: името не е от екипа в CRM-а — пропуснат",
      "Closer EOD ред 5: без дата — пропуснат",
      "Closer EOD ред 6: същият ден и човек като ред 2 — пропуснат",
      "Closer EOD ред 7: непозната дата („бъдеще“) — пропуснат",
    ]);
    expect(l.posleden).toBe(7);
  });

  it("листът липсва или няма Date/Name → нищо не се прави", () => {
    expect(procetiList(null, "setter", HORA, DNES)).toMatchObject({ ok: false, redove: [] });
    expect(procetiList({ zaglavia: ["Dials"], redove: [] }, "setter", HORA, DNES)).toMatchObject({ ok: false });
  });
});

// ── Внасянето и конфликтът по хеша ──────────────────────────────────────────

function z(p: Partial<EodZapis> & Pick<EodZapis, "chovekKey" | "den" | "vid">): EodZapis {
  return { memberId: null, messagesSent: null, cash: null, revenue: null, rating: null, objections: null, struggles: null, createdBy: null, updatedAt: null, notes: null, otTablicata: null, ...p };
}

describe("внасянето: кой печели", () => {
  const l = procetiList(closerList(), "closer", HORA, DNES);
  const [george, teo] = l.redove;
  // Теодор е попълнил формата в CRM-а (на живо: оценка 5, 0/0, възражения и трудности).
  const teoCrm = z({ chovekKey: TEO, den: DNES, vid: "closer", rating: 5, cash: 0, revenue: 0, objections: "Ще помисли", struggles: "Zoom" });

  it("първо внасяне: непразното от таблицата влиза; празната клетка не трие CRM-а; „N/A“ не е стойност", () => {
    const v = vnesiRed(teo, teoCrm, null);
    expect(v.promeni).toEqual({ notes: "Единият разговор е презаписан за друг ден" }); // оценката и парите са същите
    const g = vnesiRed(george, null, null);
    expect(g.promeni).toEqual({ cash: 0, revenue: 0, rating: 7, struggles: GEORGE_TEKST }); // objections „N/A“ → нищо
    expect(g.chisla).toEqual({ sreshti: 3, dojdoha: 2, zatvoreni: 0 }); // писаното на ръка, за сравнение
  });

  it("непроменен ред в таблицата → поправката в CRM-а остава (старата клетка не я затрива)", () => {
    const v1 = vnesiRed(teo, teoCrm, null);
    const base: SheetSastoyanie = { vid: "closer", den: DNES, chovekKey: TEO, red: 3, ime: null, sheetHash: teo.hesh, h: v1.h, c: {}, n: {}, chisla: v1.chisla };
    const poprawen = { ...teoCrm, rating: 8, notes: "Поправено в CRM-а" };
    expect(vnesiRed(teo, poprawen, base).promeni).toEqual({});
  });

  it("променено в таблицата след последното внасяне → таблицата печели, само за промененото поле", () => {
    const v1 = vnesiRed(teo, teoCrm, null);
    const base: SheetSastoyanie = { vid: "closer", den: DNES, chovekKey: TEO, red: 3, ime: null, sheetHash: teo.hesh, h: v1.h, c: {}, n: {}, chisla: v1.chisla };
    const crm = { ...teoCrm, rating: 8, notes: "Поправено в CRM-а" };
    const nov = { ...teo, poleta: { ...teo.poleta, rating: 6 }, hesh: "друг" };
    // оценката е пипната в таблицата → 6; бележката не е пипана там → остава поправката в CRM-а
    expect(vnesiRed(nov, crm, base).promeni).toEqual({ rating: 6 });
  });

  it("каквото синхронът е написал в таблицата не се внася обратно като писано на ръка", () => {
    // синхронът е написал „Ще помисли“ в празната клетка; после Теодор го е поправил в CRM-а
    const base: SheetSastoyanie = { vid: "closer", den: DNES, chovekKey: TEO, red: 3, ime: null, sheetHash: "стар", h: { objections: hesh(null) }, c: {}, n: { objections: hesh("Ще помисли") }, chisla: {} };
    const sNashe = { ...teo, poleta: { objections: "Ще помисли" }, chisla: {}, hesh: "нов" };
    expect(vnesiRed(sNashe, z({ chovekKey: TEO, den: DNES, vid: "closer", objections: "Поправено после" }), base).promeni).toEqual({});
  });

  it("числата: писаното на ръка се пази; написаното от синхрона — не", () => {
    const v1 = vnesiRed(george, null, null);
    // синхронът е написал 1 среща (бутоните) върху 3-те на Джордж
    const base: SheetSastoyanie = { vid: "closer", den: DNES, chovekKey: GEORGE, red: 2, ime: null, sheetHash: george.hesh, h: v1.h, c: {}, n: { sreshti: hesh(1) }, chisla: v1.chisla };
    const sled = { ...george, chisla: { ...george.chisla, sreshti: 1 }, hesh: "друг" };
    expect(vnesiRed(sled, null, base).chisla.sreshti).toBe(3); // остава 3 — за „⚠️ в таблицата: 3“
    const ruchno = { ...george, chisla: { ...george.chisla, sreshti: 4 }, hesh: "трети" };
    expect(vnesiRed(ruchno, null, base).chisla.sreshti).toBe(4); // пак писано на ръка → 4
  });

  it("записът след внасянето", () => {
    const s = sPromenite(null, { vid: "closer", den: DNES, chovekKey: GEORGE }, { rating: 7, struggles: "x", cash: 0 });
    expect(s).toMatchObject({ chovekKey: GEORGE, rating: 7, struggles: "x", cash: 0, createdBy: "📄 Таблицата на Рей" });
  });
});

// ── Какво казва CRM-ът ──────────────────────────────────────────────────────

function avtoDen(setteri: Array<[string, Partial<SetterAvto>]>, closeri: Array<[string, Partial<CloserAvto>]>): AvtoPeriod {
  const ch = (k: string) => HORA.find((c) => c.key === k)!;
  return {
    setteri: setteri.map(([k, a]) => ({ chovek: ch(k), avto: { ...NULA_SETTER, ...a } })),
    closeri: closeri.map(([k, a]) => ({ chovek: ch(k), avto: { ...NULA_CLOSER, ...a } })),
  };
}

const IMENA = {
  setter: new Map([[SEZER, "Sezer Durmush"]]),
  closer: new Map([
    [GEORGE, "George Mandazhiev"],
    [TEO, "Teodor Stoev"],
  ]),
};

describe("редовете на CRM-а за таблицата", () => {
  // 14.12 (пн) Сезер звъни; 15.12 (вт) нищо; 16.12 (ср, днес) нищо още. Джордж — среща на 14.12.
  const poDni = [
    { den: "2026-12-14", avto: avtoDen([[SEZER, { nabirania: 40, vdignali: 12, followUp: 5, zapisani: 2 }]], [[GEORGE, { sreshti: 1, dojdoha: 1, dq: 0, kachestveni: 1 }]]) },
    { den: "2026-12-15", avto: avtoDen([], []) },
    { den: "2026-12-16", avto: avtoDen([], []) },
  ];

  it("ден с работа + работните дни след първия с нули (днешният — само с работа); имената от Settings", () => {
    const r = crmRedove({ poDni, zapisi: [], hora: HORA, dnes: "2026-12-16", imena: IMENA });
    expect(r.setter.map((x) => [x.den, x.ime, x.chisla])).toEqual([
      ["2026-12-14", "Sezer Durmush", { nabirania: 40, vdignali: 12, followUp: 5, zapisani: 2 }],
      ["2026-12-15", "Sezer Durmush", { nabirania: 0, vdignali: 0, followUp: 0, zapisani: 0 }],
    ]);
    // Теодор няма работа в прозореца → без нулеви редове; Елена (неактивна) — също
    expect(r.closer.map((x) => [x.den, x.chovekKey, x.chisla.sreshti])).toEqual([
      ["2026-12-14", GEORGE, 1],
      ["2026-12-15", GEORGE, 0],
    ]);
  });

  it("отчет в CRM-а или ред, който вече го има в таблицата → ред (и в почивен ден); дописаното е в полетата", () => {
    const zap = [z({ chovekKey: TEO, den: "2026-12-16", vid: "closer", rating: 9, notes: "Бележка" })];
    const r = crmRedove({ poDni, zapisi: zap, hora: HORA, dnes: "2026-12-16", imena: IMENA, vTablicata: new Set([kluch("closer", "2026-12-15", TEO)]) });
    const teo = r.closer.filter((x) => x.chovekKey === TEO);
    expect(teo.map((x) => x.den)).toEqual(["2026-12-15", "2026-12-16"]);
    expect(teo[1].poleta).toMatchObject({ rating: 9, notes: "Бележка", cash: null });
    expect(teo[1].poleta).not.toHaveProperty("messages");
  });

  it("само сетъри и клоузъри: мениджърът и delivery не влизат, дори да са звънели", () => {
    const d = [{ den: "2026-12-14", avto: avtoDen([["resan-hamid", { nabirania: 5 }], ["ivan-tashev", { nabirania: 3 }]], []) }];
    expect(crmRedove({ poDni: d, zapisi: [], hora: HORA, dnes: "2026-12-16", imena: IMENA }).setter).toEqual([]);
  });

  it("редът по колоните на Рей (за GET)", () => {
    const r = crmRedove({ poDni, zapisi: [], hora: HORA, dnes: "2026-12-16", imena: IMENA });
    expect(redZaRey(r.closer[0], "Джордж Мандаджиев")).toEqual({
      Date: "14.12.2026",
      Name: "George Mandazhiev",
      "Calls Booked": 1,
      "Showed up": 1,
      "Closed Sets": 0,
      "Cash Collected": null,
      "Revenue Generated": null,
      "Daily Rating (1-10)": null,
      "Objections Preventing Close": null,
      "Struggles/Help Needed": null,
      Notes: null,
      "DQ's": 0,
    });
  });
});

// ── Планът: какво да се пише ────────────────────────────────────────────────

const POPRAVI = { popraviDati: true };

/** Прилага плана върху снимката на листа — като скрипта (за проверката „второ пускане = нищо“). */
function primeni(v: SheetListVhod, plan: ListPlan): SheetListVhod {
  const redove = new Map(v.redove.map((r) => [r.red, { red: r.red, v: [...r.v], d: [...r.d], f: [...r.f] }]));
  const shir = v.zaglavia.length;
  const zapishi = (red: number, kol: number, s: PlanStoinost) => {
    const r = redove.get(red) ?? { red, v: Array(shir).fill(null), d: Array(shir).fill(""), f: Array(shir).fill("") };
    if (typeof s === "object") {
      r.v[kol - 1] = s;
      r.d[kol - 1] = denZaRey(s.d);
    } else {
      const t = typeof s === "string" && s.startsWith("'") ? s.slice(1) : s;
      r.v[kol - 1] = t;
      r.d[kol - 1] = String(t);
    }
    redove.set(red, r);
  };
  for (const k of plan.kletki) zapishi(k.red, k.kol, k.stoinost);
  for (const n of plan.novi) for (const k of n.kletki) zapishi(k.red, k.kol, k.stoinost);
  return { ...v, redove: [...redove.values()].sort((a, b) => a.red - b.red) };
}

/** Едно пускане на синхрона без базата — същият ред като lib/team/otchet-sheet.ts. */
function pusni(a: { vid: EodVid; vhod: SheetListVhod; zapisi: EodZapis[]; base: Map<string, SheetSastoyanie>; poDni: Array<{ den: string; avto: AvtoPeriod }>; dnes: string; mozhePishe?: boolean }) {
  const mozhePishe = a.mozhePishe ?? true;
  const list = procetiList(a.vhod, a.vid, HORA, a.dnes);
  const zap = new Map(a.zapisi.map((x) => [kluch(x.vid, x.den, x.chovekKey), x]));
  const vnosi = new Map<string, ReturnType<typeof vnesiRed>>();
  const redNa = new Map(list.redove.map((r) => [kluch(a.vid, r.den, r.chovekKey), r]));
  let vneseni = 0;
  for (const [k, r] of redNa) {
    const v = vnesiRed(r, zap.get(k), a.base.get(k));
    vnosi.set(k, v);
    if (Object.keys(v.promeni).length) {
      zap.set(k, sPromenite(zap.get(k), r, v.promeni));
      vneseni++;
    }
  }
  const crm = crmRedove({ poDni: a.poDni, zapisi: [...zap.values()], hora: HORA, dnes: a.dnes, imena: IMENA, vTablicata: new Set(redNa.keys()) });
  const plan = planZaLista(list, crm[a.vid], a.base, POPRAVI);
  const base = new Map(a.base);
  const kluchove = new Set([...redNa.keys(), ...crm[a.vid].map((c) => kluch(a.vid, c.den, c.chovekKey))]);
  for (const k of kluchove) {
    const [, den, key] = k.split("|");
    base.set(k, novoSastoyanie({ vid: a.vid, den, chovekKey: key, base: a.base.get(k), red: redNa.get(k), vnos: vnosi.get(k), plan, mozhePishe, ime: IMENA[a.vid].get(key) ?? null }));
  }
  return { list, plan, base, zapisi: [...zap.values()], vneseni };
}

describe("планът за писане", () => {
  // Днес 11.12: бутоните казват, че Джордж има 1 среща (дошла, DQ), Теодор — 4 срещи, 2 дошли.
  const poDni11 = [{ den: DNES, avto: avtoDen([[SEZER, { nabirania: 25, vdignali: 8, followUp: 3, zapisani: 1 }]], [[GEORGE, { sreshti: 1, dojdoha: 1, dq: 1, kachestveni: 0 }], [TEO, { sreshti: 4, dojdoha: 2 }]]) }];
  const teoCrm = z({ chovekKey: TEO, den: DNES, vid: "closer", rating: 5, cash: 0, revenue: 0, objections: "Ще помисли", struggles: "Zoom" });

  it("Closer EOD: писаните на ръка числа остават, бутоните само в празните клетки, датите-текст → дати, формулите никога", () => {
    const r = pusni({ vid: "closer", vhod: closerList(), zapisi: [teoCrm], base: new Map(), poDni: poDni11, dnes: DNES });
    const kl = r.plan.plan.kletki.map((k) => [k.red, k.pole, k.stoinost]);
    expect(kl).toEqual([
      [2, "den", { d: DNES }],
      [2, "dq", 1], // празната DQ клетка → бутоните; писаните 3 срещи и 2 дошли НЕ се пипат
      [3, "den", { d: DNES }], // 11.12.27 → 11.12.2026
      [3, "dq", 0], // празната DQ клетка → 0
      [3, "objections", "Ще помисли"], // празна клетка, CRM-ът има стойност
      [3, "struggles", "Zoom"],
    ]);
    // Show Up Rate (12) и Qualified Calls (14) — никога
    expect(r.plan.plan.kletki.some((k) => k.kol === 12 || k.kol === 14)).toBe(false);
    // „N/A“ на Джордж в Objections не се пипа (CRM-ът няма възражения за него)
    expect(r.plan.plan.kletki.some((k) => k.red === 2 && k.pole === "objections")).toBe(false);
    expect(r.plan.plan.novi).toEqual([]);
    // какво точно трябва да има в клетката преди писането
    expect(r.plan.plan.kletki[1]).toMatchObject({ pole: "dq", staro: "" });
    // каквото човекът е написал, това е: „Calls Booked“ и „Showed up“ на Джордж не се презаписват
    expect(r.plan.plan.kletki.some((k) => k.red === 2 && (k.pole === "sreshti" || k.pole === "dojdoha"))).toBe(false);
    // таблицата влезе в CRM-а: бележката на Теодор, оценката и текстът на Джордж
    expect(r.zapisi.find((x) => x.chovekKey === TEO)!.notes).toBe("Единият разговор е презаписан за друг ден");
    expect(r.zapisi.find((x) => x.chovekKey === GEORGE)).toMatchObject({ rating: 7, struggles: GEORGE_TEKST, cash: 0 });
  });

  it("Setter EOD: новият ред на Сезер отива в реда-шаблон с името му (без да пише името наново)", () => {
    const r = pusni({ vid: "setter", vhod: setterList(), zapisi: [], base: new Map(), poDni: poDni11, dnes: DNES });
    expect(r.plan.plan.kletki).toEqual([]);
    expect(r.plan.plan.novi).toHaveLength(1);
    const n = r.plan.plan.novi[0];
    expect(n.red).toBe(2);
    expect(n.kletki.map((k) => [k.pole, k.stoinost, k.staro])).toEqual([
      ["den", { d: DNES }, ""],
      ["nabirania", 25, ""],
      ["vdignali", 8, ""],
      ["followUp", 3, ""],
      ["zapisani", 1, ""],
    ]);
  });

  it("нов ред без шаблон → най-долу, след последния използван ред; човек без име в Settings → предупреждение", () => {
    const den2 = [...poDni11, { den: "2026-12-14", avto: avtoDen([], [[TEO, { sreshti: 2, dojdoha: 1 }]]) }];
    // Днес е вторник 15.12: за понеделник 14.12 — Джордж с нули (работил е на 11.12) и Теодор (2 срещи) → редове 4 и 5.
    // За днешния 15.12 — нищо: без работа днешният ред още не се появява.
    const r = pusni({ vid: "closer", vhod: closerList(), zapisi: [teoCrm], base: new Map(), poDni: [...den2, { den: "2026-12-15", avto: avtoDen([], []) }], dnes: "2026-12-15" });
    expect(r.plan.plan.novi.map((n) => [n.red, n.den, n.chovekKey])).toEqual([
      [4, "2026-12-14", GEORGE],
      [5, "2026-12-14", TEO],
    ]);
    expect(r.plan.plan.novi[1].kletki.find((k) => k.pole === "ime")!.stoinost).toBe("Teodor Stoev");
    const bezIme = planZaLista(r.list, [{ vid: "closer", den: "2026-12-14", chovekKey: "elena", ime: null, chisla: {}, poleta: {} } as CrmRed], new Map(), POPRAVI);
    expect(bezIme.plan.novi).toEqual([]);
    expect(bezIme.preduprezhdenia[0]).toContain("„Settings“");
  });

  it("клетка с формула в забранена колона или в самата клетка не се пипа", () => {
    const v0 = closerList();
    // Calls Booked на Джордж е формула
    const v: SheetListVhod = { ...v0, redove: [{ ...v0.redove[0], f: v0.redove[0].f.map((x, i) => (i === 2 ? "=1+2" : x)) }, ...v0.redove.slice(1)] };
    const r = pusni({ vid: "closer", vhod: v, zapisi: [], base: new Map(), poDni: poDni11, dnes: DNES });
    expect(r.plan.plan.kletki.some((k) => k.red === 2 && k.pole === "sreshti")).toBe(false);
    expect(r.plan.plan.kletki.some((k) => k.red === 2 && k.pole === "dq")).toBe(true);
  });

  it("идемпотентно: второ пускане върху приложения план не пише нищо и не внася нищо", () => {
    const p1 = pusni({ vid: "closer", vhod: closerList(), zapisi: [teoCrm], base: new Map(), poDni: poDni11, dnes: DNES });
    const sled = primeni(closerList(), p1.plan.plan);
    const p2 = pusni({ vid: "closer", vhod: sled, zapisi: p1.zapisi, base: p1.base, poDni: poDni11, dnes: DNES });
    expect(p2.plan.plan).toEqual({ kletki: [], novi: [] });
    expect(p2.vneseni).toBe(0);
    // писаното на ръка остава за сравнение: Джордж — 3 срещи в таблицата срещу 1 от бутоните
    expect(p2.base.get(kluch("closer", DNES, GEORGE))!.chisla).toMatchObject({ sreshti: 3, dojdoha: 2 });
    const p3 = pusni({ vid: "closer", vhod: sled, zapisi: p2.zapisi, base: p2.base, poDni: poDni11, dnes: DNES });
    expect(p3.plan.plan).toEqual({ kletki: [], novi: [] });

    const s1 = pusni({ vid: "setter", vhod: setterList(), zapisi: [], base: new Map(), poDni: poDni11, dnes: DNES });
    const s2 = pusni({ vid: "setter", vhod: primeni(setterList(), s1.plan.plan), zapisi: s1.zapisi, base: s1.base, poDni: poDni11, dnes: DNES });
    expect(s2.plan.plan).toEqual({ kletki: [], novi: [] }); // без втори ред за Сезер
  });

  it("CRM → таблицата: поправка в CRM-а стига до клетката, писана от синхрона, и до внесена клетка, непипана оттогава", () => {
    const p1 = pusni({ vid: "closer", vhod: closerList(), zapisi: [teoCrm], base: new Map(), poDni: poDni11, dnes: DNES });
    const sled = primeni(closerList(), p1.plan.plan);
    const p2 = pusni({ vid: "closer", vhod: sled, zapisi: p1.zapisi, base: p1.base, poDni: poDni11, dnes: DNES });
    // Теодор поправя в CRM-а: възраженията (писани от синхрона) и бележката (дошла от таблицата)
    const popraveni = p2.zapisi.map((x) => (x.chovekKey === TEO ? { ...x, objections: "Ще пита съпругата", notes: "Поправена бележка" } : x));
    const p3 = pusni({ vid: "closer", vhod: sled, zapisi: popraveni, base: p2.base, poDni: poDni11, dnes: DNES });
    expect(p3.vneseni).toBe(0); // старите клетки не затриват поправката
    expect(p3.plan.plan.kletki.map((k) => [k.red, k.pole, k.stoinost])).toEqual([
      [3, "objections", "Ще пита съпругата"],
      [3, "notes", "Поправена бележка"],
    ]);
  });

  it("писано на ръка, което никога не е съвпадало с CRM-а („N/A“), не се презаписва", () => {
    const p1 = pusni({ vid: "closer", vhod: closerList(), zapisi: [], base: new Map(), poDni: poDni11, dnes: DNES });
    const sled = primeni(closerList(), p1.plan.plan);
    const p2 = pusni({ vid: "closer", vhod: sled, zapisi: p1.zapisi, base: p1.base, poDni: poDni11, dnes: DNES });
    const sVazr = p2.zapisi.map((x) => (x.chovekKey === GEORGE ? { ...x, objections: "Скъпо" } : x));
    const p3 = pusni({ vid: "closer", vhod: sled, zapisi: sVazr, base: p2.base, poDni: poDni11, dnes: DNES });
    expect(p3.plan.plan.kletki.some((k) => k.red === 2 && k.pole === "objections")).toBe(false);
  });

  it("без право за писане: планът се смята, но паметта не помни „написано“ — числата в таблицата остават „на ръка“", () => {
    const p1 = pusni({ vid: "closer", vhod: closerList(), zapisi: [], base: new Map(), poDni: poDni11, dnes: DNES, mozhePishe: false });
    expect(p1.plan.plan.kletki.length).toBeGreaterThan(0);
    expect(p1.base.get(kluch("closer", DNES, GEORGE))!.n).toEqual({});
    // Рей дава правото по-късно: всичко се пише тогава
    const p2 = pusni({ vid: "closer", vhod: closerList(), zapisi: p1.zapisi, base: p1.base, poDni: poDni11, dnes: DNES, mozhePishe: true });
    expect(p2.plan.plan.kletki.map((k) => k.pole)).toContain("dq");
  });

  it("15.12.2026: презаписаното от стария синхрон число се връща на писаното от човека и после стои", () => {
    // Джордж е писал 3 срещи и 2 дошли; старият синхрон ги е направил 1 и 1 и го помни в `n`.
    const l0 = procetiList(closerList(), "closer", HORA, DNES);
    const g0 = l0.redove.find((x) => x.chovekKey === GEORGE)!;
    const kS = l0.kol.sreshti!;
    const kD = l0.kol.dojdoha!;
    const prezapisan: SheetListVhod = {
      ...closerList(),
      redove: closerList().redove.map((x) => (x.red === g0.red ? { ...x, v: x.v.map((c, i) => (i === kS || i === kD ? 1 : c)), d: x.d.map((c, i) => (i === kS || i === kD ? "1" : c)) } : x)),
    };
    const k = kluch("closer", DNES, GEORGE);
    const base = new Map<string, SheetSastoyanie>([[k, { vid: "closer", den: DNES, chovekKey: GEORGE, red: g0.red, ime: "George Mandazhiev", sheetHash: "стар", h: {}, c: {}, n: { sreshti: hesh(1), dojdoha: hesh(1) }, chisla: { sreshti: 3, dojdoha: 2, zatvoreni: 0 } }]]);
    const p1 = pusni({ vid: "closer", vhod: prezapisan, zapisi: [], base, poDni: poDni11, dnes: DNES });
    const vrashta = p1.plan.plan.kletki.filter((x) => x.red === g0.red && (x.pole === "sreshti" || x.pole === "dojdoha")).map((x) => [x.pole, x.stoinost, x.staro]);
    expect(vrashta).toEqual([
      ["sreshti", 3, "1"],
      ["dojdoha", 2, "1"],
    ]);
    // второто пускане: числата на човека стоят, бутоните (1 и 1) не ги пипат повече
    const p2 = pusni({ vid: "closer", vhod: primeni(prezapisan, p1.plan.plan), zapisi: p1.zapisi, base: p1.base, poDni: poDni11, dnes: DNES });
    expect(p2.plan.plan.kletki.filter((x) => x.red === g0.red && (x.pole === "sreshti" || x.pole === "dojdoha"))).toEqual([]);
    expect(p2.base.get(k)!.chisla).toMatchObject({ sreshti: 3, dojdoha: 2 });
  });

  it("клетка, в която още стои написаното от синхрона и човекът нищо не е писал, следва бутоните", () => {
    const l0 = procetiList(closerList(), "closer", HORA, DNES);
    const g0 = l0.redove.find((x) => x.chovekKey === GEORGE)!;
    const p1 = pusni({ vid: "closer", vhod: closerList(), zapisi: [], base: new Map(), poDni: poDni11, dnes: DNES });
    const sled = primeni(closerList(), p1.plan.plan); // DQ = 1, написано от синхрона
    const poDniNov = [{ den: DNES, avto: avtoDen([], [[GEORGE, { sreshti: 1, dojdoha: 1, dq: 0, kachestveni: 1 }]]) }];
    const p2 = pusni({ vid: "closer", vhod: sled, zapisi: p1.zapisi, base: p1.base, poDni: poDniNov, dnes: DNES });
    expect(p2.plan.plan.kletki.filter((x) => x.red === g0.red).map((x) => [x.pole, x.stoinost, x.staro])).toEqual([["dq", 0, "1"]]);
  });

  it("текст, който започва с =, + или -, се пише с апостроф (иначе Sheets го смята за формула)", () => {
    const crm: CrmRed[] = [{ vid: "closer", den: DNES, chovekKey: TEO, ime: "Teodor Stoev", chisla: { sreshti: 4, dojdoha: 2, zatvoreni: 0, dq: 0 }, poleta: { objections: "=скъпо", struggles: "-нямам време" } }];
    const l = procetiList(closerList(), "closer", HORA, DNES);
    const p = planZaLista(l, crm, new Map(), POPRAVI);
    expect(p.plan.kletki.filter((k) => k.pole === "objections" || k.pole === "struggles").map((k) => k.stoinost)).toEqual(["'=скъпо", "'-нямам време"]);
  });
});

// ── Дневникът в CRM-а ───────────────────────────────────────────────────────

describe("„⚠️ в таблицата“ в Дневника", () => {
  it("само числата, които се различават от бутоните", () => {
    expect(razlikiSTablicata("closer", { ...NULA_CLOSER, sreshti: 1, dojdoha: 1 }, { sreshti: 3, dojdoha: 1, zatvoreni: 0 })).toEqual({ sreshti: 3 });
    expect(razlikiSTablicata("closer", NULA_CLOSER, { sreshti: 0 })).toBe(null);
    expect(razlikiSTablicata("setter", NULA_SETTER, null)).toBe(null);
  });

  it("ред в Дневника и без работа в CRM-а, ако в таблицата пише друго (бутоните не са натиснати)", () => {
    const poDni = [{ den: DNES, avto: avtoDen([], []) }];
    const tablica = new Map([[`${DNES}|closer|${GEORGE}`, { sreshti: 3, dojdoha: 2 }]]);
    const r = dnevnikRedove(poDni, [], HORA, { kind: "owner", key: "ivailo" }, () => true, tablica);
    expect(r.closeri.map((x) => [x.chovek.key, x.tablica])).toEqual([[GEORGE, { sreshti: 3, dojdoha: 2 }]]);
    expect(dnevnikRedove(poDni, [], HORA, { kind: "owner", key: "ivailo" }, () => true).closeri).toEqual([]);
  });

  it("началото на таблицата е 11.12.2026", () => {
    expect(SHEET_START).toBe("2026-12-11");
  });
});

describe("🤝 в преговори (16.12.2026) в таблицата на Рей", () => {
  it("влиза в „Showed up“, не в „DQ's“", () => {
    // Теодор: 2 срещи, и двете дошли — едната в преговори (klasa „provedeni“, без DQ), другата DQ.
    const avto = closerAvto({ provedeni: 2, neDoshli: 0, bezIzhod: 0, dq: 1, sdelki: 0, stoinost: null });
    const poDni = [{ den: "2026-12-14", avto: avtoDen([], [[TEO, avto]]) }];
    const r = crmRedove({ poDni, zapisi: [], hora: HORA, dnes: "2026-12-16", imena: IMENA });
    const red = redZaRey(r.closer[0], "Teodor Stoev");
    expect(red).toMatchObject({ "Calls Booked": 2, "Showed up": 2, "DQ's": 1 });
    expect(avto.kachestveni).toBe(1);
  });
});
