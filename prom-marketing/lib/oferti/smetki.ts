/**
 * Чистата логика на офертите — без база и без мрежа, за да се тества.
 * Сумите: „еднократно“ (вкл. внедряванията) и „месечно“ се показват отделно;
 * отстъпката пада върху еднократното (ако няма такова — върху месечното);
 * стойността за CRM-а (amount_gross) е за първата година = еднократно + 12 × месечно.
 */
import {
  COMPARE_ROWS,
  MODULES,
  MODULE_BY_KEY,
  SELLERS,
  type GreetingForm,
  type OfferContent,
  type OfferItem,
  type OfferModule,
  type OfferSection,
  type SellerKey,
  type VatMode,
} from "./katalog";

export function isToken(s: string): boolean {
  return /^[a-z2-9]{8,16}$/.test(s);
}

/** 6900 → „6 900 €“; 0,4 → „0,40 €“. */
export function fmtEur(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  const whole = Math.round(n * 100) / 100;
  const hasCents = Math.abs(whole - Math.round(whole)) > 0.004;
  const s = (hasCents ? whole.toFixed(2) : String(Math.round(whole))).replace(".", ",");
  const [int, dec] = s.split(",");
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `${grouped}${dec ? "," + dec : ""} €`;
}

/** „500 €/мес“, „1 000 € еднократно“ — наклонената черта се лепи към сумата. */
export function withUnit(amount: string, unit: string | null | undefined): string {
  const u = (unit ?? "").trim();
  if (!u) return amount;
  return u.startsWith("/") ? `${amount}${u}` : `${amount} ${u}`;
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export interface Totals {
  one_time: number;
  monthly: number;
  discount: number;
  one_time_after: number;
  monthly_after: number;
  /** стойността за CRM-а: първата година */
  year_value: number;
  net: number;
  vat: number;
  gross: number;
  vat_mode: VatMode;
}

export function totals(items: OfferItem[], discount: number | null | undefined, vatMode: VatMode): Totals {
  let one_time = 0;
  let monthly = 0;
  for (const it of items) {
    const qty = it.qty && it.qty > 0 ? it.qty : 1;
    const price = it.price ?? 0;
    if (it.unit === "/мес") monthly += price * qty;
    else one_time += price * qty;
    if (it.setup_price) one_time += it.setup_price;
  }
  const d = Math.max(0, discount ?? 0);
  const one_time_after = one_time > 0 ? Math.max(0, one_time - d) : 0;
  const monthly_after = one_time > 0 ? monthly : Math.max(0, monthly - d);
  const year_value = round2(one_time_after + 12 * monthly_after);
  let net: number;
  let vat: number;
  let gross: number;
  if (vatMode === "incl") {
    gross = year_value;
    net = round2(gross / 1.2);
    vat = round2(gross - net);
  } else if (vatMode === "excl") {
    net = year_value;
    vat = round2(net * 0.2);
    gross = round2(net + vat);
  } else {
    net = year_value;
    vat = 0;
    gross = year_value;
  }
  return {
    one_time: round2(one_time),
    monthly: round2(monthly),
    discount: round2(d),
    one_time_after: round2(one_time_after),
    monthly_after: round2(monthly_after),
    year_value,
    net,
    vat,
    gross,
    vat_mode: vatMode,
  };
}

/** Ред от модул + поправките за човека (цена, заглавие, точки, бележка…). */
export function itemFromModule(mod: OfferModule, o: Partial<OfferItem> = {}): OfferItem {
  const base: OfferItem = {
    key: mod.key,
    title: mod.title,
    subtitle: mod.subtitle,
    bullets: [...mod.bullets],
    outcome: mod.outcome,
    not_included: mod.not_included ? [...mod.not_included] : undefined,
    price: mod.price,
    unit: mod.unit,
    setup_price: mod.setup_price ?? null,
    setup_label: mod.setup_label,
    installments: mod.installments ? mod.installments.map((i) => ({ ...i })) : undefined,
    qty: 1,
    tint: mod.tint,
  };
  const out: OfferItem = { ...base };
  for (const [k, v] of Object.entries(o)) {
    if (v === undefined || v === null) continue;
    if (k === "bullets" && Array.isArray(v) && v.length === 0) continue;
    (out as unknown as Record<string, unknown>)[k] = v;
  }
  if (o.price !== undefined && o.price !== null && o.price !== mod.price) {
    // сменена цена → вноските от стълбата вече не важат
    out.installments = o.installments ?? undefined;
  }
  return out;
}

export interface ItemInput {
  key: string;
  title?: string;
  subtitle?: string;
  bullets?: string[];
  outcome?: string;
  not_included?: string[];
  price?: number | null;
  unit?: "еднократно" | "/мес";
  setup_price?: number | null;
  setup_label?: string;
  qty?: number;
  note?: string;
  /** само при items_mode = "merge": маха реда с този key */
  remove?: boolean;
}

/** Сглобява редовете: модул от каталога (+ поправки) или свободен ред. Връща грешките на човешки. */
export function buildItems(inputs: ItemInput[]): { items: OfferItem[]; errors: string[] } {
  const items: OfferItem[] = [];
  const errors: string[] = [];
  for (const inp of inputs) {
    const mod = MODULE_BY_KEY[inp.key];
    if (!mod) {
      errors.push(`непознат модул „${inp.key}“`);
      continue;
    }
    const it = itemFromModule(mod, {
      title: inp.title,
      subtitle: inp.subtitle,
      bullets: inp.bullets,
      outcome: inp.outcome,
      not_included: inp.not_included,
      price: inp.price ?? undefined,
      unit: inp.unit,
      setup_price: inp.setup_price ?? undefined,
      setup_label: inp.setup_label,
      qty: inp.qty,
      note: inp.note,
    });
    if (mod.key === "custom" && (!inp.title || !inp.title.trim())) {
      errors.push("свободният ред иска заглавие");
      continue;
    }
    if (it.price === null || it.price === undefined) {
      errors.push(`„${it.title}“ няма цена — цената за този човек я дава Ивайло`);
      continue;
    }
    if (it.price < 0) {
      errors.push(`„${it.title}“ има отрицателна цена`);
      continue;
    }
    items.push(it);
  }
  if (items.length === 0 && errors.length === 0) errors.push("офертата няма нито един ред");
  return { items, errors };
}

function definedOnly<T extends object>(o: T): Partial<T> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null)) as Partial<T>;
}

