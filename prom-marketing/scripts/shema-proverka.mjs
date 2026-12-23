#!/usr/bin/env node
/**
 * Проверка „кодът чете ли колони, които ги няма в базата“ (23.12.2026).
 *
 * Защо: клиентът на Supabase не е типизиран и не хвърля грешка — заявка към несъществуваща
 * колона връща { error } и празни редове. Таблото на /admin четеше meta_leads.processed
 * (колона, която никога не е съществувала) и месеци наред показваше „обработени“.
 * tsc и тестовете не хващат това; хваща го само сверка на кода с живата схема.
 *
 * Скриптът НЕ пипа базата. Той вади от кода двойките (таблица, колона) и прави SQL, който
 * се пуска през Supabase (само четене от information_schema) и връща липсващите.
 *
 *   node scripts/shema-proverka.mjs dvoiki                 → JSON с двойките и броячи
 *   node scripts/shema-proverka.mjs sql [--kesh f.json]     → SQL на парчета (разделител -- ПАРЧЕ)
 *                                                            с --kesh: само двойките, които не са в кеша
 *   node scripts/shema-proverka.mjs potvardi --kesh f.json  → записва сегашните двойки като проверени
 *   node scripts/shema-proverka.mjs kade <таблица> <колона> → файл:ред, където се ползва
 *
 * Коренът е текущата папка (prom-marketing) или --koren <път>.
 */
import { readFileSync, readdirSync, statSync, writeFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, relative, dirname, resolve } from "node:path";

export const PAPKI = ["app", "lib", "components"];
export const FAILOVE = ["proxy.ts"];
const IDENT = /^[a-z_][a-z0-9_]*$/;
const FILTRI = new Set(["eq", "neq", "gt", "gte", "lt", "lte", "like", "ilike", "is", "in", "contains", "containedBy", "overlaps", "order", "not", "filter", "textSearch", "likeAllOf", "likeAnyOf", "ilikeAllOf", "ilikeAnyOf", "rangeGt", "rangeGte", "rangeLt", "rangeLte", "rangeAdjacent"]);
const ZAPISI = new Set(["insert", "update", "upsert"]);
const ZAYAVKA = new Set(["select", "insert", "update", "upsert", "delete"]);

// ── Малък четец на TypeScript текст: низове, коментари, скоби ───────────────

/** Връща индекса след края на низа, започващ на i (', " или `). */
function krayNaNiz(t, i) {
  const q = t[i];
  let j = i + 1;
  while (j < t.length) {
    const ch = t[j];
    if (ch === "\\") { j += 2; continue; }
    if (q === "`" && ch === "$" && t[j + 1] === "{") { j = krayNaSkoba(t, j + 1); continue; }
    if (ch === q) return j + 1;
    j++;
  }
  return t.length;
}

/** t[i] е отваряща скоба ( [ {. Връща индекса СЛЕД съответната затваряща. */
function krayNaSkoba(t, i) {
  const otv = t[i];
  const zatv = otv === "(" ? ")" : otv === "[" ? "]" : "}";
  let dulbochina = 0;
  let j = i;
  while (j < t.length) {
    const ch = t[j];
    if (ch === "'" || ch === '"' || ch === "`") { j = krayNaNiz(t, j); continue; }
    if (ch === "/" && t[j + 1] === "/") { const n = t.indexOf("\n", j); j = n < 0 ? t.length : n; continue; }
    if (ch === "/" && t[j + 1] === "*") { const n = t.indexOf("*/", j + 2); j = n < 0 ? t.length : n + 2; continue; }
    if (ch === "(" || ch === "[" || ch === "{") dulbochina++;
    else if (ch === ")" || ch === "]" || ch === "}") {
      dulbochina--;
      if (dulbochina === 0) return ch === zatv ? j + 1 : j + 1;
    }
    j++;
  }
  return t.length;
}

function preskochiPrazno(t, i) {
  let j = i;
  for (;;) {
    while (j < t.length && /\s/.test(t[j])) j++;
    if (t[j] === "/" && t[j + 1] === "/") { const n = t.indexOf("\n", j); j = n < 0 ? t.length : n; continue; }
    if (t[j] === "/" && t[j + 1] === "*") { const n = t.indexOf("*/", j + 2); j = n < 0 ? t.length : n + 2; continue; }
    return j;
  }
}

