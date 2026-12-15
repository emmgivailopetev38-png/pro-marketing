import type { Avtomatizacia, Grupa } from "./avtomatizacii-danni";

/** Малки букви, без ударения и излишни интервали — за търсачката. */
export function normalizirai(t: string): string {
  return t.toLocaleLowerCase("bg").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
}

function tekstNa(a: Avtomatizacia, g: Grupa): string {
  return normalizirai([g.zaglavie, g.opisanie, a.ime, a.zaKogo, a.bolka, a.kakvoPravi, a.primer, a.dokazatelstvo ?? "", a.nivo ?? ""].join(" "));
}

/**
 * Търсачката на „Какво автоматизираме“: всяка дума от заявката трябва да я има някъде
 * в картата (или в групата ѝ). Празна заявка → всичко. Празните групи отпадат.
 */
export function filtrirai(grupi: readonly Grupa[], zayavka: string): Grupa[] {
  const dumi = normalizirai(zayavka).split(" ").filter(Boolean);
  if (dumi.length === 0) return [...grupi];
  return grupi
    .map((g) => ({ ...g, neshta: g.neshta.filter((a) => dumi.every((d) => tekstNa(a, g).includes(d))) }))
    .filter((g) => g.neshta.length > 0);
}

/** Колко неща има общо в групите. */
export function broiNeshta(grupi: readonly Grupa[]): number {
  return grupi.reduce((s, g) => s + g.neshta.length, 0);
}

/** Линкът към демото е само http(s) — друго не се показва. */
export function bezopasenLink(url: string | undefined): string | null {
  if (!url) return null;
  return /^https?:\/\/\S+$/i.test(url.trim()) ? url.trim() : null;
}
