/* Кои ръководства се предлагат в едно ръководство.
   · kartiVTeksta: картите „Още едно ръководство“ между абзаците. Първо `related`
     (избрани на ръка), после тези, които сочат насам, после същата тема и стълб.
     До 24.12.2026 първи бяха другите от стълба и застрахователният брокер
     получаваше карта към строителна фирма.
   · prodalzhava: „Продължава в“ накрая, без вече показаните горе. */
import { GUIDES, getGuide, relatedFor, type Guide } from "@/lib/seo/guides";
import { klasterZa } from "@/lib/seo/klasteri";

/** Всички останали, най-близките първи. Далечните (друга тема и друг стълб) ги няма. */
export function sasedi(slug: string): Guide[] {
  const svoi = klasterZa(slug);
  const blizost = (g: Guide) => {
    const k = klasterZa(g.slug);
    if (!k || !svoi) return 0;
    const stalb = k.stalb === svoi.stalb;
    const tema = k.tema === svoi.tema;
    return stalb && tema ? 3 : stalb ? 2 : tema ? 1 : 0;
  };
  const izbrani = [...(getGuide(slug)?.related ?? []).map(getGuide), ...relatedFor(slug)];
  const blizki = GUIDES.filter((g) => blizost(g) > 0).sort((a, b) => blizost(b) - blizost(a));
  return [...new Set([...izbrani, ...blizki])].filter((g): g is Guide => Boolean(g) && g!.slug !== slug);
}

export function kartiVTeksta(slug: string, broi: number): Guide[] {
  return sasedi(slug).slice(0, broi);
}

export function prodalzhava(slug: string, veche: Guide[], broi = 4): Guide[] {
  const vsichki = sasedi(slug);
  return [...vsichki.filter((g) => !veche.includes(g)), ...veche].slice(0, broi);
}