const normZaglavie = (s?: string) => (s ?? "").trim().toLowerCase();

type RedSIme = { key: string; title?: string };
type Popravka = RedSIme & { price?: number | null; remove?: boolean };
type Namereno = { idx: number; greshka?: string };

/**
 * Коя поправка върху кой стар ред отива (idx -1 = нов ред). Първо точните заглавия за ВСИЧКИ поправки
 * (редът на подаване не решава), после останалите.
 * Свободният ред (custom) се познава по заглавието си. При сливане (slivane):
 *  · без заглавие е еднозначно само при един свободен ред (за махане: един в цялата оферта); иначе → грешка
 *    „кажи заглавието“;
 *  · ново заглавие БЕЗ цена върху единствения свободен ред го преименува (цената му остава);
 *  · ново заглавие С цена е НОВ ред: старият остава (добавен ред никога не „изяжда“ стар);
 *  · remove с непознато заглавие → грешка, нищо не се маха.
 * В пълен списък свободен ред без точно заглавие е нов ред и не наследява нищо.
 * Останалите key: при няколко еднакви първо по заглавие, после по ред на появяване.
 */
function razpredeli(stari: ReadonlyArray<RedSIme>, novi: ReadonlyArray<Popravka>, slivane: boolean): Namereno[] {
  const vzeti = new Set<number>();
  const out: Namereno[] = novi.map(() => ({ idx: -1 }));
  const resheni = new Set<number>();
  novi.forEach((n, i) => {
    const z = normZaglavie(n.title);
    if (!z) return;
    const k = stari.findIndex((s, j) => s.key === n.key && !vzeti.has(j) && normZaglavie(s.title) === z);
    if (k < 0) return;
    vzeti.add(k);
    out[i] = { idx: k };
    resheni.add(i);
  });
  const imena = stari.filter((s) => s.key === "custom").map((s) => `„${(s.title ?? "").trim()}“`).join(", ");
  novi.forEach((n, i) => {
    if (resheni.has(i)) return;
    const svobodni = stari.map((_, j) => j).filter((j) => stari[j].key === n.key && !vzeti.has(j));
    const vzemi = (j: number) => {
      vzeti.add(j);
      out[i] = { idx: j };
    };
    if (n.key !== "custom") {
      if (svobodni.length > 0) vzemi(svobodni[0]);
      return;
    }
    if (!slivane) return;
    const z = normZaglavie(n.title);
    if (!z) {
      const vsichki = stari.filter((s) => s.key === "custom").length;
      if (svobodni.length === 1 && (!n.remove || vsichki === 1)) vzemi(svobodni[0]);
      else if (vsichki > 1) out[i] = { idx: -1, greshka: `офертата има няколко свободни реда (${imena}): кажи заглавието на този, който ${n.remove ? "махаш" : "поправяш"}` };
      return;
    }
    if (n.remove) {
      out[i] = { idx: -1, greshka: `няма свободен ред „${(n.title ?? "").trim()}“${imena ? `; в офертата са: ${imena}` : ""}` };
      return;
    }
    const bezCena = n.price === undefined || n.price === null;
    if (bezCena && svobodni.length === 1 && stari.filter((s) => s.key === "custom").length === 1) vzemi(svobodni[0]);
  });
  return out;
}

