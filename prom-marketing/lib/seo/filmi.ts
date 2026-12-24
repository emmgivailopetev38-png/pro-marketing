import { DOKUMENTI } from "@/components/seo/video/danni/dokumenti";
import { KLIENTI } from "@/components/seo/video/danni/klienti";
import { NACHALO } from "@/components/seo/video/danni/nachalo";
import { SLUZHITELI } from "@/components/seo/video/danni/sluzhiteli";
import type { GuideBlock } from "@/lib/seo/guides";
import { abs } from "@/lib/seo/site";
import { bezVrazki, tekstNaBlok } from "@/lib/seo/tekst";

/* =====================================================================
   Филмите от YouTube канала като страници на сайта: /video/<slug>.

   Тук са типовете, списъкът и помощниците. Текстовете са по тема в
   components/seo/video/danni/*.ts, за да остане всеки файл четим.

   Какво влиза: филм, който показва AI в работата на фирма. Вън остават
   уебинарите, „пари с AI“, имотите и всичко без връзка с работата.

   Нов филм: нов запис в файла на темата му. Номерът в YouTube, датата и
   дължината се взимат от самата страница на видеото (uploadDate влиза в
   структурираните данни и трябва да е истинската). Хъбът, картите,
   „Още видеа“ и VideoObject се строят сами; тестът до компонентите пази
   дължините и връзките.
   ===================================================================== */

export type TemaVideo = "sluzhiteli" | "klienti" | "dokumenti" | "nachalo";

export const TEMI_VIDEO: { kluch: TemaVideo; ime: string; opisanie: string }[] = [
  {
    kluch: "sluzhiteli",
    ime: "AI служители и гласови агенти",
    opisanie: "Как изглежда AI, който поема цяла роля: вдига телефона, пише оферти, следи рекламите.",
  },
  {
    kluch: "klienti",
    ime: "Клиенти и запитвания",
    opisanie: "Пощата сутрин, лошият отзив, офертата и сайтът ти през очите на клиент.",
  },
  {
    kluch: "dokumenti",
    ime: "Документи и числа",
    opisanie: "Фактури, договор и таблица с продажби, дадени на AI с предварително скрити грешки.",
  },
  {
    kluch: "nachalo",
    ime: "Откъде да започнеш",
    opisanie: "Кой AI да отвориш, какво да му дадеш първо и докъде да му вярваш.",
  },
];

/** Един ред от таблото: какво имаше за намиране и кой го намери. */
export type RedTablo = { ime: string; belezhka?: string; ok: boolean[] };

export type FilmBlok =
  | Exclude<GuideBlock, { type: "video" } | { type: "iztochnici" }>
  /** Готов текст за копиране в ChatGPT, Claude или Gemini. */
  | { type: "prompt"; ime?: string; text: string }
  /** Резултатът от теста: ред по ред, колона по колона. */
  | { type: "tablo"; zaglavie: string; koloni: string[]; redove: RedTablo[]; belezhka?: string };

export type FilmRazdel = { id: string; h2: string; blocks: FilmBlok[] };

export type Film = {
  slug: string;
  youtubeId: string;
  /** H1 на страницата: с думите, които хората търсят. */
  zaglavie: string;
  /** <title>, до 60 знака. */
  metaTitle: string;
  /** Meta description и VideoObject.description, 120–160 знака. */
  description: string;
  /** Датата на качване в YouTube, ГГГГ-ММ-ДД. */
  kacheno: string;
  /** Същият момент с час и зона, както го дава YouTube: иска го VideoObject. */
  kachenoV: string;
  sekundi: number;
  tema: TemaVideo;
  /** Стълбът (страницата на услугата) от lib/seo/klasteri.ts. */
  stalb: string;
  /** Slug на ръководството по темата. */
  rakovodstvo: string;
  /** Кое във видеото е направено с AI (EU AI Act, чл. 50). Празно = нищо. */
  ai: ("глас" | "видео" | "музика")[];
  /** Кой от кадрите на YouTube е плакатът: без стойност = корицата на видеото. */
  kadar?: 1 | 2 | 3;
  /** Прекият отговор, стои до плейъра. */
  nakratko: string;
  /** Как е правен тестът и кои данни са измислени: видимо до плейъра. */
  uslovia: string;
  razdeli: FilmRazdel[];
  /** `provereno` се пише, когато е сверен преди IZTOCHNICI_PROVERENI. */
  iztochnici: { ime: string; url: string; provereno?: string }[];
};