/** Маха коментарите от код (низовете остават цели): иначе „// …“ пред ключ скрива ключа. */
function bezKomentari(t) {
  let rez = "";
  let j = 0;
  while (j < t.length) {
    const ch = t[j];
    if (ch === "'" || ch === '"' || ch === "`") { const k = krayNaNiz(t, j); rez += t.slice(j, k); j = k; continue; }
    if (ch === "/" && t[j + 1] === "/") { const n = t.indexOf("\n", j); j = n < 0 ? t.length : n; continue; }
    if (ch === "/" && t[j + 1] === "*") { const n = t.indexOf("*/", j + 2); j = n < 0 ? t.length : n + 2; continue; }
    rez += ch;
    j++;
  }
  return rez;
}

/** Дели по запетаи на най-горно ниво (низовете и скобите се пазят цели). */
export function deliPoZapetai(t) {
  const chasti = [];
  let nachalo = 0;
  let j = 0;
  while (j < t.length) {
    const ch = t[j];
    if (ch === "'" || ch === '"' || ch === "`") { j = krayNaNiz(t, j); continue; }
    if (ch === "(" || ch === "[" || ch === "{") { j = krayNaSkoba(t, j); continue; }
    if (ch === ",") { chasti.push(t.slice(nachalo, j)); nachalo = j + 1; }
    j++;
  }
  chasti.push(t.slice(nachalo));
  return chasti.map((s) => s.trim()).filter((s) => s.length > 0);
}

/** Стойността на низов литерал ('…', "…" или `…` без ${}) или null. */
function nizLiteral(arg) {
  const a = arg.trim();
  if (a.length < 2) return null;
  const q = a[0];
  if ((q === '"' || q === "'" || q === "`") && krayNaNiz(a, 0) === a.length) {
    const vatre = a.slice(1, -1);
    if (q === "`" && vatre.includes("${")) return null;
    return vatre.replace(/\\(.)/g, "$1");
  }
  return null;
}

// ── Низови константи (за .select(KOLONI)) ───────────────────────────────────

function konstantiVFail(t) {
  const m = new Map();
  const re = /(?:export\s+)?const\s+([A-Za-z_$][\w$]*)\s*(?::\s*string\s*)?=\s*/g;
  let x;
  while ((x = re.exec(t))) {
    const i = re.lastIndex;
    const ch = t[i];
    if (ch !== '"' && ch !== "'" && ch !== "`") continue;
    const kray = krayNaNiz(t, i);
    // само чист низ (след него ; или нов ред / .trim() не се приема)
    const sled = t.slice(kray, kray + 1);
    if (sled !== ";" && sled !== "\n" && sled !== "\r" && sled !== "") continue;
    m.set(x[1], t.slice(i, kray));
  }
  return m;
}

/** Низ с ${ИМЕ} → замества с константите; ако остане ${ → null. */
function razvii(arg, konst, dulbochina = 0) {
  const a = arg.trim();
  const direkten = nizLiteral(a);
  if (direkten !== null) return direkten;
  if (dulbochina > 4) return null;
  if (/^[A-Za-z_$][\w$]*$/.test(a)) {
    const k = konst.get(a);
    return k ? razvii(k, konst, dulbochina + 1) : null;
  }
  if (a[0] === "`" && krayNaNiz(a, 0) === a.length) {
    let vatre = a.slice(1, -1);
    let neuspeh = false;
    vatre = vatre.replace(/\$\{\s*([A-Za-z_$][\w$]*)\s*\}/g, (_, ime) => {
      const k = konst.get(ime);
      const v = k ? razvii(k, konst, dulbochina + 1) : null;
      if (v === null) { neuspeh = true; return ""; }
      return v;
    });
    if (neuspeh || vatre.includes("${")) return null;
    return vatre;
  }
  return null;
}

// ── PostgREST: select / or ──────────────────────────────────────────────────

