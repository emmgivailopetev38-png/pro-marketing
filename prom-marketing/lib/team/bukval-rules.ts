/**
 * „👤 Букна“ на ниво лийд — завинаги (18.12.2026, Сезер, гласово във Viber: „Когато
 * Жорката има втори или някой друг разговор с мой лийд, който аз съм букнал, не излиза,
 * че аз съм го букнал… тези, които аз съм ги букнал, да са завинаги, че аз съм ги букнал.“).
 *
 * Букналият лийда = човекът от екипа, записал НАЙ-РАННАТА среща на същия човек (същият
 * истински имейл или същият телефон — последните 9 цифри). Първата е „Сам“ / Ели /
 * Ивайло / „❔ екипът“ → букнал от екипа няма и нищо не се наследява. Отменените и
 * преместените срещи също броят — те са история.
 *
 * Само за ПОКАЗВАНЕ и за филтрите „👤 Букнати от мен“ / „кой е букнал“. ЧИСЛАТА
 * (napredak, po-dni, таблото, комисионните, EOD) броят по кой е записал самата среща.
 *
 * Чисти правила, без база — за тестовете. Четенето е в bukval.ts.
 */
import { last9, realEmail } from "./sreshti-zastapvane";
import type { Buker } from "./sreshti-filtar-rules";

export interface SreshtaZaBukval {
  id: string;
  /** scheduled_at */
  at: string;
  email: string | null;
  phone: string | null;
  /** кой е записал самата среща (bukerNaSreshta) */
  buker: Buker;
  /** преместена (raw_payload.moved_to): броят е за „кой е първи“, но не и за поредния номер */
  moved?: boolean;
}

/** Ключовете на човека: „e:<имейл>“ (само истински) и „p:<последните 9 цифри>“. */
export function kluchoveNaChovek(email: string | null | undefined, phone: string | null | undefined): string[] {
  const out: string[] = [];
  const e = realEmail(email);
  if (e) out.push(`e:${e}`);
  const p = last9(phone);
  // Пълнеж („000000000“, „111111111“) не свързва различни хора в един лийд (Fable, 18.12.2026).
  if (p && !/^(\d)\1{8}$/.test(p)) out.push(`p:${p}`);
  return out;
}


/**
 * Групите „един човек“: id на срещата → срещите на същия човек, подредени по часа (после
 * по id). Свързват се по имейл ИЛИ телефон — и през общ ключ (първата с имейл, втората с
 * имейла и телефона, третата само с телефона са един човек).
 */
export function grupiPoChovek(rows: readonly SreshtaZaBukval[]): Map<string, SreshtaZaBukval[]> {
  const parent = rows.map((_, i) => i);
  const root = (i: number): number => {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  };
  const poKluch = new Map<string, number>();
  rows.forEach((r, i) => {
    for (const k of kluchoveNaChovek(r.email, r.phone)) {
      const j = poKluch.get(k);
      if (j === undefined) poKluch.set(k, i);
      else {
        const a = root(i);
        const b = root(j);
        if (a !== b) parent[a] = b;
      }
    }
  });
  const poGrupa = new Map<number, SreshtaZaBukval[]>();
  rows.forEach((r, i) => {
    const g = root(i);
    poGrupa.set(g, [...(poGrupa.get(g) ?? []), r]);
  });
  const out = new Map<string, SreshtaZaBukval[]>();
  for (const list of poGrupa.values()) {
    const sorted = [...list].sort((a, b) => Date.parse(a.at) - Date.parse(b.at) || a.id.localeCompare(b.id));
    for (const r of sorted) out.set(r.id, sorted);
  }
  return out;
}

export interface BukvalInfo {
  /** букналият лийда (човек от екипа) или null — първата среща не е на човек от екипа */
  liid: Buker | null;
  /** коя поред е срещата на същия човек (1, 2, 3 …) */
  poredna: number;
}

/** За всяка среща: букналият лийда и коя поред е. */
export function bukvalNaLiidove(rows: readonly SreshtaZaBukval[]): Map<string, BukvalInfo> {
  const grupi = grupiPoChovek(rows);
  const out = new Map<string, BukvalInfo>();
  for (const r of rows) {
    const list = grupi.get(r.id) ?? [r];
    const parva = list[0];
    // Поредният номер — без преместените (списъците ги крият): след едно преместване следващата е 2-рата, не 3-тата.
    const vidimi = list.filter((x) => !x.moved || x === r);
    out.set(r.id, { liid: parva.buker.vid === "chovek" ? parva.buker : null, poredna: vidimi.indexOf(r) + 1 });
  }
  return out;
}

/** 1-вата, 2-рата, 3-тата, 7-мата … */
export function poredenSufiks(n: number): string {
  if (n === 1) return "-вата";
  if (n === 2) return "-рата";
  if (n === 7 || n === 8) return "-мата";
  return "-тата";
}

/** „записа 2-рата среща: Джордж“ */
export function zapisaPorednaEtiket(n: number | null | undefined, ime: string): string {
  return n && n > 1 ? `записа ${n}${poredenSufiks(n)} среща: ${ime}` : `записа срещата: ${ime}`;
}

/**
 * Букналият лийда, само когато е различен от записалия тази среща — тогава срещата
 * показва „👤 Букна: Сезер“ и до него „записа 2-рата среща: Джордж“. Същият човек → null.
 */
export function drugBukval(own: Buker, liid: Buker | null | undefined): Buker | null {
  return liid && liid.param !== own.param ? liid : null;
}

/** Срещата е „на мен“ по букнал: аз съм записал нея или аз съм букнал лийда. */
export function bukvalOtMen(r: { bukerParam?: string | null; bukvalParam?: string | null }, moi: string): boolean {
  return (!!r.bukerParam && r.bukerParam === moi) || (!!r.bukvalParam && r.bukvalParam === moi);
}

/**
 * Редът на срещата, когато лийдът е букнат от друг: „👤 Букна: Сезер · записа 2-рата среща: Джордж“.
 * `bukval` — букналият лийда (само ако е различен от записалия); null → null (показва се старото „записа …“).
 */
export function bukvalRed(bukval: string | null | undefined, poredna: number | null | undefined, zapisal: string | null | undefined): string | null {
  if (!bukval) return null;
  return zapisal ? `👤 Букна: ${bukval} · ${zapisaPorednaEtiket(poredna, zapisal)}` : `👤 Букна: ${bukval}`;
}
