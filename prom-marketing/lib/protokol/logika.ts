/**
 * Чистата логика на демото „Протоколи“ — без DOM, без мрежа. Ползва се и от
 * телефона (приложението, прегледът A4), и от сървъра (PDF маршрута), за да
 * излизат едни и същи текстове, отметки и един и същ SHA-256.
 */
import type { Firma, Obekt, VazelDanni } from "./firmi";
import {
  DVUSTRANEN_PROTOKOL,
  KOLONI,
  LEGENDA,
  MESECI,
  POZHAROGASITELNA,
  PRAVNO_OSNOVANIE,
  PROVERKI,
  VAZLI,
  VIDOVE,
  VID_INFO,
  type Kolona,
  type RedProverka,
  type StilKletka,
  type VazelVid,
  type VidObsluzhvane,
} from "./sadarzhanie";

/* ───────────────────────────── типове ───────────────────────────── */

export type StatusProverka = "ok" | "npr" | "zab";
export type StatusPodtochka = "ok" | "npr";

export type ZapisProverka = {
  status: StatusProverka | null;
  zabelezhka: string;
  /** Само за Д1.7 — асансьори / врати / … (по подразбиране „ok“). */
  podtochki?: Record<string, StatusPodtochka>;
};

export type ObektDanni = Omit<Obekt, "vazli">;

export type ProtokolSadarzhanie = {
  /** slug на фирмата-изпълнител (FIRMI) или „obshto“. */
  firma: string;
  nomer: number;
  /** Датата на обслужването, ГГГГ-ММ-ДД (Европа/София). */
  datum: string;
  vid: VidObsluzhvane;
  obekt: ObektDanni;
  proverki: Record<string, ZapisProverka>;
  pozharogasitelna: ZapisProverka;
  vazli: Record<VazelVid, VazelDanni>;
  sistemataRaboti: "normalno" | "neizpravnosti";
  zabelezhki: string;
  /** ГГГГ-ММ-ДД */
  sledvashto: string;
  /** JPEG data URL (≤ 1280 px) или null. */
  snimka: string | null;
  tehnik: { id: string; ime: string };
  /** Името на човека, който подписва за Възложителя. */
  podpisalVazlozhitel: string;
};

export type NachinPodpis = "ekran" | "telefon";

export type Odit = {
  /** SHA-256 (hex) на kanonichenTekst(sadarzhanie), сметнат преди подписа. */
  hash: string;
  ustroistvo: string;
  vazlozhitel: { vreme: string; nachin: NachinPodpis };
  izpalnitel: { vreme: string; avtomatichen: boolean };
};

export type ProtokolZapis = {
  versia: 1;
  sadarzhanie: ProtokolSadarzhanie;
  podpisVazlozhitel: string;
  podpisIzpalnitel: string;
  /** ISO — кога е създаден подписаният протокол. */
  sazdadenNa: string;
  odit: Odit;
};

/* ───────────────────────────── дати ───────────────────────────── */

export const ZONA = "Europe/Sofia";

type Chasti = { y: number; m: number; d: number; hh: number; mi: number; ss: number };

/** Часът и датата в София, независимо в коя зона върви кодът (Vercel е UTC). */
export function sofiaChasti(vreme: string | Date): Chasti {
  const t = typeof vreme === "string" ? new Date(vreme) : vreme;
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: ZONA,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(t);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? "0");
  return { y: get("year"), m: get("month"), d: get("day"), hh: get("hour") % 24, mi: get("minute"), ss: get("second") };
}

const dd = (n: number) => String(n).padStart(2, "0");

/** Днешната дата в София като ГГГГ-ММ-ДД. */
export function dnesSofia(sega: Date = new Date()): string {
  const c = sofiaChasti(sega);
  return `${c.y}-${dd(c.m)}-${dd(c.d)}`;
}

function razbieri(ymd: string): { y: number; m: number; d: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd ?? "");
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > dniVMeseca(y, mo)) return null;
  return { y, m: mo, d };
}

export function validnaData(ymd: string): boolean {
  return razbieri(ymd) !== null;
}