function chistaKolona(izraz) {
  let s = izraz.trim();
  if (!s || s === "*") return null;
  s = s.replace(/::[a-z0-9_]+/gi, ""); // col::text
  if (s.includes(":")) s = s.slice(s.lastIndexOf(":") + 1); // alias:col
  s = s.split("->")[0]; // json път
  s = s.replace(/\.(sum|avg|min|max|count)\(\)$/i, "");
  s = s.trim();
  if (s === "count") return null;
  return IDENT.test(s) ? s : null;
}

/** → { koloni: [...], vlozheni: [{ tablica, koloni, vlozheni }] } */
export function razboriSelect(s) {
  const rez = { koloni: [], vlozheni: [] };
  for (const chast of deliPoZapetai(s)) {
    const sk = chast.indexOf("(");
    if (sk >= 0 && chast.endsWith(")") && !/\.(sum|avg|min|max|count)\(\)$/i.test(chast)) {
      let ime = chast.slice(0, sk).trim();
      if (ime.includes(":")) ime = ime.slice(ime.lastIndexOf(":") + 1);
      ime = ime.split("!")[0].trim();
      const vatre = razboriSelect(chast.slice(sk + 1, -1));
      if (IDENT.test(ime)) rez.vlozheni.push({ tablica: ime, ...vatre });
      continue;
    }
    const k = chistaKolona(chast);
    if (k) rez.koloni.push(k);
  }
  return rez;
}

/** .or("a.eq.1,and(b.is.null,c.gt.2)") → ["a","b","c"] (колони с точка към чужда таблица се пропускат) */
export function koloniOtOr(s) {
  const rez = [];
  const chist = s.replace(/\$\{[^}]*\}/g, "X");
  for (const chast of deliPoZapetai(chist)) {
    const m = /^(?:not\.)?(and|or)\((.*)\)$/s.exec(chast);
    if (m) { rez.push(...koloniOtOr(m[2])); continue; }
    const k = chast.split(".")[0].split("->")[0].trim();
    if (IDENT.test(k)) rez.push(k);
  }
  return rez;
}

/** Ключовете на най-горно ниво на обектен литерал „{ a: 1, b, "c": 2, ...x }“. */
export function kluchoveNaObekt(arg) {
  let a = bezKomentari(arg).trim();
  if (a[0] === "[") {
    const vatre = a.slice(1, krayNaSkoba(a, 0) - 1);
    const purvi = deliPoZapetai(vatre)[0];
    if (!purvi) return [];
    a = purvi;
  }
  if (a[0] !== "{" || krayNaSkoba(a, 0) !== a.length) return [];
  const kluchove = [];
  for (const chast of deliPoZapetai(a.slice(1, -1))) {
    if (chast.startsWith("...") || chast.startsWith("[")) continue;
    const m = /^(?:([A-Za-z_$][\w$]*)|"([^"]+)"|'([^']+)')\s*(:|$)/.exec(chast);
    if (!m) continue;
    const k = m[1] ?? m[2] ?? m[3];
    if (IDENT.test(k)) kluchove.push(k);
  }
  return kluchove;
}

// ── Обхождане на кода ───────────────────────────────────────────────────────

function failove(koren) {
  const rez = [];
  const hodi = (p) => {
    for (const ime of readdirSync(p)) {
      if (ime === "node_modules" || ime.startsWith(".")) continue;
      const pulen = join(p, ime);
      const st = statSync(pulen);
      if (st.isDirectory()) hodi(pulen);
      else if (/\.(ts|tsx|mts)$/.test(ime) && !/\.(test|spec)\.(ts|tsx|mts)$/.test(ime) && !ime.endsWith(".d.ts")) rez.push(pulen);
    }
  };
  for (const d of PAPKI) if (existsSync(join(koren, d))) hodi(join(koren, d));
  for (const f of FAILOVE) if (existsSync(join(koren, f))) rez.push(join(koren, f));
  return rez;
}