/** Единицата върви с цената: нова цена, равна на каталожната, идва с единицата на модула (1 800 € на месец). */
function novaKatalozhnaCena(key: string, nova: number | null | undefined, stara: number | null | undefined): boolean {
  const mod = MODULE_BY_KEY[key] as OfferModule | undefined;
  return nova !== null && nova !== undefined && !!mod && mod.price !== null && mod.price === nova && nova !== stara;
}

/** Какво в поправките по редовете не може да се изпълни еднозначно (свободен ред без ясно заглавие). */
export function greshkiPriSlivane(base: ItemInput[], patches: ItemInput[]): string[] {
  return razpredeli(base, patches, true).flatMap((r) => (r.greshka ? [r.greshka] : []));
}

/**
 * Поправки по key върху съществуващите редове (09.11.2026): същият ред → сливане (цената и всичко
 * неказано се пази), нов key → добавя се, remove:true → махa се; неспоменатите редове остават.
 * Кой е „същият“ ред: виж razpredeli. Поправка, която не е еднозначна (greshkiPriSlivane), не пипа нищо.
 */
export function mergeItems(base: ItemInput[], patches: ItemInput[]): ItemInput[] {
  const merged: ItemInput[] = base.map((b) => ({ ...b }));
  const removed = new Set<number>();
  const dobaveni: ItemInput[] = [];
  const kade = razpredeli(base, patches, true);
  patches.forEach((patch, i) => {
    const { idx, greshka } = kade[i];
    if (greshka) return;
    if (idx >= 0) {
      if (patch.remove) removed.add(idx);
      else {
        const star = merged[idx];
        merged[idx] = { ...star, ...definedOnly(patch) };
        if (patch.unit === undefined && novaKatalozhnaCena(patch.key, patch.price, star.price)) delete merged[idx].unit;
      }
    } else if (!patch.remove) {
      dobaveni.push({ ...patch });
    }
  });
  return [...merged.filter((_, k) => !removed.has(k)), ...dobaveni].map((x) => {
    const rest = { ...x };
    delete rest.remove;
    return rest;
  });
}

/**
 * Модулите „за сравнение“ (11.11.2026): снимка от каталога (+ поправки), показват се с цената си, но НЕ влизат в сумата.
 * Модул, който вече е ред на офертата, се пропуска (той е препоръчаният); повторен key — също.
 */
export function buildAlternatives(inputs: ItemInput[], mainKeys: string[]): { items: OfferItem[]; errors: string[] } {
  const items: OfferItem[] = [];
  const errors: string[] = [];
  const taken = new Set(mainKeys);
  for (const inp of inputs) {
    if (inp.remove || taken.has(inp.key)) continue;
    const mod = MODULE_BY_KEY[inp.key];
    if (!mod) {
      errors.push(`непознат модул за сравнение „${inp.key}“`);
      continue;
    }
    if (mod.key === "custom") {
      errors.push("свободен ред не може да е „за сравнение“ — ползвай раздел (sections)");
      continue;
    }
    const it = itemFromModule(mod, {
      title: inp.title,
      subtitle: inp.subtitle,
      bullets: inp.bullets,
      outcome: inp.outcome,
      not_included: inp.not_included,
      price: inp.price ?? undefined,
      unit: inp.unit,
      setup_price: inp.setup_price ?? undefined,
      setup_label: inp.setup_label,
      note: inp.note,
    });
    if (it.price === null || it.price === undefined) {
      errors.push(`„${it.title}“ няма цена в каталога — за сравнение влиза само с цена`);
      continue;
    }
    taken.add(mod.key);
    items.push(it);
  }
  return { items, errors };
}

