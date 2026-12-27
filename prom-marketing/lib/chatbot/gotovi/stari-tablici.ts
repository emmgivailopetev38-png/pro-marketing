/* ---------------------------------------------------------------------------
   Старите изречения от baza.test.ts като данни. Внася се САМО от тестове.

   Новите намерения не бива да крадат изречение, което вече си има собственик. Таблиците
   стоят в тестов файл, който не се пипа, затова се четат като текст: парчето с таблиците
   се превежда до обикновен JavaScript и се изпълнява.
--------------------------------------------------------------------------- */

import { readFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";
import { SAIT_TEL_DISPLAY } from "@/lib/site/kontakt";
import { CHAT_IMEIL } from "./nashi";
import { klasirai, type Podgotveno } from "./razpoznai";
import { skelet } from "./skelet";
import { KLUCH_NERAZBRAN } from "./tipove";

type Dvoiki = [string, string | string[]][];

interface Surovi {
  DNEVNIK: Dvoiki;
  PO_NAMERENIE: Record<string, string[]>;
  PROBA: Dvoiki;
  PROVERKA: Dvoiki;
  NE_E: [string, string][];
  VSE_PAK: [string, string][];
  IZVAN: string[];
  VTORA: Dvoiki;
}

export interface StariTablici {
  /** [изречение, ключ] от PO_NAMERENIE. */
  po: [string, string][];
  /** Всичко с положително очакване, без повторения: DNEVNIK, PROBA, PROVERKA, VTORA, PO_NAMERENIE и IZVAN („nerazbran“). */
  ochakvano: [string, string[]][];
  /** [изречение, ключът, който не бива да излезе] */
  neE: [string, string][];
  vsePak: [string, string][];
  izvan: string[];
}

const IMENA = ["DNEVNIK", "PO_NAMERENIE", "PROBA", "PROVERKA", "NE_E", "VSE_PAK", "IZVAN", "VTORA"] as const;
const NACHALO_NA_TABLICITE = "const X = KLUCH_NERAZBRAN;";
const KRAY_NA_TABLICITE = "const TABLICA";

/** Внесеното в baza.test.ts, което таблиците ползват вътре в изреченията. */
const VNESENO = { KLUCH_NERAZBRAN, CHAT_IMEIL, SAIT_TEL_DISPLAY };

let gotovo: Surovi | null = null;

function surovi(): Surovi {
  if (gotovo) return gotovo;
  const fayl = readFileSync(path.join(process.cwd(), "lib/chatbot/gotovi/baza.test.ts"), "utf8");
  const ot = fayl.indexOf(NACHALO_NA_TABLICITE);
  const kray = fayl.indexOf(KRAY_NA_TABLICITE, ot);
  if (ot < 0 || kray < 0) throw new Error("baza.test.ts: не намирам таблиците");
  const parche = fayl.slice(ot, kray);
  // редовете, които новите файлове добавят през PROVERKA_<ИМЕ>, не са стари: тук са празни
  const dopalneni = [...new Set(parche.match(/\bPROVERKA_[A-Z0-9_]+/g) ?? [])];
  const js = ts.transpileModule(parche, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
  const vadi = new Function(...Object.keys(VNESENO), ...dopalneni, `${js}\nreturn { ${IMENA.join(", ")} };`);
  gotovo = vadi(...Object.values(VNESENO), ...dopalneni.map(() => ({ po: [], proverka: [], neE: [], izvan: [] }))) as Surovi;
  return gotovo;
}

const poNamerenie = (s: Surovi): [string, string][] => Object.entries(s.PO_NAMERENIE).flatMap(([k, red]) => red.map((t): [string, string] => [t, k]));

/** Чете lib/chatbot/gotovi/baza.test.ts като текст и вади таблиците. Файлът не се пипа. */
export function stariTablici(): StariTablici {
  const s = surovi();
  const po = poNamerenie(s);
  const izvan = s.IZVAN.map((t): [string, string] => [t, KLUCH_NERAZBRAN]);
  const ochakvano = new Map<string, string[]>();
  for (const [t, k] of [...s.DNEVNIK, ...s.PROBA, ...s.PROVERKA, ...s.VTORA, ...po, ...izvan]) ochakvano.set(t, Array.isArray(k) ? k : [k]);
  return { po, ochakvano: [...ochakvano], neE: s.NE_E, vsePak: s.VSE_PAK, izvan: s.IZVAN };
}

/**
 * Чие е изречението днес: победителят в класирането (и плах, под 1 точка) и старата таблица, в която е.
 * Таблицата се търси по скелет: „Работно време?“ и „rabotno vreme“ са едно и също изречение.
 */
export function zaetoOt(
  izrecheniya: string[],
  podgotveni: Podgotveno[],
): { tekst: string; pobeditel: string | null; tochki: number; vTablica: string | null }[] {
  const s = surovi();
  const vTablica = new Map<string, string>();
  for (const ime of IMENA) {
    const redove = ime === "PO_NAMERENIE" ? poNamerenie(s).map(([t]) => t) : ime === "IZVAN" ? s.IZVAN : s[ime].map(([t]) => t);
    for (const t of redove) if (!vTablica.has(skelet(t))) vTablica.set(skelet(t), ime);
  }
  return izrecheniya.map((tekst) => {
    const parvi = klasirai(tekst, podgotveni)[0];
    return { tekst, pobeditel: parvi?.p.n.kluch ?? null, tochki: parvi?.tochki ?? 0, vTablica: vTablica.get(skelet(tekst)) ?? null };
  });
}