function vnosNaKonstanti(t, fail, koren, kesh) {
  // import { A, B as C } from "@/lib/x" | "./x"
  const m = new Map();
  const re = /import\s*\{([^}]*)\}\s*from\s*["']([^"']+)["']/g;
  let x;
  while ((x = re.exec(t))) {
    const put = x[2];
    let osnova = null;
    if (put.startsWith("@/")) osnova = join(koren, put.slice(2));
    else if (put.startsWith(".")) osnova = resolve(dirname(fail), put);
    if (!osnova) continue;
    const kandidati = [osnova + ".ts", osnova + ".tsx", join(osnova, "index.ts")];
    const cel = kandidati.find((k) => existsSync(k));
    if (!cel) continue;
    if (!kesh.has(cel)) {
      try { kesh.set(cel, konstantiVFail(readFileSync(cel, "utf8"))); } catch { kesh.set(cel, new Map()); }
    }
    const tam = kesh.get(cel);
    for (const chast of x[1].split(",")) {
      const [orig, psevdonim] = chast.trim().replace(/^type\s+/, "").split(/\s+as\s+/);
      if (orig && tam.has(orig.trim())) m.set((psevdonim ?? orig).trim(), tam.get(orig.trim()));
    }
  }
  return m;
}

export function izvadiOtTekst(t, konst = new Map()) {
  const namereni = []; // { tablica, kolona, strogo, poz }
  const propusnati = [];
  const rpc = [];
  const dobavi = (tablica, kolona, strogo, poz) => {
    if (IDENT.test(tablica) && IDENT.test(kolona)) namereni.push({ tablica, kolona, strogo, poz });
  };
  const otSelect = (tablica, r, poz, strogo) => {
    for (const k of r.koloni) dobavi(tablica, k, strogo, poz);
    for (const v of r.vlozheni) otSelect(v.tablica, v, poz, false);
  };

  const reRpc = /\.rpc\(\s*(["'`])([a-z_][a-z0-9_]*)\1/g;
  let y;
  while ((y = reRpc.exec(t))) rpc.push({ ime: y[2], poz: y.index });

  // .from("таблица") или .from(T), когато T е низова константа (const T = "demo_zayavki")
  const re = /\.from\(\s*(?:(["'`])([a-z_][a-z0-9_]*)\1|([A-Za-z_$][\w$]*))\s*\)/g;
  let x;
  while ((x = re.exec(t))) {
    const tablica = x[2] ?? razvii(x[3], konst);
    if (!tablica || !IDENT.test(tablica)) continue;
    const verig = [];
    let i = re.lastIndex;
    for (;;) {
      let j = preskochiPrazno(t, i);
      if (t[j] === "!") j = preskochiPrazno(t, j + 1);
      if (t[j] === "?" && t[j + 1] === ".") j++;
      if (t[j] !== ".") break;
      j = preskochiPrazno(t, j + 1);
      const m = /^[A-Za-z_$][\w$]*/.exec(t.slice(j, j + 60));
      if (!m) break;
      j += m[0].length;
      j = preskochiPrazno(t, j);
      if (t[j] === "<") {
        // generic: .maybeSingle<Тип>() — прескача до съответното >
        let d = 0;
        while (j < t.length) {
          if (t[j] === "<") d++;
          else if (t[j] === ">" && t[j - 1] !== "=") { d--; if (d === 0) { j++; break; } }
          j++;
        }
        j = preskochiPrazno(t, j);
      }
      if (t[j] !== "(") break;
      const kray = krayNaSkoba(t, j);
      verig.push({ metod: m[0], arg: bezKomentari(t.slice(j + 1, kray - 1)), poz: j });
      i = kray;
    }
    if (!verig.some((v) => ZAYAVKA.has(v.metod))) continue; // Buffer.from("…"), storage.from("…") и пр.
    if (/storage\s*$/.test(t.slice(Math.max(0, x.index - 30), x.index))) continue;

    for (const v of verig) {
      const argumenti = deliPoZapetai(v.arg);
      const purvi = argumenti[0] ?? "";
      if (v.metod === "select") {
        if (!purvi) continue;
        const s = razvii(purvi, konst);
        if (s === null) { propusnati.push({ tablica, zashto: "select не е низ", poz: v.poz }); continue; }
        otSelect(tablica, razboriSelect(s), v.poz, true);
      } else if (FILTRI.has(v.metod)) {
        if (/referencedTable|foreignTable/.test(v.arg)) continue;
        const s = nizLiteral(purvi);
        if (s === null) continue;
        if (s.includes(".")) continue; // чужда таблица: contacts.stage
        const k = s.split("->")[0].trim();
        if (IDENT.test(k)) dobavi(tablica, k, true, v.poz);
      } else if (v.metod === "or") {
        if (/referencedTable|foreignTable/.test(v.arg)) continue;
        const a = purvi.trim();
        if (a[0] === '"' || a[0] === "'" || a[0] === "`") {
          const vatre = a.slice(1, krayNaNiz(a, 0) - 1);
          for (const k of koloniOtOr(vatre)) dobavi(tablica, k, true, v.poz);
        }
      } else if (v.metod === "match") {
        for (const k of kluchoveNaObekt(purvi)) dobavi(tablica, k, true, v.poz);
      } else if (ZAPISI.has(v.metod)) {
        for (const k of kluchoveNaObekt(purvi)) dobavi(tablica, k, true, v.poz);
        const oc = /onConflict:\s*(["'`])([^"'`]+)\1/.exec(v.arg);
        if (oc) for (const k of oc[2].split(",")) dobavi(tablica, k.trim(), true, v.poz);
      }
    }
  }
  return { namereni, propusnati, rpc };
}

export function sabereDvoiki(koren) {
  const keshKonst = new Map();
  const dvoiki = new Map(); // "tablica.kolona" → { tablica, kolona, strogo, kade: [] }
  const rpcVsichki = new Map();
  let propusnati = 0;
  let broiFailove = 0;
  for (const f of failove(koren)) {
    const t = readFileSync(f, "utf8");
    if (!t.includes(".from(") && !t.includes(".rpc(")) continue;
    broiFailove++;
    const konst = new Map([...vnosNaKonstanti(t, f, koren, keshKonst), ...konstantiVFail(t)]);
    const { namereni, propusnati: pr, rpc } = izvadiOtTekst(t, konst);
    propusnati += pr.length;
    const red = (poz) => t.slice(0, poz).split("\n").length;
    const rel = relative(koren, f);
    for (const n of namereni) {
      const kl = `${n.tablica}.${n.kolona}`;
      const d = dvoiki.get(kl) ?? { tablica: n.tablica, kolona: n.kolona, strogo: false, kade: [] };
      d.strogo = d.strogo || n.strogo;
      if (d.kade.length < 5) d.kade.push(`${rel}:${red(n.poz)}`);
      dvoiki.set(kl, d);
    }
    for (const r of rpc) {
      const k = rpcVsichki.get(r.ime) ?? [];
      if (k.length < 3) k.push(`${rel}:${red(r.poz)}`);
      rpcVsichki.set(r.ime, k);
    }
  }
  return { dvoiki, rpc: rpcVsichki, propusnati, broiFailove };
}

// ── SQL ─────────────────────────────────────────────────────────────────────

const PARCHE_MAKS = 6500; // знака на парче — да минава цяло през инструмента

function poTablici(dvoiki) {
  const m = new Map(); // "tablica|strogo" → [kolони]
  for (const d of dvoiki.values()) {
    const k = `${d.tablica}|${d.strogo ? 1 : 0}`;
    m.set(k, [...(m.get(k) ?? []), d.kolona]);
  }
  return [...m.entries()]
    .map(([k, kol]) => ({ tablica: k.split("|")[0], strogo: k.endsWith("|1"), koloni: [...new Set(kol)].sort() }))
    .sort((a, b) => a.tablica.localeCompare(b.tablica) || Number(b.strogo) - Number(a.strogo));
}

function sqlZa(redove, rpcImena) {
  const vals = redove.map((r) => `('${r.tablica}','${r.koloni.join(",")}',${r.strogo})`).join(",\n");
  const kontrola = createHash("md5").update(redove.map((r) => `${r.tablica}:${r.koloni.join(",")}`).join("|")).digest("hex");
  const rpcSql = rpcImena.length
    ? `\nunion all\nselect 'няма функция', f, null from unnest(array[${rpcImena.map((r) => `'${r}'`).join(",")}]) f where not exists (select 1 from information_schema.routines r where r.routine_schema='public' and r.routine_name=f)`
    : "";
  const sql = `with t(tbl, cols, strogo) as (values\n${vals}\n)
select 'няма колона' as vid, t.tbl as tablica, c as kolona
from t cross join lateral unnest(string_to_array(t.cols, ',')) c
where exists (select 1 from information_schema.tables it where it.table_schema='public' and it.table_name=t.tbl)
  and not exists (select 1 from information_schema.columns ic where ic.table_schema='public' and ic.table_name=t.tbl and ic.column_name=c)
union all
select 'няма таблица', t.tbl, null from t where t.strogo and not exists (select 1 from information_schema.tables it where it.table_schema='public' and it.table_name=t.tbl)${rpcSql}
union all
select 'контрола', md5(string_agg(t.tbl || ':' || t.cols, '|' order by ord)), count(*)::text from (select t.*, row_number() over () as ord from t) t;`;
  return { sql, kontrola, broi: redove.length };
}

function parcheta(redove, rpcImena) {
  const rez = [];
  let tek = [];
  let duljina = 0;
  for (const r of redove) {
    const d = r.tablica.length + r.koloni.join(",").length + 16;
    if (tek.length && duljina + d > PARCHE_MAKS) { rez.push(tek); tek = []; duljina = 0; }
    tek.push(r);
    duljina += d;
  }
  if (tek.length) rez.push(tek);
  if (rez.length === 0 && rpcImena.length) rez.push([]);
  return rez.map((p, i) => sqlZa(p, i === 0 ? rpcImena : []));
}

// ── Команди ─────────────────────────────────────────────────────────────────

function arg(ime) {
  const i = process.argv.indexOf(ime);
  return i >= 0 ? process.argv[i + 1] : null;
}

function glavna() {
  const komanda = process.argv[2];
  const koren = resolve(arg("--koren") ?? process.cwd());
  const keshFail = arg("--kesh");
  const { dvoiki, rpc, propusnati, broiFailove } = sabereDvoiki(koren);

  if (komanda === "dvoiki") {
    const redove = poTablici(dvoiki);
    console.log(JSON.stringify({ failove: broiFailove, tablici: new Set(redove.map((r) => r.tablica)).size, dvoiki: dvoiki.size, rpc: rpc.size, propusnati_select: propusnati }, null, 1));
    return;
  }
  if (komanda === "kade") {
    const d = dvoiki.get(`${process.argv[3]}.${process.argv[4]}`);
    console.log(d ? d.kade.join("\n") : (rpc.get(process.argv[3]) ?? ["не се ползва"]).join("\n"));
    return;
  }
  if (komanda === "potvardi") {
    if (!keshFail) throw new Error("--kesh <файл> е задължителен");
    writeFileSync(keshFail, JSON.stringify({ provereno: new Date().toISOString(), dvoiki: [...dvoiki.keys()].sort(), rpc: [...rpc.keys()].sort() }, null, 0));
    console.log(`записани ${dvoiki.size} двойки и ${rpc.size} функции като проверени → ${keshFail}`);
    return;
  }
  if (komanda === "sql") {
    let zaProverka = dvoiki;
    let rpcImena = [...rpc.keys()].sort();
    if (keshFail && existsSync(keshFail)) {
      const k = JSON.parse(readFileSync(keshFail, "utf8"));
      const stari = new Set(k.dvoiki ?? []);
      const stariRpc = new Set(k.rpc ?? []);
      zaProverka = new Map([...dvoiki].filter(([kl]) => !stari.has(kl)));
      rpcImena = rpcImena.filter((r) => !stariRpc.has(r));
    }
    if (zaProverka.size === 0 && rpcImena.length === 0) {
      console.log(`-- НИЩО НОВО: ${dvoiki.size} двойки, всички вече проверени`);
      return;
    }
    const p = parcheta(poTablici(zaProverka), rpcImena);
    console.log(`-- ${zaProverka.size} двойки и ${rpcImena.length} функции в ${p.length} парчета; пропуснати select (не са низ): ${propusnati}`);
    p.forEach((x, i) => {
      console.log(`-- ПАРЧЕ ${i + 1}/${p.length} · редове ${x.broi} · контрола ${x.kontrola}`);
      console.log(x.sql);
    });
    return;
  }
  console.error("команди: dvoiki | sql [--kesh f] | potvardi --kesh f | kade <таблица> <колона>   (+ --koren <път>)");
  process.exit(2);
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("shema-proverka.mjs")) glavna();
