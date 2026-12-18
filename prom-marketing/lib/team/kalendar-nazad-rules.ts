/**
 * „🗂 История на срещите“ в „📅 Календар“ (15.12.2026, Ивайло: „искам календара да виждам
 * назад какво се случва“) — периодът от адреса: ?sedmica=YYYY-MM-DD (седмицата, в която е
 * денят, пон–нед) или ?mesec=YYYY-MM. Назад — до седмицата/месеца на първата среща в базата;
 * напред — до днешната седмица/месец (предстоящите са в „📅 Предстоящи срещи“). Чисто, без база.
 */

export type PeriodVid = "sedmica" | "mesec";

export interface Period {
  vid: PeriodVid;
  /** първият ден (YYYY-MM-DD, София) */
  ot: string;
  /** денят след последния (изключен) */
  doIzkl: string;
  label: string;
  /** параметрите за ← и → (null — няма накъде) */
  prev: string | null;
  next: string | null;
  /** другият изглед за същото време: седмица → месеца ѝ; месец → първата му седмица */
  smeni: string;
  /** днешният период ли е */
  tekusht: boolean;
}

const DEN = /^\d{4}-\d{2}-\d{2}$/;
const MES = /^\d{4}-\d{2}$/;

function d(key: string): Date {
  return new Date(`${key}T12:00:00Z`);
}
function key(x: Date): string {
  return x.toISOString().slice(0, 10);
}

/** Плюс/минус дни към YYYY-MM-DD. */
export function plusDni(k: string, n: number): string {
  const x = d(k);
  x.setUTCDate(x.getUTCDate() + n);
  return key(x);
}

/** Понеделникът на седмицата, в която е денят. */
export function ponedelnik(k: string): string {
  const x = d(k);
  return plusDni(k, -((x.getUTCDay() + 6) % 7));
}

/** Първо число на месеца (YYYY-MM-01) и следващият месец. */
export function parvoChislo(k: string): string {
  return `${k.slice(0, 7)}-01`;
}
export function sledvashtMesec(parvo: string): string {
  const x = d(parvo);
  x.setUTCMonth(x.getUTCMonth() + 1, 1);
  return key(x);
}
export function predishenMesec(parvo: string): string {
  const x = d(parvo);
  x.setUTCMonth(x.getUTCMonth() - 1, 1);
  return key(x);
}

function validenDen(k: string): boolean {
  return DEN.test(k) && !Number.isNaN(d(k).getTime()) && key(d(k)) === k;
}

const MESECI = ["януари", "февруари", "март", "април", "май", "юни", "юли", "август", "септември", "октомври", "ноември", "декември"];

function etiketSedmica(pon: string): string {
  const nedelya = plusDni(pon, 6);
  const [y1, m1, d1] = pon.split("-").map(Number);
  const [y2, m2, d2] = nedelya.split("-").map(Number);
  if (m1 === m2) return `${d1}–${d2} ${MESECI[m2 - 1]} ${y2}`;
  return `${d1} ${MESECI[m1 - 1]}${y1 !== y2 ? ` ${y1}` : ""} – ${d2} ${MESECI[m2 - 1]} ${y2}`;
}

function etiketMesec(parvo: string): string {
  const [y, m] = parvo.split("-").map(Number);
  return `${MESECI[m - 1]} ${y}`;
}

/**
 * Периодът от адреса. Без параметър — днешната седмица. `parva` — денят (София) на първата
 * среща в базата; null — няма срещи, назад не се ходи. `doSedmica` — най-късният понеделник,
 * до който се ходи напред (18.12.2026: календарът ходи и напред); без него — днешната седмица.
 */
export function periodOt(sp: { sedmica?: string | null; mesec?: string | null }, dnes: string, parva: string | null, doSedmica?: string | null): Period {
  const tekushtaSedmica = ponedelnik(dnes);
  const kraina = doSedmica && validenDen(doSedmica) && ponedelnik(doSedmica) > tekushtaSedmica ? ponedelnik(doSedmica) : tekushtaSedmica;
  const tekushtMesec = parvoChislo(dnes);
  const mesec = (sp.mesec ?? "").trim();
  if (MES.test(mesec) && validenDen(`${mesec}-01`)) {
    let ot = `${mesec}-01`;
    if (ot > tekushtMesec) ot = tekushtMesec;
    if (parva && ot < parvoChislo(parva)) ot = parvoChislo(parva);
    const prevM = predishenMesec(ot);
    const nextM = sledvashtMesec(ot);
    return {
      vid: "mesec",
      ot,
      doIzkl: nextM,
      label: etiketMesec(ot),
      prev: parva && prevM >= parvoChislo(parva) ? `mesec=${prevM.slice(0, 7)}` : null,
      next: nextM <= tekushtMesec ? `mesec=${nextM.slice(0, 7)}` : null,
      smeni: `sedmica=${ponedelnik(ot)}`,
      tekusht: ot === tekushtMesec,
    };
  }
  const raw = (sp.sedmica ?? "").trim();
  let ot = validenDen(raw) ? ponedelnik(raw) : tekushtaSedmica;
  if (ot > kraina) ot = kraina;
  if (parva && ot < ponedelnik(parva)) ot = ponedelnik(parva);
  const prevS = plusDni(ot, -7);
  const nextS = plusDni(ot, 7);
  return {
    vid: "sedmica",
    ot,
    doIzkl: nextS,
    label: etiketSedmica(ot),
    prev: parva && prevS >= ponedelnik(parva) ? `sedmica=${prevS}` : null,
    next: nextS <= kraina ? `sedmica=${nextS}` : null,
    smeni: `mesec=${ot.slice(0, 7)}`,
    tekusht: ot === tekushtaSedmica,
  };
}