function dniVMeseca(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** „2026-12-07“ → „07.12.2026“ */
export function formatDatum(ymd: string): string {
  const p = razbieri(ymd);
  return p ? `${dd(p.d)}.${dd(p.m)}.${p.y}` : "";
}

/** ISO → „07.12.2026 в 14:32:10 ч.“ (София) */
export function formatDatumChas(iso: string): string {
  const c = sofiaChasti(iso);
  return `${dd(c.d)}.${dd(c.m)}.${c.y} в ${dd(c.hh)}:${dd(c.mi)}:${dd(c.ss)} ч.`;
}

/** ISO → „14:32“ (София) */
export function formatChas(iso: string): string {
  const c = sofiaChasti(iso);
  return `${dd(c.hh)}:${dd(c.mi)}`;
}

/** Добавя месеци; 31 януари + 1 месец = 28/29 февруари. */
export function dobaviMeseci(ymd: string, meseci: number): string {
  const p = razbieri(ymd);
  if (!p) return "";
  const obshto = p.y * 12 + (p.m - 1) + meseci;
  const y = Math.floor(obshto / 12);
  const m = (obshto % 12) + 1;
  const d = Math.min(p.d, dniVMeseca(y, m));
  return `${y}-${dd(m)}-${dd(d)}`;
}

/** 1М → +1 месец · 3М → +3 · ГО → +12 */
export function sledvashtoObsluzhvane(ymd: string, vid: VidObsluzhvane): string {
  return dobaviMeseci(ymd, VID_INFO[vid].meseci);
}

/** „2027-01-07“ → { mesec: „януари“, godina: „2027“ } */
export function mesecGodina(ymd: string): { mesec: string; godina: string } {
  const p = razbieri(ymd);
  return p ? { mesec: MESECI[p.m - 1], godina: String(p.y) } : { mesec: "", godina: "" };
}

/** Колко дни остават до датата (отрицателно = просрочено). */
export function dniDo(ymd: string, dnes: string): number {
  const a = razbieri(ymd);
  const b = razbieri(dnes);
  if (!a || !b) return 0;
  return Math.round((Date.UTC(a.y, a.m - 1, a.d) - Date.UTC(b.y, b.m - 1, b.d)) / 86_400_000);
}

/* ───────────────────────────── номер ───────────────────────────── */

/** 1 → „0001“ */
export function formatNomer(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(4, "0");
}

/** Следващият пореден номер на устройството (празно/повредено → 1). */
export function sledvashtNomer(posleden: unknown): number {
  const n = typeof posleden === "number" ? posleden : Number(posleden);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) + 1 : 1;
}

/* ───────────────────────────── проверки ───────────────────────────── */

/** Задължителна ли е проверката за този вид обслужване (удебелена в образеца). */
export function zadalzhitelna(red: Pick<RedProverka, "stil">, vid: VidObsluzhvane): boolean {
  return red.stil[vid] === "req";
}

/** Къде отива отметката: ✓/забележка → в колоната на вида, НПр → в НПр. */
export function markirovka(status: StatusProverka | null, vid: VidObsluzhvane): Record<Kolona, boolean> {
  const r: Record<Kolona, boolean> = { npr: false, "1M": false, "3M": false, GO: false };
  if (status === "npr") r.npr = true;
  else if (status === "ok" || status === "zab") r[vid] = true;
  return r;
}

export function prazenZapis(): ZapisProverka {
  return { status: null, zabelezhka: "" };
}

export function prazniProverki(): Record<string, ZapisProverka> {
  return Object.fromEntries(PROVERKI.map((r) => [r.id, prazenZapis()]));
}

function podtochkiOk(red: RedProverka): Record<string, StatusPodtochka> | undefined {
  return red.podtochki ? Object.fromEntries(red.podtochki.map((p) => [p.id, "ok" as const])) : undefined;
}

/**
 * „✅ Всичко е изправно“: всяка задължителна и още неотбелязана проверка → ✓.
 * Вече отбелязаното (НПр, забележка) не се пипа.
 */
