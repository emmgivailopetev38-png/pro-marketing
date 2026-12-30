import { VERTICALS } from "@/app/demo/verticals";
import { OTZIVI_VIDEA } from "@/lib/site/otzivi-videa";
import { KLIENTI_BRANSHOVE } from "@/lib/site/targovci-klienti";

/* Къде може да води линкът на афилиейта: само наши публични страници. От 30.12.2026 (Ивайло) календарът
   пак е цел: /chas е само избор на ден и час, а /prezentacia показва какво правим и също има календар.
   /booking не е сред тях: старите линкове натам отиват в презентацията. Личните демота
   (/demo/<бранш>/<име>) са за един човек и не влизат тук. */

export interface Cel {
  path: string;
  ime: string;
  grupa: "glavni" | "usluga" | "demo" | "video";
}

const GLAVNI: Cel[] = [
  { path: "/chas", ime: "📅 Записване на час", grupa: "glavni" },
  { path: "/prezentacia", ime: "📊 Презентация", grupa: "glavni" },
  { path: "/", ime: "🌐 Сайтът", grupa: "glavni" },
  { path: "/otzivi", ime: "🎬 Видео отзиви", grupa: "glavni" },
  { path: "/portfolio", ime: "🏆 Резултатите ни", grupa: "glavni" },
];

/** Страниците с услуги (Ивайло, 27.12.2026: личен линк и за определена страница). Пътищата са от менюто на сайта. */
export const USLUGI: Cel[] = [
  { path: "/ai-avtomatizacia", ime: "⚙️ Услуга: AI автоматизация", grupa: "usluga" },
  { path: "/glasov-ai-agent", ime: "📞 Услуга: Гласов AI агент", grupa: "usluga" },
  { path: "/ai-chatbot", ime: "💬 Услуга: AI чатбот", grupa: "usluga" },
  { path: "/ai-crm", ime: "🗂 Услуга: AI CRM система", grupa: "usluga" },
  { path: "/ai-agenti", ime: "🤖 Услуга: AI агенти", grupa: "usluga" },
  { path: "/ai-marketing", ime: "📣 Услуга: AI маркетинг", grupa: "usluga" },
  { path: "/kibersigurnost", ime: "🛡 Услуга: Киберсигурност", grupa: "usluga" },
];

function demota(): Cel[] {
  const m = new Map<string, Cel>();
  for (const b of KLIENTI_BRANSHOVE) if (b.demo && !m.has(b.demo)) m.set(b.demo, { path: b.demo, ime: `${b.emoji} Демо: ${b.ime}`, grupa: "demo" });
  for (const [k, v] of Object.entries(VERTICALS)) {
    const path = `/demo/${k}`;
    if (!m.has(path)) m.set(path, { path, ime: `🎁 Демо: ${v.name}`, grupa: "demo" });
  }
  return [...m.values()];
}

export const DEMOTA: Cel[] = demota();
export const VIDEA: Cel[] = OTZIVI_VIDEA.filter((v) => v.key !== "neli-kratko").map((v) => ({ path: `/otzivi#${v.karta.id}`, ime: `🎬 Видео: ${v.karta.who}`, grupa: "video" }));
export const CELI: Cel[] = [...GLAVNI, ...USLUGI, ...DEMOTA, ...VIDEA];

export function celPoPat(path: string | null | undefined): Cel | null {
  return CELI.find((c) => c.path === path) ?? null;
}
