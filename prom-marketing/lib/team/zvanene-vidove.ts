/**
 * Подкатегориите на „Звънене“ — по думите на Димитър (23.09.2026): една графа
 * с всичко беше „доста пренаселена, особено на телефон“.
 *
 * Четири изгледа, по един екран работа наведнъж:
 *   🆕 Първо обаждане · 🔁 За повторно · 🤝 От Ивайло · 💜 Срещите
 *
 * 11.11.2026 (Ивайло: „и стари, и топли — да имаме организирано звънене и да
 * не пропуснем някой клиент“): петият изглед „🗂 Стари и топли“ — всички от
 * септември 2026 насам, които не са в никой от горните списъци и не са хора
 * на Ивайло (stari-rules.ts).
 * Числото му се смята само когато изгледът е отворен — за да не бави другите.
 *
 * Отказалите срещата и неявилите се влизат при „за повторно“ — на тях също се
 * звъни повторно и то днес. За да не се изгубят, страницата показва червена
 * лента с линк към тях на всеки друг изглед (`urgent` по-долу).
 *
 * Чисти правила, без база — тестват се.
 */

export const ZVANENE_VIEWS = ["novi", "uebinar", "povtorno", "ivailo", "stari", "sreshti", "studeni"] as const;
export type ZvaneneView = (typeof ZVANENE_VIEWS)[number];

/** Входът /ekip без параметър: новите за първи разговор — основната работа. */
export const ZVANENE_DEFAULT: ZvaneneView = "novi";

export const ZVANENE_LABEL: Record<ZvaneneView, string> = {
  novi: "🆕 Първо обаждане",
  uebinar: "🎓 Уебинар",
  povtorno: "🔁 За повторно",
  ivailo: "🤝 От Ивайло",
  stari: "🗂 Стари и топли",
  sreshti: "💜 Срещите",
  studeni: "❄️ Студени",
};

/** Какво значи изгледът — един ред под табовете, за да няма гадаене. */
export const ZVANENE_HINT: Record<ZvaneneView, string> = {
  novi: "Хора, на които никой още не е звънял. Най-новите най-горе — те са най-топли.",
  uebinar:
    "Записаните за уебинара. Преди него не звъним. След края тук излизат на групи, по реда на звънене: 1) стояха до офертата без час, 2) излязоха преди офертата, 3) не дойдоха. Щом натиснеш изход, картата тръгва по обичайния път.",
  povtorno: "Всички, на които се звъни втори път: отказали срещата, неявили се, обещано чуване за днес и тези, които не вдигнаха.",
  ivailo: "Картони, които Ивайло е дал на екипа. Влизаш с повода „преди време говорихте с Ивайло…“ и търсиш час.",
  stari: "Всички останали без среща от септември насам: топлите, писаните без отговор и по-старите лийдове. Същото вижда и Ивайло. Звъниш отгоре надолу — щом натиснеш изход, картата тръгва по обичайния път.",
  sreshti: "Съобщенията по Viber за предстоящите срещи и всички срещи с филтри: кой ги букна, за какво са (🏢/🎓) и как минаха.",
  studeni: "Фирми от проучването, които не са ни търсили. Целта е среща с Ивайло, не продажба. Първо обещаните обаждания, после новите — София първа.",
};

export interface ZvaneneCounts {
  fresh: number;
  cancelled: number;
  noshow: number;
  retry: number;
  waiting: number;
  given: number;
  /** съобщения за срещите, които чакат да бъдат пратени */
  msgsDue: number;
  /** предстоящи уговорени срещи */
  booked: number;
  /** студените за звънене сега: дошлите за повторно + новите (виж prospects-rules.ts) */
  studeni?: number;
  /** „стари и топли“ — известно само когато изгледът е отворен; иначе табът е без число */
  stari?: number | null;
  /**
   * „🎓 Уебинар“ — колко чакат обаждане след уебинара (lib/uebinar/prisastvie.ts).
   * undefined = няма текущ уебинар и табът не излиза; null = не е смятано.
   */
  uebinar?: number | null;
}

export interface ZvaneneTab {
  view: ZvaneneView;
  href: string;
  label: string;
  /** числото на таба — колко карти/реда има вътре; null = не е смятано (табът е без число) */
  count: number | null;
  /** колко от тях горят днес (червен бадж): отказали + неявили се, съобщения за пращане */
  urgent: number;
}

/** „?vid=povtorno“ → изгледът; непознато или липсващо → подразбиране. */
export function parseZvaneneView(raw: string | string[] | undefined | null): ZvaneneView {
  const v = (Array.isArray(raw) ? raw[0] : raw ?? "").trim();
  return (ZVANENE_VIEWS as readonly string[]).includes(v) ? (v as ZvaneneView) : ZVANENE_DEFAULT;
}

/**
 * Линкът на изгледа — подразбиране без параметър, за да е чист адресът.
 * `u` — изданието на уебинара („03.12“), пази се само в „🎓 Уебинар“ (04.12.2026).
 */
export function zvaneneHref(view: ZvaneneView, u?: string | null): string {
  if (view === ZVANENE_DEFAULT) return "/ekip";
  return view === "uebinar" && u ? `/ekip?vid=uebinar&u=${encodeURIComponent(u)}` : `/ekip?vid=${view}`;
}

/**
 * Табовете с числата им, в реда, по който Димитър ги изброи. „Студени“ излиза
 * последен и само при човек, на когото Ивайло е дал студени фирми.
 */
export function zvaneneTabs(c: ZvaneneCounts, active?: ZvaneneView, u?: string | null): ZvaneneTab[] {
  const count: Record<ZvaneneView, number | null> = {
    novi: c.fresh,
    uebinar: c.uebinar ?? null,
    povtorno: c.cancelled + c.noshow + c.retry + c.waiting,
    ivailo: c.given,
    stari: c.stari ?? null,
    sreshti: c.booked,
    studeni: c.studeni ?? 0,
  };
  const urgent: Record<ZvaneneView, number> = {
    novi: 0,
    uebinar: 0,
    povtorno: c.cancelled + c.noshow,
    ivailo: 0,
    stari: 0,
    sreshti: c.msgsDue,
    studeni: 0,
  };
  const views = ZVANENE_VIEWS.filter(
    (v) =>
      (v !== "studeni" || (count.studeni ?? 0) > 0 || active === "studeni") &&
      (v !== "uebinar" || c.uebinar !== undefined || active === "uebinar")
  );
  return views.map((view) => ({
    view,
    href: zvaneneHref(view, u),
    label: ZVANENE_LABEL[view],
    count: count[view],
    urgent: urgent[view],
  }));
}

/**
 * Червената лента „звънни им днес“ на всеки изглед освен самия „за повторно“:
 * отказаната и пропуснатата среща не бива да чакат втори клик, за да се видят.
 */
export function urgentBanner(view: ZvaneneView, c: Pick<ZvaneneCounts, "cancelled" | "noshow">): string | null {
  if (view === "povtorno") return null;
  const total = c.cancelled + c.noshow;
  if (total === 0) return null;
  const parts = [
    c.cancelled > 0 ? `${c.cancelled} отказаха срещата` : null,
    c.noshow > 0 ? `${c.noshow} не се явиха` : null,
  ].filter(Boolean);
  return `${parts.join(" · ")} — звънни им днес`;
}