export function vsichkoIzpravno(
  proverki: Record<string, ZapisProverka>,
  vid: VidObsluzhvane,
  pozharogasitelna: ZapisProverka | null
): { proverki: Record<string, ZapisProverka>; pozharogasitelna: ZapisProverka | null } {
  const novi: Record<string, ZapisProverka> = { ...proverki };
  for (const red of PROVERKI) {
    const z = novi[red.id] ?? prazenZapis();
    if (zadalzhitelna(red, vid) && z.status === null) {
      novi[red.id] = { ...z, status: "ok", podtochki: z.podtochki ?? podtochkiOk(red) };
    }
  }
  const pg = pozharogasitelna && pozharogasitelna.status === null ? { ...pozharogasitelna, status: "ok" as const } : pozharogasitelna;
  return { proverki: novi, pozharogasitelna: pg };
}

/** Задължителните редове без отметка (за бутона „Напред“). */
export function lipsvashtiProverki(
  proverki: Record<string, ZapisProverka>,
  vid: VidObsluzhvane,
  pozharogasitelna: ZapisProverka | null
): string[] {
  const lipsi = PROVERKI.filter((r) => zadalzhitelna(r, vid) && !proverki[r.id]?.status).map((r) => r.id);
  if (pozharogasitelna && !pozharogasitelna.status) lipsi.push(POZHAROGASITELNA.id);
  return lipsi;
}

export function broiZadalzhitelni(vid: VidObsluzhvane): number {
  return PROVERKI.filter((r) => zadalzhitelna(r, vid)).length;
}

/** Задължителните полета на обекта, които още са празни (етикетите за човека). */
export function lipsvashtiPoletaObekt(o: ObektDanni): string[] {
  const lipsi: string[] = [];
  if (!o.vazlozhitel.trim()) lipsi.push("Възложител");
  if (!o.ime.trim()) lipsi.push("Обект");
  if (!o.adres.trim()) lipsi.push("Адрес");
  if (!o.tsentrala.trim()) lipsi.push("Модел на централата");
  if (o.imaPozharogasitelna && !o.tsentralaPozharogasitelna.trim()) lipsi.push("Централа на пожарогасенето");
  return lipsi;
}

/* ───────────────────────────── SHA-256 ───────────────────────────── */

/** JSON с подредени ключове — едно и също съдържание дава един и същ текст. */
export function stabilenJson(x: unknown): string {
  if (x === null || typeof x !== "object") return JSON.stringify(x ?? null);
  if (Array.isArray(x)) return `[${x.map(stabilenJson).join(",")}]`;
  const o = x as Record<string, unknown>;
  const kluchove = Object.keys(o)
    .filter((k) => o[k] !== undefined)
    .sort();
  return `{${kluchove.map((k) => `${JSON.stringify(k)}:${stabilenJson(o[k])}`).join(",")}}`;
}

const tr = (s: unknown) => (typeof s === "string" ? s.trim() : "");

/**
 * Съдържанието на протокола, което се подписва — всичко без самите подписи и
 * одитната следа. Сметнато преди подписа, после пак на сървъра: ако нещо е
 * пипнато между двете, PDF не се прави.
 */
export function kanonichenTekst(s: ProtokolSadarzhanie): string {
  const zapis = (z: ZapisProverka | undefined, red?: RedProverka) => ({
    status: z?.status ?? null,
    zabelezhka: tr(z?.zabelezhka),
    podtochki:
      red?.podtochki && (z?.status === "ok" || z?.status === "zab")
        ? red.podtochki.map((p) => [p.id, z?.podtochki?.[p.id] ?? "ok"])
        : null,
  });
  return stabilenJson({
    v: 1,
    firma: tr(s.firma),
    nomer: s.nomer,
    datum: tr(s.datum),
    vid: s.vid,
    obekt: {
      id: tr(s.obekt.id),
      ime: tr(s.obekt.ime),
      vazlozhitel: tr(s.obekt.vazlozhitel),
      eik: tr(s.obekt.eik),
      adres: tr(s.obekt.adres),
      litseZaKontakt: tr(s.obekt.litseZaKontakt),
      telefon: tr(s.obekt.telefon),
      email: tr(s.obekt.email),
      dogovor: tr(s.obekt.dogovor),
      tsentrala: tr(s.obekt.tsentrala),
      imaPozharogasitelna: Boolean(s.obekt.imaPozharogasitelna),
      tsentralaPozharogasitelna: s.obekt.imaPozharogasitelna ? tr(s.obekt.tsentralaPozharogasitelna) : "",
    },
    proverki: PROVERKI.map((r) => [r.id, zapis(s.proverki[r.id], r)]),
    pozharogasitelna: s.obekt.imaPozharogasitelna ? zapis(s.pozharogasitelna) : null,
    vazli: VAZLI.map((v) => [
      v.id,
      { broi: Math.max(0, Math.floor(Number(s.vazli[v.id]?.broi) || 0)), marka: tr(s.vazli[v.id]?.marka), mesto: tr(s.vazli[v.id]?.mesto) },
    ]),
    sistemataRaboti: s.sistemataRaboti,
    zabelezhki: tr(s.zabelezhki),
    sledvashto: tr(s.sledvashto),
    snimka: s.snimka ?? null,
    tehnik: { id: tr(s.tehnik.id), ime: tr(s.tehnik.ime) },
    podpisalVazlozhitel: tr(s.podpisalVazlozhitel),
  });
}