export interface CompareColumn {
  key: string;
  title: string;
  /** редът е от офертата (препоръчаният), а не „за сравнение“ */
  recommended: boolean;
}
export interface CompareTable {
  columns: CompareColumn[];
  rows: { label: string; values: string[] }[];
}

/**
 * Таблицата „за сравнение“: колоните са редовете на офертата + алтернативите, които имат факти в каталога
 * (нивата на програмата), подредени както в каталога. Цената и вноските се взимат от самия ред — ако
 * продавачът е сменил цената, таблицата показва неговата. Под две колони таблица няма.
 */
export function compareTable(main: OfferItem[], alternatives: OfferItem[]): CompareTable | null {
  const order = (k: string) => MODULES.findIndex((m) => m.key === k);
  const cols = [
    ...main.map((it) => ({ it, recommended: true })),
    ...alternatives.map((it) => ({ it, recommended: false })),
  ]
    .filter((c) => MODULE_BY_KEY[c.it.key]?.compare)
    .sort((a, b) => order(a.it.key) - order(b.it.key));
  if (cols.length < 2 || !cols.some((c) => !c.recommended)) return null;
  const rows: CompareTable["rows"] = [];
  for (const r of COMPARE_ROWS) {
    const values = cols.map((c) => MODULE_BY_KEY[c.it.key]?.compare?.[r.key] ?? "—");
    if (values.some((v) => v !== "—")) rows.push({ label: r.label, values });
  }
  rows.push({
    label: "Цена",
    values: cols.map((c) => {
      const setup = c.it.setup_price ? ` + ${fmtEur(c.it.setup_price)}` : "";
      return `${withUnit(fmtEur(c.it.price), c.it.unit === "/мес" ? "/мес" : "")}${setup}`;
    }),
  });
  if (cols.some((c) => c.it.installments && c.it.installments.length > 0)) {
    rows.push({
      label: "На вноски през TBI Bank",
      values: cols.map((c) => {
        const inst = c.it.installments ?? [];
        const last = inst[inst.length - 1];
        return last ? `от ${fmtEur(last.monthly)}/мес (${last.term.replace(/\s*мес\.?/, "")} мес.)` : "—";
      }),
    });
  }
  return { columns: cols.map((c) => ({ key: c.it.key, title: c.it.title, recommended: c.recommended })), rows };
}

/** „Трите нива — за сравнение“ / „Другите варианти — за сравнение“. */
export function compareTitle(main: OfferItem[], alternatives: OfferItem[]): string {
  const all = [...main, ...alternatives];
  if (all.length > 0 && all.every((i) => i.key.startsWith("nivo-"))) {
    const word = ["", "", "Двете", "Трите", "Четирите"][all.length];
    return word ? `${word} нива — за сравнение` : "Нивата — за сравнение";
  }
  return "Другите варианти — за сравнение";
}

/** Изречението над сравнението, когато продавачът не е дал свое. */
export function compareNote(main: OfferItem[], form: GreetingForm): string {
  const what = main.map((i) => `„${i.title}“`).join(" + ");
  return form === "vie"
    ? `Препоръчваме Ви ${what} — това е офертата по-горе. Ето и другите варианти, за да изберете спокойно: избира се един, цените не се събират.`
    : `Препоръчваме ти ${what} — това е офертата по-горе. Ето и другите варианти, за да избереш спокойно: избира се един, цените не се събират.`;
}

/** Свободните раздели: без празни (раздел без заглавие или без текст и точки отпада). */
export function cleanSections(sections: OfferSection[] | null | undefined): OfferSection[] {
  const out: OfferSection[] = [];
  for (const sec of sections ?? []) {
    const title = (sec?.title ?? "").trim();
    const text = (sec?.text ?? "").trim();
    const bullets = (sec?.bullets ?? []).map((b) => String(b ?? "").trim()).filter(Boolean);
    if (!title || (!text && bullets.length === 0)) continue;
    out.push({ title, ...(text ? { text } : {}), ...(bullets.length > 0 ? { bullets } : {}) });
  }
  return out;
}

/**
 * Името, както се пише в документ: „даниел вучев“ / „ДАНИЕЛ ВУЧЕВ“ → „Даниел Вучев“ (09.11.2026).
 * Лийдовете от Meta често са с малки букви; смесено изписване („МакДоналд“) се оставя както е.
 */
