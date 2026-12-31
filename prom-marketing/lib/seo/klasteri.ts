import { GUIDES, type Guide } from "@/lib/seo/guides";

/* =====================================================================
   Клъстерите: кое ръководство към кой стълб принадлежи.

   ЗАЩО: одитът от 24.12.2026 намери нула връзки от стълбовете (страниците
   на услугите) към ръководствата и нула връзки в текста на ръководствата.
   Google беше индексирал 9 от 68 страници, защото няма по какво да стигне
   до останалите. Тази карта храни:

   · блока „Ръководства по темата“ на всеки стълб (стълб → ръководства);
   · реда „Част от: <стълб>“ и корицата на всяко ръководство;
   · филтъра по тема в /rakovodstva;
   · „Картата на AI системата“.

   Едно ръководство има ЕДИН главен стълб (`stalb`) и по желание още
   (`oshte`). Тестът до файла гърми, ако ръководство остане без ред тук.
   ===================================================================== */

export type Tema = "osnovi" | "ceni" | "kanali" | "bransh";

/** Темите за филтъра в /rakovodstva, в реда, в който се показват. */
export const TEMI: { kluch: Tema; ime: string }[] = [
  { kluch: "osnovi", ime: "Основи" },
  { kluch: "ceni", ime: "Цени и избор" },
  { kluch: "kanali", ime: "Телефон, чат и сайт" },
  { kluch: "bransh", ime: "По бранш" },
];

export type Stalb = { path: string; ime: string };

/**
 * Стълбовете, към които се връзват ръководства. Имената са като в менюто.
 * /kibersigurnost (26.12.2026) нарочно не е тук: още няма ръководство по темата,
 * а всеки стълб в списъка трябва да има поне 2. Влиза с първите си ръководства.
 */
export const STALBOVE: Stalb[] = [
  { path: "/ai-avtomatizacia", ime: "AI автоматизация" },
  { path: "/ai-agenti", ime: "AI агенти" },
  { path: "/ai-chatbot", ime: "AI чатбот" },
  { path: "/ai-crm", ime: "AI CRM система" },
  { path: "/glasov-ai-agent", ime: "Гласов AI агент" },
  { path: "/ai-marketing", ime: "AI маркетинг" },
];

export type Klaster = {
  /** Главният стълб (път от STALBOVE). */
  stalb: string;
  /** Още стълбове, на които ръководството е по темата. */
  oshte?: string[];
  /** Браншовото демо, ако има такова на сайта. */
  demo?: string;
  tema: Tema;
};

export const KLASTER: Record<string, Klaster> = {
  // ── Основи ──────────────────────────────────────────────────────────
  "ai-avtomatizacia-rakovodstvo": { stalb: "/ai-avtomatizacia", tema: "osnovi" },
  "kakvo-e-ai-agent": { stalb: "/ai-agenti", oshte: ["/ai-avtomatizacia"], tema: "osnovi" },
  "kak-da-avtomatiziram-biznesa-si": { stalb: "/ai-avtomatizacia", tema: "osnovi" },
  "eu-ai-act-za-malak-biznes": { stalb: "/ai-avtomatizacia", oshte: ["/glasov-ai-agent", "/ai-chatbot"], tema: "osnovi" },
  "optimizacia-za-ai-tarsachki": { stalb: "/ai-marketing", tema: "osnovi" },

  // ── Цени и избор ────────────────────────────────────────────────────
  "kolko-struva-ai-avtomatizacia": { stalb: "/ai-avtomatizacia", tema: "ceni" },
  "kolko-struva-chatbot": { stalb: "/ai-chatbot", tema: "ceni" },
  "ai-agencia-balgaria-izbor": { stalb: "/ai-avtomatizacia", tema: "ceni" },
  "chatgpt-sam-ili-agencia": { stalb: "/ai-avtomatizacia", oshte: ["/ai-agenti"], tema: "ceni" },
  "n8n-make-ili-agencia": { stalb: "/ai-avtomatizacia", tema: "ceni" },
  "ai-agent-ili-chatbot": { stalb: "/ai-agenti", oshte: ["/ai-chatbot"], tema: "ceni" },
  "ai-za-schetovoditel-vs-softuer": { stalb: "/ai-avtomatizacia", demo: "/demo/schetovodstvo", tema: "ceni" },

  // ── Телефон, чат и сайт ─────────────────────────────────────────────
  "propusnatite-obazhdania": { stalb: "/glasov-ai-agent", tema: "kanali" },
  "propusnati-zapitvania-ot-sayta": { stalb: "/ai-chatbot", oshte: ["/ai-crm"], tema: "kanali" },
  "ai-chatbot-facebook-instagram": { stalb: "/ai-chatbot", oshte: ["/ai-marketing"], tema: "kanali" },

  // ── По бранш ────────────────────────────────────────────────────────
  "ai-za-schetovodna-kantora": { stalb: "/ai-avtomatizacia", demo: "/demo/schetovodstvo", tema: "bransh" },
  "ai-za-hotel-i-restorant": { stalb: "/glasov-ai-agent", oshte: ["/ai-chatbot"], demo: "/demo/hotel", tema: "bransh" },
  "ai-za-klinika-i-kabinet": { stalb: "/glasov-ai-agent", tema: "bransh" },
  "ai-za-imoten-broker": { stalb: "/ai-crm", tema: "bransh" },
  "ai-za-zastrahovatelen-broker": { stalb: "/ai-crm", tema: "bransh" },
  "ai-za-avtoservice": { stalb: "/glasov-ai-agent", tema: "bransh" },
  "ai-za-onlain-magazin": { stalb: "/ai-chatbot", demo: "/demo/shop", tema: "bransh" },
  "ai-za-transportna-firma": { stalb: "/ai-avtomatizacia", demo: "/demo/transport", tema: "bransh" },
  "ai-za-salon-i-fitnes": { stalb: "/glasov-ai-agent", oshte: ["/ai-chatbot"], tema: "bransh" },
  "ai-za-stroitelna-firma": { stalb: "/ai-crm", oshte: ["/ai-avtomatizacia"], tema: "bransh" },
  "ai-za-advokatska-kantora": { stalb: "/glasov-ai-agent", oshte: ["/ai-agenti"], tema: "bransh" },
};

/** Клъстерът на едно ръководство (или undefined, ако още няма ред). */
export function klasterZa(slug: string): Klaster | undefined {
  return KLASTER[slug];
}

/** Главният стълб на едно ръководство: път + име като в менюто. */
export function stalbZa(slug: string): Stalb | undefined {
  const k = KLASTER[slug];
  return k ? STALBOVE.find((s) => s.path === k.stalb) : undefined;
}

/**
 * Ръководствата по темата на един стълб: първо тези, на които той е главен,
 * после тези, на които е допълнителен. Вътре във всяка група най-новите
 * (по `updated`) са първи.
 */
export function rakovodstvaZa(path: string): Guide[] {
  const poData = (a: Guide, b: Guide) => b.updated.localeCompare(a.updated);
  const glavni = GUIDES.filter((g) => KLASTER[g.slug]?.stalb === path).sort(poData);
  const oshte = GUIDES.filter((g) => KLASTER[g.slug]?.oshte?.includes(path)).sort(poData);
  return [...glavni, ...oshte];
}

/** Ръководствата от една тема, най-новите първи. */
export function rakovodstvaPoTema(tema: Tema): Guide[] {
  return GUIDES.filter((g) => KLASTER[g.slug]?.tema === tema).sort((a, b) => b.updated.localeCompare(a.updated));
}