const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01,
  0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc,
  0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
  0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08,
  0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

/**
 * SHA-256 на UTF-8 текст, на чист JS — резерва, ако браузърът няма SubtleCrypto
 * (страница по http). Резултатът е същият като на crypto.subtle и node:crypto.
 */
export function sha256Hex(tekst: string): string {
  const data = new TextEncoder().encode(tekst);
  const bitLen = data.length * 8;
  const padLen = ((data.length + 9 + 63) >> 6) << 6;
  const buf = new Uint8Array(padLen);
  buf.set(data);
  buf[data.length] = 0x80;
  const dv = new DataView(buf.buffer);
  dv.setUint32(padLen - 8, Math.floor(bitLen / 0x100000000));
  dv.setUint32(padLen - 4, bitLen >>> 0);
  const h = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
  const w = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));
  for (let off = 0; off < padLen; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, hh] = [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7]];
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (hh + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      hh = g;
      g = f;
      f = e;
      e = (d + t1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (t1 + t2) >>> 0;
    }
    h[0] = (h[0] + a) >>> 0;
    h[1] = (h[1] + b) >>> 0;
    h[2] = (h[2] + c) >>> 0;
    h[3] = (h[3] + d) >>> 0;
    h[4] = (h[4] + e) >>> 0;
    h[5] = (h[5] + f) >>> 0;
    h[6] = (h[6] + g) >>> 0;
    h[7] = (h[7] + hh) >>> 0;
  }
  return Array.from(h, (x) => x.toString(16).padStart(8, "0")).join("");
}

/* ───────────────────────────── устройство ───────────────────────────── */

/** Кратко устройство за одитната следа: „Chrome 131 · Android 14“. */
export function kratakUA(ua: string): string {
  const u = ua || "";
  let brauzar = "Браузър";
  let m: RegExpExecArray | null;
  if ((m = /EdgA?\/(\d+)/.exec(u))) brauzar = `Edge ${m[1]}`;
  else if ((m = /OPR\/(\d+)/.exec(u))) brauzar = `Opera ${m[1]}`;
  else if ((m = /SamsungBrowser\/(\d+)/.exec(u))) brauzar = `Samsung Internet ${m[1]}`;
  else if ((m = /(?:Firefox|FxiOS)\/(\d+)/.exec(u))) brauzar = `Firefox ${m[1]}`;
  else if ((m = /(?:Chrome|CriOS)\/(\d+)/.exec(u))) brauzar = `Chrome ${m[1]}`;
  else if ((m = /Version\/(\d+(?:\.\d+)?).*Safari/.exec(u))) brauzar = `Safari ${m[1]}`;

  let sistema = "";
  if ((m = /Android (\d+(?:\.\d+)?)/.exec(u))) sistema = `Android ${m[1]}`;
  else if ((m = /iPhone OS (\d+)(?:_(\d+))?/.exec(u))) sistema = `iOS ${m[1]}${m[2] ? `.${m[2]}` : ""}`;
  else if ((m = /iPad.*OS (\d+)(?:_(\d+))?/.exec(u))) sistema = `iPadOS ${m[1]}${m[2] ? `.${m[2]}` : ""}`;
  else if (/Windows NT/.test(u)) sistema = "Windows";
  else if (/Mac OS X/.test(u)) sistema = "macOS";
  else if (/Linux/.test(u)) sistema = "Linux";
  return sistema ? `${brauzar} · ${sistema}` : brauzar;
}