/** Датата, на която източниците са отворени и сверени. */
export const IZTOCHNICI_PROVERENI = "2026-12-24";

/** Всички филми, най-новите първи. */
export const FILMI: Film[] = [...SLUZHITELI, ...KLIENTI, ...DOKUMENTI, ...NACHALO].sort((a, b) =>
  b.kacheno.localeCompare(a.kacheno),
);

export function getFilm(slug: string): Film | undefined {
  return FILMI.find((f) => f.slug === slug);
}

export const patFilm = (f: Pick<Film, "slug">) => `/video/${f.slug}`;

/** Плакатът в YouTube (1280×720). */
export function plakatFilm(f: Pick<Film, "youtubeId" | "kadar">): string {
  return `https://i.ytimg.com/vi/${f.youtubeId}/maxres${f.kadar ?? "default"}.jpg`;
}

export function filmiPoTema(tema: TemaVideo): Film[] {
  return FILMI.filter((f) => f.tema === tema);
}

/** За стълбовете и ръководствата: филмите по тяхната тема. */
export const filmiZaStalb = (path: string): Film[] => FILMI.filter((f) => f.stalb === path);
export const filmiZaRakovodstvo = (slug: string): Film[] => FILMI.filter((f) => f.rakovodstvo === slug);

/** Филмът на едно YouTube видео, ако има своя страница тук. */
export const filmPoYoutube = (id: string): Film | undefined => FILMI.find((f) => f.youtubeId === id);

/** Трите филма на началната: телефонът, ролите във фирмата и офертите. */
export const FILMI_NACHALNA: Film[] = [
  "glasov-ai-agent-ot-obazhdane-do-crm",
  "ai-sluzhiteli-pet-roli",
  "oferta-s-ai-ot-belezhka",
].map((s) => FILMI.find((f) => f.slug === s)!);

/** „Още видеа“: първо същата тема, после същият стълб, после най-новите. */
export function srodniFilmi(f: Film, broi = 3): Film[] {
  const tezhest = (x: Film) => (x.tema === f.tema ? 2 : 0) + (x.stalb === f.stalb ? 1 : 0);
  return FILMI.filter((x) => x.slug !== f.slug)
    .sort((a, b) => tezhest(b) - tezhest(a))
    .slice(0, broi);
}

/** Адресите за картата на сайта, готови за app/sitemap.ts. */
export function videoZaKartata(): { url: string; lastModified: string }[] {
  return [
    { url: abs("/video"), lastModified: FILMI[0].kacheno },
    ...FILMI.map((f) => ({ url: abs(patFilm(f)), lastModified: f.kacheno })),
  ];
}

/** 754 → „12:34“. */
export function dalzhina(sekundi: number): string {
  return `${Math.floor(sekundi / 60)}:${String(sekundi % 60).padStart(2, "0")}`;
}

/** Четимият текст на един блок, без синтаксиса на връзките. */
export function tekstNaFilmBlok(b: FilmBlok): string {
  if (b.type === "prompt") return b.text;
  if (b.type === "tablo") return [b.zaglavie, ...b.redove.flatMap((r) => [r.ime, r.belezhka ?? ""]), b.belezhka ?? ""].join(" ");
  return tekstNaBlok(b);
}

/** Думите на страницата за самия филм: без менюто, картите и източниците. */
export function dumiFilm(f: Film): number {
  const tekst = [f.nakratko, f.uslovia, ...f.razdeli.flatMap((r) => [r.h2, ...r.blocks.map(tekstNaFilmBlok)])];
  return tekst.map(bezVrazki).join(" ").split(/\s+/).filter((d) => /[\p{L}\d]/u.test(d)).length;
}
