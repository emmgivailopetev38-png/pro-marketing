/**
 * Лийдът от въпросника на страницата на кампанията (02.01.2027, Ивайло: „да има пълна
 * синхронизация, да може да им звъни селс екипът веднага“).
 *
 * Страницата е на маркетинг екипа, извън нашия сайт: видео, 6 въпроса и накрая календарът
 * ни, вграден с public/vgradi/kalendar.js. Който попълни въпросника, но не избере час, досега
 * оставаше само в тяхната база. Скриптът вече има PMKalendar.liid(...): праща заявката към
 * /api/kampania/liid и тя става картон в „Звънене“ → „🆕 Нови“.
 *
 * Тук са само чистите правила (без база): източникът, какво се приема от чуждата страница и
 * текстът за картона. Всичко идва от чужди ръце, затова се чисти и се реже.
 */
import { IMEIL_RE } from "@/lib/leads/direktna-funia";
import { normalizeBgPhone } from "@/lib/leads/obuchenie-az";
import { KAMPANIA_LIID } from "@/lib/leads/zvani-chovek";
import { KAMPANIA_IZVOR, UTM_POLETA, chista, kampaniaEtiket, kampaniaPodrobno, type KampaniaSleda } from "@/lib/team/kampania-rules";

/** contacts.source на новия картон (дефиниран при правилата на кампанията). */
export { KAMPANIA_IZVOR };

/** metadata.form_id на активността website_form: различава въпросника от другите форми. */
export const KAMPANIA_FORM_ID = "kampania-vaprosnik";

/** Името за картона, известията и писмото до екипа. Същото начало носи и metadata.message (Ели не звъни). */
export const KAMPANIA_IME = KAMPANIA_LIID;

/** Въпросите от въпросника, които познаваме по ключ. Непознат ключ се показва както е. */
export const KAMPANIA_VAPROSI: Readonly<Record<string, string>> = {
  task: "Коя задача отнема най-много време на екипа",
  team: "Колко души има в екипа",
};

const MAX_OTGOVORI = 12;
const MAX_OTGOVOR = 500;
/** Ключ на отговор: започва с буква (така „__proto__“ не минава), после букви, цифри и „_“. */
const KLUCH = /^[a-z][a-z0-9_]{0,39}$/i;

export interface KampaniaLiid {
  ime: string;
  /** нормализиран: +359… */
  telefon: string;
  imeil: string | null;
  firma: string | null;
  /** отговорите в реда, в който са дошли: ключ → текст */
  otgovori: Record<string, string>;
  /** откъде е: етикетът, utm полетата, клик от Meta и страницата с въпросника */
  sleda: KampaniaSleda;
  /** пробна заявка от маркетинга: проверява се, но нищо не се записва */
  test: boolean;
  /** скритото поле е попълнено: робот */
  robot: boolean;
}

export type KampaniaLiidRezultat = { ok: true; liid: KampaniaLiid } | { ok: false; greshka: string };

const edno = (v: unknown): string => (typeof v === "string" ? v : typeof v === "number" && Number.isFinite(v) ? String(v) : "");

/** Низ, число или списък от тях → текст. Чуждата страница може да прати „team: 5“ или избор от няколко. */
const tekst = (v: unknown): string =>
  Array.isArray(v)
    ? v
        .slice(0, 20)
        .map((x) => edno(x).trim())
        .filter(Boolean)
        .join(", ")
    : edno(v);

/** Текст до `max` знака, без управляващи знаци и ъглови скоби. null = празно. */
function kas(v: unknown, max: number): string | null {
  const s = chista(tekst(v), max);
  return s || null;
}

function chistiOtgovori(raw: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (Object.keys(out).length >= MAX_OTGOVORI) break;
    if (!KLUCH.test(k)) continue;
    const t = kas(v, MAX_OTGOVOR);
    if (t) out[k.toLowerCase()] = t;
  }
  return out;
}

/**
 * Заявката от чуждата страница → изчистен лийд. Име и телефон са задължителни (без телефон няма
 * на кого да се звъни); грешен имейл не спира заявката, просто не се записва.
 */
export function kampaniaLiidOt(raw: unknown): KampaniaLiidRezultat {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { ok: false, greshka: "Липсват данните." };
  const o = raw as Record<string, unknown>;
  const ime = kas(o.ime, 120);
  if (!ime || ime.length < 2) return { ok: false, greshka: "Липсва името." };
  const telefon = normalizeBgPhone(tekst(o.telefon).slice(0, 40));
  if (!telefon) return { ok: false, greshka: "Телефонът не изглежда верен." };
  const imeilRaw = tekst(o.imeil).trim().toLowerCase();
  const imeil = imeilRaw.length <= 200 && IMEIL_RE.test(imeilRaw) ? imeilRaw : null;

  const utm: KampaniaSleda["utm"] = {};
  for (const p of UTM_POLETA) {
    const v = kas(o[p], 80);
    if (v) utm[p] = v;
  }
  const sleda: KampaniaSleda = { ot: kas(o.ot, 80), utm, fbclid: !!tekst(o.fbclid).trim() };
  const stranica = kas(o.stranica, 80);
  if (stranica) sleda.stranica = stranica;

  return {
    ok: true,
    liid: {
      ime,
      telefon,
      imeil,
      firma: kas(o.firma, 200),
      otgovori: chistiOtgovori(o.otgovori),
      sleda,
      test: o.test === true,
      robot: !!tekst(o.website).trim(),
    },
  };
}

/** „vsl“ · „facebook · VSL Cold“ · „без етикет“: по това маркетингът познава източника. */
export function kampaniaLiidEtiket(l: Pick<KampaniaLiid, "sleda">): string {
  return kampaniaEtiket(l.sleda);
}

/** Отговорите за картона и за писмото до екипа: „• Въпрос\n  отговор“. Празно = няма отговори. */
export function kampaniaOtgovoriTekst(otgovori: Record<string, string>): string {
  return Object.entries(otgovori)
    .map(([k, v]) => `• ${KAMPANIA_VAPROSI[k] ?? k}\n  ${v}`)
    .join("\n");
}

/** metadata.message: започва с KAMPANIA_LIID, за да не звъни Ели (lib/leads/zvani-chovek.ts). */
export function kampaniaSaobshtenie(l: Pick<KampaniaLiid, "sleda">): string {
  return [KAMPANIA_LIID, kampaniaLiidEtiket(l), l.sleda.stranica].filter(Boolean).join(" · ");
}

/** Текстът в картона (тялото на активността): човекът, отговорите и откъде е дошъл. */
export function kampaniaLiidBody(l: KampaniaLiid): string {
  const otgovori = kampaniaOtgovoriTekst(l.otgovori);
  const podrobno = kampaniaPodrobno(l.sleda);
  return [
    kampaniaSaobshtenie(l),
    [l.ime, l.telefon, l.imeil, l.firma].filter(Boolean).join(" · "),
    "",
    otgovori || "(без отговори на въпросите)",
    "",
    podrobno ? `Откъде: ${podrobno}` : null,
    "След въпросника човекът избира час в календара на същата страница. Няма ли записана среща в картона, звъни се веднага.",
  ]
    .filter((r) => r !== null)
    .join("\n");
}

/** Известието до Ивайло в Telegram (обикновен текст, escape-ва се при изпращане). */
export function kampaniaTelegramRed(l: KampaniaLiid): string {
  return `📞 Нов лийд от кампанията: ${l.ime} · ${l.telefon} · ${kampaniaLiidEtiket(l)}`;
}
