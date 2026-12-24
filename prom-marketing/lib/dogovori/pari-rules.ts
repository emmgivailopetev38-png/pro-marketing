/**
 * Парите в договорите (24.12.2026). Смята се САМО в цели центове; евро с дробна част има
 * единствено на входа (формата, numeric от базата) и на изхода.
 */

const NBSP = "\u00a0";

/** „1 500,50“, 1500.5 → 150050. Повече от два знака след запетаята, минус или безсмислица → null. */
export function vCentove(v: unknown): number | null {
  if (typeof v === "number") {
    if (!Number.isFinite(v) || v < 0) return null;
    const c = Math.round(v * 100);
    return Math.abs(v * 100 - c) < 1e-4 && Number.isSafeInteger(c) ? c : null;
  }
  if (typeof v !== "string") return null;
  const m = /^(\d+)(?:[.,](\d{1,2}))?$/.exec(v.replace(/[\s\u00a0€]/g, ""));
  if (!m) return null;
  const c = Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0"));
  return Number.isSafeInteger(c) ? c : null;
}
export const otCentove = (c: number) => c / 100;

/** 150000 → „1 500,00 €“ (с неделими интервали). */
export function pariCenta(c: number): string {
  const cyalo = String(Math.floor(c / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
  return `${cyalo},${String(c % 100).padStart(2, "0")}${NBSP}€`;
}
/** Същото, но от евро: 1500 → „1 500,00 €“. */
export function pariDogovor(evro: number | string): string {
  const c = vCentove(evro);
  if (c === null) throw new Error(`Невалидна сума „${evro}“`);
  return pariCenta(c);
}

// ── ДДС ──────────────────────────────────────────────────────────────────────

/**
 * bg — цена без ДДС + 20 %; vklyuchen — крайна цена на потребител с ДДС вътре;
 * obratno — фирма от ЕС с проверен ДДС номер; izvan — фирма извън ЕС, без български ДДС.
 */
export type DdsRezhim = "bg" | "vklyuchen" | "obratno" | "izvan";

export interface Suma {
  neto: number;
  dds: number;
  kraina: number;
}

/** От цена без ДДС (в центове). */
export function otNeto(neto: number, rezhim: DdsRezhim, procent: number): Suma {
  const dds = rezhim === "obratno" || rezhim === "izvan" ? 0 : Math.round((neto * procent) / 100);
  return { neto, dds, kraina: neto + dds };
}
/** От крайна цена с включен ДДС (в центове). */
export function otKraina(kraina: number, procent: number): Suma {
  const neto = Math.round((kraina * 100) / (100 + procent));
  return { neto, dds: kraina - neto, kraina };
}

// ── Вноски ───────────────────────────────────────────────────────────────────

/** Равни части; излишните центове отиват в последната. Сборът винаги е точно цялото. */
export function razdeli(obshto: number, na: number): number[] {
  const chast = Math.floor(obshto / na);
  return Array.from({ length: na }, (_, i) => (i === na - 1 ? obshto - chast * (na - 1) : chast));
}

/** Разделя и трите суми така, че всяка колона се събира до цент и всеки ред е без ДДС + ДДС = общо. */
export function razdeliSuma(s: Suma, na: number): Suma[] {
  const neto = razdeli(s.neto, na);
  // всеки ред е отделна фактура: ДДС е закръгленият процент от неговата основа, последният взима остатъка
  const po = neto.slice(0, -1).map((n) => (s.neto ? Math.round((n * s.dds) / s.neto) : 0));
  const dds = [...po, s.dds - po.reduce((a, b) => a + b, 0)];
  return neto.map((n, i) => ({ neto: n, dds: dds[i], kraina: n + dds[i] }));
}

export const SHEMI = {
  avans_50_50: { etiket: "50 % аванс и 50 % при приемането", vnoski: 2 },
  predvaritelno: { etiket: "100 % предварително", vnoski: 1 },
  tri_vnoski: { etiket: "3 равни вноски: при подписването, след средния етап, при приемането", vnoski: 3 },
} as const;
export type Shema = keyof typeof SHEMI;
export const eShema = (v: unknown): v is Shema => typeof v === "string" && Object.hasOwn(SHEMI, v);

/** Пропорционално по дни: какво се дължи за изминалите дни и какво се връща. */
export function proporcionalno(platenoCenta: number, cenaCenta: number, izminali: number, obshto: number): { dalzhimo: number; vrashta: number } {
  if (!(obshto > 0)) throw new Error("Няма срок, по който да се сметне");
  const dni = Math.min(Math.max(0, izminali), obshto);
  const dalzhimo = Math.round((cenaCenta * dni) / obshto);
  return { dalzhimo, vrashta: Math.max(0, platenoCenta - dalzhimo) };
}

// ── Словом ───────────────────────────────────────────────────────────────────

type Rod = "m" | "zh" | "s";
const EDINICI = ["", "", "", "три", "четири", "пет", "шест", "седем", "осем", "девет"];
const NAD10 = ["десет", "единадесет", "дванадесет", "тринадесет", "четиринадесет", "петнадесет", "шестнадесет", "седемнадесет", "осемнадесет", "деветнадесет"];
const DESETICI = ["", "", "двадесет", "тридесет", "четиридесет", "петдесет", "шестдесет", "седемдесет", "осемдесет", "деветдесет"];
const STOTICI = ["", "сто", "двеста", "триста", "четиристотин", "петстотин", "шестстотин", "седемстотин", "осемстотин", "деветстотин"];

function edinica(n: number, rod: Rod): string {
  if (n === 1) return rod === "m" ? "един" : rod === "zh" ? "една" : "едно";
  if (n === 2) return rod === "m" ? "два" : "две";
  return EDINICI[n];
}

/** 1–999 като отделни думи, без „и“. */
function chasti(n: number, rod: Rod): string[] {
  const r: string[] = [];
  if (n >= 100) r.push(STOTICI[Math.floor(n / 100)]);
  const o = n % 100;
  if (o >= 10 && o < 20) r.push(NAD10[o - 10]);
  else {
    if (o >= 20) r.push(DESETICI[Math.floor(o / 10)]);
    if (o % 10) r.push(edinica(o % 10, rod));
  }
  return r;
}
const sI = (d: string[]) => (d.length > 1 ? `${d.slice(0, -1).join(" ")} и ${d[d.length - 1]}` : (d[0] ?? ""));

/** Цяло число словом, до 999 999 999. „И“ стои само пред последната дума-число. */
export function chisloDumi(n: number, rod: Rod = "s"): string {
  if (!Number.isInteger(n) || n < 0 || n > 999_999_999) throw new Error(`Не може словом: ${n}`);
  if (n === 0) return "нула";
  const mil = Math.floor(n / 1_000_000);
  const hil = Math.floor(n / 1000) % 1000;
  const ed = n % 1000;
  const grupi: { tekst: string; edna: boolean }[] = [];
  if (mil) grupi.push({ tekst: mil === 1 ? "един милион" : `${sI(chasti(mil, "m"))} милиона`, edna: chasti(mil, "m").length === 1 });
  if (hil) grupi.push({ tekst: hil === 1 ? "хиляда" : `${sI(chasti(hil, "zh"))} хиляди`, edna: chasti(hil, "zh").length === 1 });
  if (ed) grupi.push({ tekst: sI(chasti(ed, rod)), edna: chasti(ed, rod).length === 1 });
  return grupi.map((g, i) => (i === 0 ? g.tekst : i === grupi.length - 1 && g.edna ? `и ${g.tekst}` : g.tekst)).join(" ");
}

/** 1234567 цента → „дванадесет хиляди триста четиридесет и пет евро и шестдесет и седем цента“. */
export function sDumiCenta(c: number): string {
  const evro = Math.floor(c / 100);
  const cent = c % 100;
  const e = `${chisloDumi(evro)} евро`;
  return cent ? `${e} и ${chisloDumi(cent, "m")} ${cent === 1 ? "цент" : "цента"}` : e;
}
/** Сумата словом от евро: 1500 → „хиляда и петстотин евро“. */
export function sDumi(evro: number | string): string {
  const c = vCentove(evro);
  if (c === null) throw new Error(`Невалидна сума „${evro}“`);
  return sDumiCenta(c);
}