/** Адресът на календара с периода, без да губи филтрите ?v, ?c, ?g. `kotva` — къде да скочи страницата. */
export function kalendarHref(filtri: { v?: string | null; c?: string | null; g?: string | null; bk?: string | null }, period: string | null, kotva = "istoria"): string {
  const p = new URLSearchParams();
  for (const k of ["v", "c", "g", "bk"] as const) {
    const v = filtri[k];
    if (v) p.set(k, v);
  }
  if (period) {
    const [k, v] = period.split("=");
    if (k && v) p.set(k, v);
  }
  const s = p.toString();
  return `/ekip/kalendar${s ? `?${s}` : ""}${kotva ? `#${kotva}` : ""}`;
}

/**
 * Прозорецът на календарните мрежи („🟢 Свободни часове“ и „🕒 Кой кога е на линия“) —
 * 18.12.2026, Ивайло: „да мога да връщаме календарите и назад и да виждам назад какво се е
 * случило“. Без ?sedmica — днес + 6 дни (за записване); с ?sedmica — тази седмица пон–нед,
 * назад до първата среща и напред до `doSedmica`. Същият ?sedmica води и „🗂 Историята“.
 */
export interface Prozorec {
  /** дните в мрежата (YYYY-MM-DD, София) */
  dni: string[];
  label: string;
  /** днес + 6 дни (без ?sedmica) */
  podrazbirane: boolean;
  /** първият ден на прозореца */
  ot: string;
  /** всички дни са минали — мрежата показва само какво се е случило */
  minal: boolean;
  prev: string | null;
  next: string | null;
}

export function kalendarProzorec(sp: { sedmica?: string | null; mesec?: string | null }, dnes: string, parva: string | null, doSedmica: string): Prozorec {
  const tekushtaSedmica = ponedelnik(dnes);
  const kraina = validenDen(doSedmica) && ponedelnik(doSedmica) > tekushtaSedmica ? ponedelnik(doSedmica) : tekushtaSedmica;
  const sedemOt = (ot: string) => Array.from({ length: 7 }, (_, i) => plusDni(ot, i));
  const raw = (sp.sedmica ?? "").trim();
  if (validenDen(raw)) {
    const p = periodOt({ sedmica: raw }, dnes, parva, kraina);
    const dni = sedemOt(p.ot);
    return { dni, label: p.label, podrazbirane: false, ot: p.ot, minal: dni[6] < dnes, prev: p.prev, next: p.next };
  }
  // Първото „←“ от днешния изглед показва цялата тази седмица (минал понеделник–днес е вътре);
  // в понеделник тази седмица е същото като днешния изглед, затова скача на миналата.
  const nazad = dnes === tekushtaSedmica ? plusDni(tekushtaSedmica, -7) : tekushtaSedmica;
  const naprej = plusDni(tekushtaSedmica, 7);
  return {
    dni: sedemOt(dnes),
    label: "следващите 7 дни",
    podrazbirane: true,
    ot: dnes,
    minal: false,
    prev: parva && nazad >= ponedelnik(parva) ? `sedmica=${nazad}` : null,
    next: naprej <= kraina ? `sedmica=${naprej}` : null,
  };
}

export interface IstoriaBroi {
  vsichki: number;
  doshli: number;
  neDoshli: number;
  otmeneni: number;
  bezIzhod: number;
  predstoyat: number;
}

/** Колко срещи и с какъв изход — за реда над списъка. */
export function broiPoIzhod(meetings: ReadonlyArray<{ status: string; at: string }>, now: Date): IstoriaBroi {
  const b: IstoriaBroi = { vsichki: meetings.length, doshli: 0, neDoshli: 0, otmeneni: 0, bezIzhod: 0, predstoyat: 0 };
  const t = now.getTime();
  for (const m of meetings) {
    if (m.status === "completed") b.doshli++;
    else if (m.status === "no_show") b.neDoshli++;
    else if (m.status === "cancelled" || m.status === "rejected") b.otmeneni++;
    else if (new Date(m.at).getTime() > t) b.predstoyat++;
    else b.bezIzhod++;
  }
  return b;
}
