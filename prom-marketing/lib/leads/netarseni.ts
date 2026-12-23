/**
 * „Нетърсени Meta лийдове“: едно правило за трите табла (/admin, /admin/jarvis, /admin/deck).
 *
 * До 23.12.2026 броячите четяха колона за обработка в meta_leads, която никога не е
 * съществувала: заявката връщаше грешка, никой не я четеше и таблото винаги пишеше
 * „обработени“. Вярното правило се чете от картона: Meta лийд, който още е на етап „lead“
 * (без нито едно обаждане) и е дошъл в последните 30 дни.
 *
 * Чисти функции, без база.
 */
export const NETARSENI_DNI = 30;

export interface NetarsenVhod {
  source: string | null;
  stage: string;
  created_at: string;
}

/** Границата „последните 30 дни“ като ISO: за .gte("created_at", …) и за сметката тук. */
export function netarseniOt(now: Date = new Date()): string {
  return new Date(now.getTime() - NETARSENI_DNI * 24 * 60 * 60 * 1000).toISOString();
}

export function eNetarsenMeta(c: NetarsenVhod, now: Date = new Date()): boolean {
  // Сравнява се по време, а не като текст: базата връща „+00:00“ и микросекунди.
  return c.source === "meta_lead" && c.stage === "lead" && Date.parse(c.created_at) >= Date.parse(netarseniOt(now));
}

export function broiNetarseniMeta(contacts: readonly NetarsenVhod[], now: Date = new Date()): number {
  return contacts.filter((c) => eNetarsenMeta(c, now)).length;
}
