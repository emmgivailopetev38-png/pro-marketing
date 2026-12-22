import { VERTICALS } from "@/app/demo/verticals";
import { OTZIVI_VIDEA } from "@/lib/site/otzivi-videa";
import { KLIENTI_BRANSHOVE } from "@/lib/site/targovci-klienti";

/* Къде може да води линкът на афилиейта: само наши публични страници. Личните демота
   (/demo/<бранш>/<име>) са за един човек и не влизат тук. */

export interface Cel {
  path: string;
  ime: string;
  grupa: "glavni" | "demo" | "video";
}

const GLAVNI: Cel[] = [
  { path: "/", ime: "🌐 Сайтът", grupa: "glavni" },
  { path: "/booking", ime: "📅 Безплатна консултация", grupa: "glavni" },
  { path: "/otzivi", ime: "🎬 Видео отзиви", grupa: "glavni" },
  { path: "/portfolio", ime: "🏆 Резултатите ни", grupa: "glavni" },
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
export const CELI: Cel[] = [...GLAVNI, ...DEMOTA, ...VIDEA];

export function celPoPat(path: string | null | undefined): Cel | null {
  return CELI.find((c) => c.path === path) ?? null;
}