/* ───────────────────────────── имена на файлове ───────────────────────────── */

const LAT: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ж: "zh", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n",
  о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "ts", ч: "ch", ш: "sh", щ: "sht", ъ: "a", ь: "y",
  ю: "yu", я: "ya",
};

/** Обтекаема система за транслитерация (Закон за транслитерацията). */
export function translit(tekst: string): string {
  return Array.from(tekst)
    .map((ch) => {
      const malka = ch.toLowerCase();
      const l = LAT[malka];
      if (l === undefined) return ch;
      return ch === malka ? l : l.charAt(0).toUpperCase() + l.slice(1);
    })
    .join("");
}

/** „Protokol-0001-Administrativna-sgrada-primer.pdf“ */
export function imeNaFail(nomer: number, obekt: string): string {
  const chast = translit(obekt)
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
    .replace(/-+$/, "");
  return `Protokol-${formatNomer(nomer)}${chast ? `-${chast}` : ""}.pdf`;
}

/* ───────────────────────────── .ics напомняне ───────────────────────────── */

function icsTekst(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** Реже ред на 75 байта (UTF-8), без да цепи буква — RFC 5545 §3.1. */
export function icsSgani(red: string): string {
  const enc = new TextEncoder();
  const out: string[] = [];
  let tekusht = "";
  let bayta = 0;
  let limit = 75;
  for (const ch of Array.from(red)) {
    const b = enc.encode(ch).length;
    if (bayta + b > limit) {
      out.push(tekusht);
      tekusht = ch;
      bayta = b;
      limit = 74; // следващите редове започват с интервал
    } else {
      tekusht += ch;
      bayta += b;
    }
  }
  out.push(tekusht);
  return out.join("\r\n ");
}

function icsVreme(d: Date): string {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** Целодневно събитие на датата на следващото обслужване + напомняне ден по-рано в 9:00. */
export function izgradiIcs(p: {
  uid: string;
  data: string;
  zaglavie: string;
  mesto: string;
  opisanie: string;
  sega?: Date;
}): string {
  const den = p.data.replace(/-/g, "");
  const sledDen = dobaviDni(p.data, 1).replace(/-/g, "");
  const redove = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Protokoli//BG",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${p.uid}`,
    `DTSTAMP:${icsVreme(p.sega ?? new Date())}`,
    `DTSTART;VALUE=DATE:${den}`,
    `DTEND;VALUE=DATE:${sledDen}`,
    `SUMMARY:${icsTekst(p.zaglavie)}`,
    `LOCATION:${icsTekst(p.mesto)}`,
    `DESCRIPTION:${icsTekst(p.opisanie)}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "TRIGGER:-PT15H",
    `DESCRIPTION:${icsTekst(p.zaglavie)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return redove.map(icsSgani).join("\r\n") + "\r\n";
}

export function dobaviDni(ymd: string, dni: number): string {
  const p = razbieri(ymd);
  if (!p) return "";
  const t = new Date(Date.UTC(p.y, p.m - 1, p.d + dni));
  return `${t.getUTCFullYear()}-${dd(t.getUTCMonth() + 1)}-${dd(t.getUTCDate())}`;
}

/* ───────────────────────────── изгледът на документа ───────────────────────────── */

export type Segment = { t: string; b?: boolean };

/** „Проверка на **Ръчни**“ → [{t:"Проверка на "}, {t:"Ръчни", b:true}] */
export function razdeliUdebeleno(tekst: string): Segment[] {
  return tekst
    .split("**")
    .map((t, i) => ({ t, b: i % 2 === 1 }))
    .filter((s) => s.t.length > 0);
}

export function bezUdebeleno(tekst: string): string {
  return tekst.replace(/\*\*/g, "");
}

export type Kletka = { stil: StilKletka; otmetka: boolean };

export type IzgledRed = {
  id: string;
  kod: string;
  segmenti: Segment[];
  kletki: Record<Kolona, Kletka>;
  zabelezhka: string | null;
  /** Д1.7: винаги, както в образеца — „асансьори… / врати… / …“; „prazno“ = многоточие. */
  podtochki: { ime: string; status: StatusPodtochka | "prazno" }[] | null;
};

export type Izgled = {
  nomer: string;
  zaglavie: string;
  datum: string;
  vidove: { ime: string; kod: string; izbran: boolean }[];
  vavedenie: Segment[];
  legenda: string;
  sistema: { panel: string; redove: IzgledRed[] };
  pozharogasitelna: { ima: boolean; panel: string; red: IzgledRed };
  raboti: { normalno: boolean; zabelezhki: string[] };
  vazli: { n: string; ime: string; mesto: string; marka: string; broi: string }[];
  dvustranen: { otmetka: boolean; tekst: string };
  sledvashto: { mesec: string; godina: string; datum: string };
  vazlozhitel: { ime: string; podpis: string };
  izpalnitel: { ime: string; firma: string; telefon: string; podpis: string };
  snimka: string | null;
  odit: { zaglavie: string; redove: string[]; hash: string; pravno: string };
  firmaIme: string;
  /** Бланката горе на първата страница. */
  blanka: {
    kratko: string;
    ime: string;
    slogan: string;
    redove: string[];
    logo: Firma["logo"];
    tema: Firma["tema"];
    neutralna: boolean;
  };
  /** Долу на всяка страница. */
  kolontitul: string;
};

function izgledRed(
  id: string,
  kod: string,
  tekst: string,
  stil: Record<Kolona, StilKletka>,
  z: ZapisProverka | undefined,
  vid: VidObsluzhvane,
  red?: RedProverka
): IzgledRed {
  const status = z?.status ?? null;
  const m = markirovka(status, vid);
  const kletki = Object.fromEntries(KOLONI.map((k) => [k, { stil: stil[k], otmetka: m[k] }])) as Record<Kolona, Kletka>;
  const zab = status === "zab" ? tr(z?.zabelezhka) || "без описание" : null;
  const otmetnat = status === "ok" || status === "zab";
  const podtochki = red?.podtochki
    ? red.podtochki.map((p) => ({
        ime: p.ime,
        status: otmetnat ? ((z?.podtochki?.[p.id] ?? "ok") as StatusPodtochka) : ("prazno" as const),
      }))
    : null;
  return { id, kod, segmenti: razdeliUdebeleno(tekst), kletki, zabelezhka: zab, podtochki };
}

/** Всичко, което PDF-ът и прегледът A4 показват — изчислено на едно място. */
export function izgradiIzgled(z: ProtokolZapis, firma: Firma): Izgled {
  const s = z.sadarzhanie;
  const nomer = formatNomer(s.nomer);
  const obektTekst = [tr(s.obekt.ime), tr(s.obekt.adres)].filter(Boolean).join(", ");
  const vazl = [tr(s.obekt.vazlozhitel), tr(s.obekt.eik) ? `ЕИК ${tr(s.obekt.eik)}` : ""].filter(Boolean).join(", ");
  const dogovor = tr(s.obekt.dogovor);

  const vavedenie: Segment[] = [
    { t: `Днес ${formatDatum(s.datum)} г., на основание сключен договор${dogovor ? ` № ${dogovor}` : ""}, е извършено абонаментно обслужване на обект: ` },
    { t: obektTekst || "…", b: true },
    ...(vazl ? [{ t: ` (Възложител: ${vazl})` }] : []),
    { t: " от представители на фирма " },
    { t: firma.ime, b: true },
    { t: " на посочените по-долу системи:" },
  ];

  const redove = PROVERKI.map((r) => izgledRed(r.id, r.kod, r.tekst, r.stil, s.proverki[r.id], s.vid, r));

  const ima = Boolean(s.obekt.imaPozharogasitelna);
  const pgZapis: ZapisProverka = ima ? s.pozharogasitelna : { status: "npr", zabelezhka: "" };
  const pgRed = izgledRed(POZHAROGASITELNA.id, "", POZHAROGASITELNA.tekst, POZHAROGASITELNA.stil, pgZapis, s.vid);

  const zabelezhki: string[] = [];
  for (const r of PROVERKI) {
    const zp = s.proverki[r.id];
    if (zp?.status === "zab") zabelezhki.push(`${r.kod}: ${tr(zp.zabelezhka) || "без описание"}`);
  }
  if (ima && s.pozharogasitelna.status === "zab") {
    zabelezhki.push(`Пожарогасителна система: ${tr(s.pozharogasitelna.zabelezhka) || "без описание"}`);
  }
  for (const red of tr(s.zabelezhki).split(/\r?\n/)) if (red.trim()) zabelezhki.push(red.trim());

  const normalno = s.sistemataRaboti === "normalno";
  const sl = mesecGodina(s.sledvashto);

  const avto = z.odit.izpalnitel.avtomatichen;
  const odit = {
    zaglavie: "Одитна следа на подписите",
    redove: [
      `Протокол № ${nomer} · създаден на ${formatDatumChas(z.sazdadenNa)} (часова зона Europe/Sofia).`,
      `За Възложителя: ${tr(s.podpisalVazlozhitel)} · подписа на ${formatDatumChas(z.odit.vazlozhitel.vreme)} · ${
        z.odit.vazlozhitel.nachin === "telefon"
          ? "от собствения си телефон по личен линк (в демото: симулация)"
          : "с пръст на екрана на устройството на изпълнителя"
      }.`,
      `За Изпълнителя: ${tr(s.tehnik.ime)} · ${avto ? "подписът е положен автоматично" : "подписа"} на ${formatDatumChas(
        z.odit.izpalnitel.vreme
      )}${avto ? " (запазен еднократно на устройството)." : ""}`,
      `Устройство: ${z.odit.ustroistvo || "неизвестно"}.`,
      "SHA-256 на съдържанието, изчислен преди подписа:",
    ],
    hash: z.odit.hash,
    pravno: PRAVNO_OSNOVANIE,
  };

  return {
    nomer,
    zaglavie: `ПРОТОКОЛ ЗА АБОНАМЕНТНО ОБСЛУЖВАНЕ № ${nomer}`,
    datum: formatDatum(s.datum),
    vidove: VIDOVE.map((v) => ({ ime: VID_INFO[v].ime, kod: `(${VID_INFO[v].kodMalak})`, izbran: v === s.vid })),
    vavedenie,
    legenda: LEGENDA,
    sistema: { panel: tr(s.obekt.tsentrala), redove },
    pozharogasitelna: { ima, panel: ima ? tr(s.obekt.tsentralaPozharogasitelna) : "", red: pgRed },
    raboti: { normalno, zabelezhki },
    vazli: VAZLI.map((v, i) => {
      const d = s.vazli[v.id];
      const broi = Math.max(0, Math.floor(Number(d?.broi) || 0));
      return { n: `${i + 1}.`, ime: v.ime, mesto: tr(d?.mesto), marka: tr(d?.marka), broi: `${broi} бр.` };
    }),
    dvustranen: { otmetka: normalno, tekst: DVUSTRANEN_PROTOKOL },
    sledvashto: { mesec: sl.mesec, godina: sl.godina, datum: formatDatum(s.sledvashto) },
    vazlozhitel: { ime: tr(s.podpisalVazlozhitel), podpis: z.podpisVazlozhitel },
    izpalnitel: {
      ime: tr(s.tehnik.ime),
      firma: firma.ime,
      telefon: firma.tehnitsi.find((t) => t.id === s.tehnik.id)?.telefon ?? "",
      podpis: z.podpisIzpalnitel,
    },
    snimka: s.snimka,
    odit,
    firmaIme: firma.ime,
    blanka: izgradiBlanka(firma),
    kolontitul: [firma.ime, firma.personalizirana ? firma.grad : "", firma.telefon].filter(Boolean).join(" · "),
  };
}

/** Бланката: истинските данни на фирмата или неутрално място за тях. */
export function izgradiBlanka(firma: Firma): Izgled["blanka"] {
  const redove = [
    firma.adres,
    [firma.eik ? `ЕИК ${firma.eik}` : "", firma.dds ? `ДДС № ${firma.dds}` : ""].filter(Boolean).join(" · "),
    [firma.telefon ? `тел. ${firma.telefon}` : "", firma.email].filter(Boolean).join(" · "),
  ].filter(Boolean);
  return {
    kratko: firma.kratko,
    ime: firma.ime,
    slogan: firma.slogan,
    redove: redove.length ? redove : ["Тук стоят адресът, ЕИК, телефонът и имейлът на фирмата ви."],
    logo: firma.logo,
    tema: firma.tema,
    neutralna: !firma.personalizirana,
  };
}
