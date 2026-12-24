import { GUIDES, relatedFor, type Guide } from "@/lib/seo/guides";
import { KLASTER, STALBOVE, rakovodstvaZa } from "@/lib/seo/klasteri";

/* =====================================================================
   Кои ръководства се показват при стълбовете.

   · rakovodstvaZaBlok: блокът „Ръководства по темата“. Първо своите на
     стълба, после най-близките: свързаните с тях, накрая същата тема.
     Така всеки стълб има поне толкова връзки, колкото искаме (24.12.2026
     връзките от услугите към ръководствата бяха нула).
   · rakovodstvaNaKartata: по 2-3 под всяка услуга в „Картата на AI
     системата“, без едно и също ръководство на две места.
   ===================================================================== */

export function rakovodstvaZaBlok(path: string, broi = 5): { karti: Guide[]; oshte: Guide[] } {
  const svoi = rakovodstvaZa(path);
  if (svoi.length >= broi) return { karti: svoi.slice(0, broi), oshte: svoi.slice(broi) };

  const vzeti = new Set(svoi.map((g) => g.slug));
  const temi = new Set(svoi.map((g) => KLASTER[g.slug]?.tema));
  const karti = [...svoi];
  const blizki = [...svoi.flatMap((g) => relatedFor(g.slug)), ...GUIDES.filter((g) => temi.has(KLASTER[g.slug]?.tema)), ...GUIDES];
  for (const g of blizki) {
    if (karti.length >= broi) break;
    if (vzeti.has(g.slug)) continue;
    vzeti.add(g.slug);
    karti.push(g);
  }
  return { karti, oshte: [] };
}

export function rakovodstvaNaKartata(naVseki: (path: string) => number): Record<string, Guide[]> {
  const vzeti = new Set<string>();
  const izhod: Record<string, Guide[]> = {};
  // Стълбовете с най-малко ръководства избират първи, иначе остават празни.
  const red = [...STALBOVE].sort((a, b) => rakovodstvaZa(a.path).length - rakovodstvaZa(b.path).length);
  for (const { path } of red) {
    const izbrani = rakovodstvaZa(path).filter((g) => !vzeti.has(g.slug)).slice(0, naVseki(path));
    izbrani.forEach((g) => vzeti.add(g.slug));
    izhod[path] = izbrani;
  }
  return izhod;
}
