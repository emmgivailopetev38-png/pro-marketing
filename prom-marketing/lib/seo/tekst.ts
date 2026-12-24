import type { GuideBlock } from "@/lib/seo/guides";

/* =====================================================================
   Текст с връзки.

   В ръководствата връзките се пишат направо в текста: [анкор](/път) за
   вътрешна страница и [анкор](https://…) за външен първоизточник. Един
   синтаксис, три потребители:

   1. рендирането (`components/seo/Tekst.tsx`) → истински <a>;
   2. JSON-LD и броенето на думи → чист текст през `bezVrazki()`;
   3. одитът (`scripts/seo/audit.py`) → брои връзките стълб ↔ ръководство.

   Нарочно НЕ е пълен Markdown: само връзки. Всичко друго остава текст.
   ===================================================================== */

export type Parche = { t: string; href?: string };

/** [анкор](/път) или [анкор](https://…). Нов обект при всяко ползване, защото е с флаг g. */
function vrazkaRe(): RegExp {
  return /\[([^\]\n]+)\]\(((?:\/|https:\/\/)[^)\s]*)\)/g;
}

/** Разбива „текст с [анкор](/път) вътре“ на парчета за рендиране. */
export function parcheta(text: string): Parche[] {
  const out: Parche[] = [];
  let last = 0;
  for (const m of text.matchAll(vrazkaRe())) {
    const i = m.index ?? 0;
    if (i > last) out.push({ t: text.slice(last, i) });
    out.push({ t: m[1], href: m[2] });
    last = i + m[0].length;
  }
  if (last < text.length) out.push({ t: text.slice(last) });
  return out;
}

/** Чистият текст без синтаксиса на връзките: за JSON-LD, meta и броене на думи. */
export function bezVrazki(text: string): string {
  return text.replace(vrazkaRe(), "$1");
}

/** Вътрешните пътища (започват с /), към които сочи един текст. */
export function vatreshniVrazki(text: string): string[] {
  return parcheta(text)
    .map((p) => p.href)
    .filter((h): h is string => Boolean(h && h.startsWith("/")));
}

/**
 * Български фирми, които продават същото като нас. Цитираме публичните им
 * ценоразписи като източник, но без да им предаваме тежест (nofollow). Имената
 * стоят само в блока „Източници“; тестът до файла пази текста и таблиците.
 */
export const KONKURENTI = [
  "adaptica-ai.com",
  "agenciqai.com",
  "ai-masters.bg",
  "aiassist.bg",
  "aiconsult.digital",
  "appflow.eu",
  "avtomatizirai.bg",
  "botko.bg",
  "digitalagent.bg",
  "flowexai.bg",
  "level8.bg",
  "nula.bg",
  "optimiziraime.bg",
  "saitami.bg",
  "simplework.bg",
  "upstack.bg",
];

/** Стойността на rel за външна връзка: конкурент → nofollow, първоизточник → обикновена. */
export function relVanshna(href: string): string {
  const host = new URL(href).hostname.replace(/^www\./, "");
  const konkurent = KONKURENTI.some((d) => host === d || host.endsWith(`.${d}`));
  return konkurent ? "nofollow noopener noreferrer" : "noopener noreferrer";
}

/** Всички текстове в един блок, в които може да има връзки. */
export function tekstoveSVrazki(b: GuideBlock): string[] {
  switch (b.type) {
    case "p":
    case "quote":
      return [b.text];
    case "ul":
    case "ol":
      return b.items;
    case "table":
      return b.rows.flat();
    default:
      return [];
  }
}

/** Целият четим текст на един блок: за wordCount в Article и за търсене. */
export function tekstNaBlok(b: GuideBlock): string {
  switch (b.type) {
    case "p":
    case "h3":
    case "quote":
      return bezVrazki(b.text);
    case "ul":
    case "ol":
      return b.items.map(bezVrazki).join(" ");
    case "table":
      return [...b.head, ...b.rows.flat()].map(bezVrazki).join(" ");
    case "grafika":
      return [b.zaglavie, ...b.redove.map((r) => `${r.etiket} ${r.belezhka ?? ""}`), b.iztochnik].join(" ");
    case "video":
      return `${b.zaglavie} ${b.opisanie}`;
    case "iztochnici":
      return b.items.map((i) => i.ime).join(" ");
  }
}

/** Брой думи в разделите на едно ръководство (без „Накратко“ и въпросите). */
export function broiDumi(sections: { blocks: GuideBlock[] }[]): number {
  return sections
    .flatMap((s) => s.blocks)
    .reduce((n, b) => n + tekstNaBlok(b).split(/\s+/).filter(Boolean).length, 0);
}