export function niceName(full: string | null | undefined): string {
  const s = (full ?? "").trim().replace(/\s+/g, " ");
  if (!s) return "";
  const letters = s.replace(/[^\p{L}]/gu, "");
  if (!letters) return s;
  const allLower = letters === letters.toLowerCase();
  const allUpper = letters === letters.toUpperCase() && letters.length > 3;
  if (!allLower && !allUpper) return s;
  return s
    .toLowerCase()
    .replace(/(^|[\s\-‑'’])(\p{L})/gu, (_m, sep: string, ch: string) => sep + ch.toUpperCase());
}

/** Фирмата: изцяло с малки букви („cafemag.bg“) → с главна първа буква („Cafemag.bg“); иначе както е. */
export function niceCompany(company: string | null | undefined): string {
  const s = (company ?? "").trim();
  if (!s) return "";
  const letters = s.replace(/[^\p{L}]/gu, "");
  if (!letters || letters !== letters.toLowerCase()) return s;
  return s[0].toUpperCase() + s.slice(1);
}

export function firstName(full: string | null | undefined): string {
  const s = niceName(full);
  if (!s) return "";
  return s.split(/\s+/)[0];
}

export function greeting(form: GreetingForm, name: string | null | undefined): string {
  const f = firstName(name);
  if (form === "vie") return f ? `Здравейте, ${f}!` : "Здравейте!";
  return f ? `Здравей, ${f}!` : "Здравей!";
}

/** Заглавието на офертата за CRM-а и имейла: „Ниво II · Пари с AI + Ели · гласов AI агент“. */
export function offerTitle(items: OfferItem[], custom?: string | null): string {
  const c = (custom ?? "").trim();
  if (c) return c;
  const names = items.map((i) => i.title.trim()).filter(Boolean);
  if (names.length === 0) return "Оферта";
  if (names.length <= 2) return names.join(" + ");
  // три кратки реда се събират изцяло („Гласов агент + Имейл и чат агент + Поддръжка“), иначе „+ още N“
  const all = names.join(" + ");
  if (names.length === 3 && all.length <= 90) return all;
  return `${names[0]} + ${names[1]} + още ${names.length - 2}`;
}

/** Един ред на модул — за имейла и за Telegram: „Ниво II · Пари с AI — 6 900 € еднократно“. */
export function summaryLines(items: OfferItem[]): string[] {
  return items.map((i) => {
    const qty = i.qty && i.qty > 1 ? ` × ${i.qty}` : "";
    const price = i.price === null || i.price === undefined ? "цена по договорка" : withUnit(`${fmtEur(i.price)}${qty}`, i.unit);
    const setup = i.setup_price ? ` + ${fmtEur(i.setup_price)} ${i.setup_label ?? "внедряване"}` : "";
    return `${i.title} — ${price}${setup}`;
  });
}

/** „{име}“, „{фирма}“, „{продавач}“, „{дата}“ в текстовете на шаблоните. */
export function fill(
  text: string,
  ctx: { name?: string | null; company?: string | null; seller?: SellerKey; date?: string | null }
): string {
  const name = firstName(ctx.name) || "теб";
  const company = (ctx.company ?? "").trim() || (ctx.name ?? "").trim() || "твоя бизнес";
  const seller = ctx.seller ? SELLERS[ctx.seller].first : "нас";
  const date = ctx.date ?? "";
  return text
    .replaceAll("{име}", name)
    .replaceAll("{фирма}", company)
    .replaceAll("{продавач}", seller)
    .replaceAll("{дата}", date);
}

export function fillAll(
  content: OfferContent,
  ctx: { name?: string | null; company?: string | null; seller?: SellerKey; date?: string | null }
): OfferContent {
  const f = (s?: string) => (s ? fill(s, ctx) : s);
  return {
    ...content,
    intro: f(content.intro),
    pain: f(content.pain),
    outcome: f(content.outcome),
    ps: f(content.ps),
    next_steps: (content.next_steps ?? []).map((s) => fill(s, ctx)),
    terms: (content.terms ?? []).map((s) => fill(s, ctx)),
    alternatives_note: f(content.alternatives_note),
    sections: content.sections?.map((sec) => ({
      title: fill(sec.title, ctx),
      ...(sec.text ? { text: fill(sec.text, ctx) } : {}),
      ...(sec.bullets ? { bullets: sec.bullets.map((b) => fill(b, ctx)) } : {}),
    })),
  };
}

/** Датата по софийско време: „20.11.2026“. */
export function fmtDateBg(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("bg-BG", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Europe/Sofia" })
    .format(d)
    .replace(/\s*г\.$/, "");
}

/** Днес + N дни като YYYY-MM-DD (софийско време). */
export function validUntilIso(days: number, now = new Date()): string {
  const d = new Date(now.getTime() + Math.max(1, days) * 86_400_000);
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Sofia", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
  return parts;
}

/** Номерът на офертата за документа: „2026-017“. */
export function offerNumber(number: number | null | undefined, createdAt: string | null | undefined): string {
  const year = createdAt ? new Date(createdAt).getUTCFullYear() : new Date().getUTCFullYear();
  return `${year}-${String(number ?? 0).padStart(3, "0")}`;
}

const LAT: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ж: "zh", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n",
  о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "ts", ч: "ch", ш: "sh", щ: "sht", ъ: "a",
  ь: "y", ю: "yu", я: "ya",
};

/** Име на файл за PDF-а: „Лъчезар Генов“ → „Lachezar-Genov“. */
export function latin(s: string): string {
  const out = [...s.toLowerCase()].map((ch) => LAT[ch] ?? ch).join("");
  return out
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .split("-")
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join("-");
}

export function pdfFilename(clientName: string | null | undefined, company?: string | null): string {
  const who = latin((company || clientName || "klient").trim()) || "Klient";
  return `ProMarketing-Oferta-${who}.pdf`;
}

/**
 * ДДС по вид на модула (24.12.2026). Услугите за фирма са с каталожна цена БЕЗ ДДС (минимум 2 500 €),
 * обученията и пакетите са С ДДС. Режимът е един за цялата оферта, затова двата вида не вървят заедно.
 */
export const BEZ_DDS_MODULI: readonly string[] = ["marketing", "avtomatizacia", "sait", "custom"];

/** Добавки, които не решават режима: вървят с останалите редове (сами са с ДДС, по стълбата). */
export const DDS_NEUTRALNI_MODULI: readonly string[] = ["eli"];

/** В какъв режим се чете каталожната цена на модула; null = върви и с двата (Ели). */
function rodenRezhim(key: string): "incl" | "excl" | null {
  if (DDS_NEUTRALNI_MODULI.includes(key)) return null;
  return BEZ_DDS_MODULI.includes(key) ? "excl" : "incl";
}

/**
 * ДДС режимът по редовете, когато никой не го е казал: има ли услуга за фирма
 * и няма ли обучение или пакет до нея, офертата е без ДДС. Всичко друго е с
 * ДДС, както досега (обученията, пакетите, Ели сама).
 */
export function defaultVatMode(items: ReadonlyArray<{ key: string }>): VatMode {
  const vidove = items.map((i) => rodenRezhim(i.key));
  return vidove.includes("excl") && !vidove.includes("incl") ? "excl" : "incl";
}

/** Оферта само с редове без свой режим (Ели): „с ДДС“ е заради Ели сама, не по избор. */
export function samoNeutralniRedove(items: ReadonlyArray<{ key: string }>): boolean {
  return items.length > 0 && items.every((i) => rodenRezhim(i.key) === null);
}

/**
 * Стара оферта само с Ели, към която се добавя услуга за фирма (без обучение): нова оферта с двете излиза
 * без ДДС, а в старата услугата би се прочела с ДДС (2 500 € → 2 083 € без ДДС).
 */
export function eliPlyusUsluga(stari: ReadonlyArray<{ key: string }>, novi: ReadonlyArray<{ key: string }>): boolean {
  return samoNeutralniRedove(stari) && defaultVatMode(novi) === "excl";
}

function ednakviKlyuchove(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && [...a].sort().join("|") === [...b].sort().join("|");
}

export type RedZaRezhim = { key: string; price?: number | null; setup_price?: number | null };
type OfertaZaRezhim = { vat_mode: VatMode; items: ReadonlyArray<RedZaRezhim> };

/**
 * ДДС режимът на офертата. Решава се по това, В КОЙ РЕЖИМ Е КАЗАНА ЦЕНАТА на всеки ред:
 *  - „стар“: ред от старата оферта (със старата или с казана за нея цена) → в нейния режим;
 *  - „шаблон“: ред със същата цена като в шаблона → в режима на шаблона;
 *  - „каталог“: ред с цената от каталога → в режима на модула (услуга за фирма без ДДС, обучение с ДДС);
 *  - нов ред с договорена цена, но с инсталация от шаблона или каталога → както инсталацията;
 *  - друга цена (казана за тази оферта) → не решава. Ели не носи режим, и когато цената ѝ е от шаблон.
 * Редът: 1. казан изрично; 2. в офертата стои стар ред → режимът ѝ остава; 3. има ред с цена от шаблона →
 * режимът на шаблона; 4. редове с цена от каталога → техният режим, ако и видът на редовете е същият
 * (до обучение или пакет офертата е с ДДС, и когато цената му е договорена); 5. нищо не решава → шаблонът
 * за своите редове, иначе по вида на редовете.
 * konflikt = редовете, които не могат да стоят в този режим: цена или инсталация от шаблона или каталога,
 * казана в другия режим (услуга за фирма в оферта „с ДДС“ пада под минимума), и всяко ново обучение или
 * пакет в оферта „без ДДС“ (цената му е крайна и когато е договорена, иначе поскъпва с 20 %). Старите
 * редове и редовете на шаблон, направен нарочно в друг режим, не са конфликт. Стара оферта само с Ели е
 * „с ДДС“ заради Ели сама: услуга за фирма към нея (без обучение) е конфликт и с договорена цена (прави се
 * нова оферта с двете, там цените са без ДДС). Едно правило за формата и сървъра.
 */
export function rezhimNaOfertata(a: {
  explicit?: VatMode | null;
  existing?: OfertaZaRezhim | null;
  template?: OfertaZaRezhim | null;
  items: ReadonlyArray<RedZaRezhim>;
}): { vat_mode: VatMode; konflikt: string[] } {
  const stara = a.existing ?? null;
  const shablon = a.template ?? null;
  const imaCena = (r: RedZaRezhim) => r.price !== null && r.price !== undefined;
  const imaInst = (r: RedZaRezhim) => typeof r.setup_price === "number" && r.setup_price > 0;
  type Red = { key: string; izvor: "star" | "shablon" | "katalog" | null; v: VatMode | null };
  const redove = a.items.map((r): Red => {
    const roden = rodenRezhim(r.key);
    const otShablona = shablon && roden !== null ? shablon.vat_mode : null;
    if (stara && imaCena(r) && stara.items.some((s) => s.key === r.key && s.price === r.price)) return { key: r.key, izvor: "star", v: stara.vat_mode };
    if (shablon && imaCena(r) && shablon.items.some((s) => s.key === r.key && s.price === r.price)) return { key: r.key, izvor: "shablon", v: otShablona };
    const mod = MODULE_BY_KEY[r.key] as OfferModule | undefined;
    if (imaCena(r) && mod && mod.price !== null && mod.price === r.price) return { key: r.key, izvor: "katalog", v: roden };
    // цена, казана за тази оферта: ако редът го има и в старата оферта, той си остава неин
    if (stara && stara.items.some((s) => s.key === r.key)) return { key: r.key, izvor: "star", v: stara.vat_mode };
    // нов ред с договорена цена: инсталацията му пак може да е от шаблона или каталога (2 500 € без ДДС)
    if (shablon && imaInst(r) && shablon.items.some((s) => s.key === r.key && s.setup_price === r.setup_price)) return { key: r.key, izvor: "shablon", v: otShablona };
    if (imaInst(r) && mod && mod.setup_price === r.setup_price) return { key: r.key, izvor: "katalog", v: roden };
    return { key: r.key, izvor: null, v: null };
  });
  const keys = a.items.map((i) => i.key);
  let vat_mode: VatMode;
  if (a.explicit) vat_mode = a.explicit;
  else if (stara && redove.some((r) => r.izvor === "star")) vat_mode = stara.vat_mode;
  else if (shablon && redove.some((r) => r.izvor === "shablon" && r.v !== null)) vat_mode = shablon.vat_mode;
  else {
    const poVid = defaultVatMode(a.items);
    const otKataloga = new Set(redove.filter((r) => r.izvor === "katalog" && r.v !== null).map((r) => r.v));
    if (otKataloga.size === 0) vat_mode = shablon && ednakviKlyuchove(keys, shablon.items.map((i) => i.key)) ? shablon.vat_mode : poVid;
    else vat_mode = otKataloga.size === 1 && otKataloga.has(poVid) ? poVid : "incl";
  }
  const konflikt =
    vat_mode === "none"
      ? []
      : redove
          .filter((r) => {
            if (r.izvor === "star") return false;
            const roden = rodenRezhim(r.key);
            // обучение или пакет: цената му е крайна, с ДДС, и когато е договорена (освен в шаблон, направен „без ДДС“ с него)
            const vShablona = shablon !== null && shablon.vat_mode === vat_mode && shablon.items.some((s) => s.key === r.key);
            if (roden === "incl" && vat_mode === "excl" && r.izvor !== "shablon" && !vShablona) return true;
            // стара оферта само с Ели: услуга за фирма не се чете с ДДС в нея
            if (roden === "excl" && vat_mode === "incl" && !a.explicit && eliPlyusUsluga(stara?.items ?? [], a.items)) return true;
            return (r.izvor === "shablon" || r.izvor === "katalog") && (r.v === "incl" || r.v === "excl") && r.v !== vat_mode;
          })
          .map((r) => r.key);
  return { vat_mode, konflikt: [...new Set(konflikt)] };
}

/**
 * Модул „за сравнение“ се показва с цената си под ЕДИН ред за ДДС. Пасва, ако цената му се чете в
 * режима на офертата или е от същия вид като редовете ѝ (тогава режимът е избран нарочно за тях).
 * Ели върви с всичко; при „без ред за ДДС“ пасва всичко.
 */
export function altPasvaNaDds(key: string, vatMode: VatMode, redove: ReadonlyArray<{ key: string }> = []): boolean {
  const roden = rodenRezhim(key);
  if (vatMode === "none" || roden === null || roden === vatMode) return true;
  const vidove = new Set(redove.map((r) => rodenRezhim(r.key)).filter((v) => v !== null));
  return vidove.size === 1 && vidove.has(roden);
}

/**
 * При промяна на оферта с пълен списък редове: ред, който го има и в старата оферта, пази неказаното
 * от него. Цената, единицата, броят и инсталацията не идват наново от каталога или шаблона, защото те
 * вече са други (24.12.2026: маркетингът има инсталация 2 500 € и цена 1 800 €/мес, Ниво 0 е 2 500 €).
 * Липсваща стара инсталация значи „няма“ (0). Нов key върви по каталога. Единицата върви с цената:
 * неказаната остава старата, а нова цена, равна на каталожната, идва с единицата от каталога. Свободният
 * ред е „същият“ само със същото заглавие (виж razpredeli): с друго заглавие е нов ред и не наследява нищо.
 */
export function paziStaroto(
  stari: ReadonlyArray<{ key: string; title?: string; price?: number | null; unit?: ItemInput["unit"]; setup_price?: number | null; setup_label?: string; qty?: number }>,
  novi: ItemInput[],
): ItemInput[] {
  const kade = razpredeli(stari, novi, false);
  return novi.map((n, i) => {
    const idx = kade[i].idx;
    if (idx < 0) return n;
    const s = stari[idx];
    const out: ItemInput = { ...n };
    const bezCena = n.price === undefined || n.price === null;
    if (bezCena && s.price !== null && s.price !== undefined) out.price = s.price;
    if (n.unit === undefined && s.unit && !novaKatalozhnaCena(n.key, n.price, s.price)) out.unit = s.unit;
    if (n.qty === undefined && typeof s.qty === "number") out.qty = s.qty;
    if (n.setup_price === undefined || n.setup_price === null) {
      out.setup_price = s.setup_price ?? 0;
      out.setup_label = n.setup_label ?? s.setup_label;
    }
    return out;
  });
}

/**
 * Стар ред с непроменена цена пази своите вноски (старата оферта „Ниво 0“ за 2 000 € с 12 × 187 €):
 * каталогът вече е с друга цена и сам не ги дава. Ред с нова цена върви по каталога.
 */
export function paziVnoskite(stari: ReadonlyArray<OfferItem>, novi: OfferItem[]): OfferItem[] {
  const vzeti = new Set<number>();
  return novi.map((n) => {
    const idx = stari.findIndex((s, k) => s.key === n.key && s.price === n.price && !vzeti.has(k));
    if (idx < 0) return n;
    vzeti.add(idx);
    const st = stari[idx].installments;
    return (!n.installments || n.installments.length === 0) && st && st.length > 0 ? { ...n, installments: st.map((i) => ({ ...i })) } : n;
  });
}

/** Късото име на еднократната част: „внедряване“ или „инсталация“ (етикетът до двоеточието). */
export function setupKratko(label?: string | null): string {
  return (label ?? "").split(":")[0].trim() || "внедряване";
}
