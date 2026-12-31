/**
 * „🔁 При друг клоузър“ — предстояща среща минава от единия клоузър при другия
 * (Ивайло, 31.12.2026: „направи така в системата да могат да се местят срещи от единия
 * клоузър на другия“). Часът остава същият; сменя се кой я води и в чия Meet стая е.
 *
 * Кой мести: Ивайло — всяка предстояща среща; клоузърът, сетърът и мениджърът — срещите
 * на екипа (същият кръг, който ги вижда в „📅 Календар“); консултантът само гледа.
 * Минала среща не се пипа — водещият ѝ е история (sreshta-closer-rules.ts).
 *
 * Чисти правила — без база, тестват се.
 */

export type KoyMesti = { kind: "owner" } | { kind: "member"; role: string; konsultant?: boolean };

/** Статусите, в които срещата още може да мине при друг клоузър. */
export const ZHIVI_ZA_MESTENE = ["accepted", "pending"] as const;
const ZHIVI = new Set<string>(ZHIVI_ZA_MESTENE);
const ROLI = new Set(["sales", "setter", "manager"]);

/** null = може; иначе — грешката за екрана. */
export function otkazPremestiKlouzar(
  kto: KoyMesti,
  s: { closerId: string | null; status: string; at: string },
  closerIds: ReadonlySet<string>,
  now: Date = new Date()
): string | null {
  if (kto.kind === "member") {
    if (kto.konsultant) return "Профилът ти е само за преглед — срещите ги мести екипът.";
    if (!ROLI.has(kto.role)) return "Нямаш права за това действие.";
    if (!s.closerId || !closerIds.has(s.closerId)) return "Тази среща не е на екипа — мести я Ивайло.";
  }
  if (!ZHIVI.has(s.status)) return "Срещата вече има отбелязан изход (или е отменена) — опресни страницата.";
  if (!(new Date(s.at).getTime() > now.getTime())) return "Срещата вече е минала — водещият ѝ не се сменя.";
  return null;
}

/** При кого може да отиде: клоузърите без сегашния водещ. */
export function celiZaKlouzar<T extends { id: string }>(closers: readonly T[], segaId: string | null): T[] {
  return closers.filter((c) => c.id !== segaId);
}

/** Живата среща на новия клоузър, която се застъпва с тази; null — свободен е. */
export function zastapvane<T extends { at: string; minutes: number }>(at: string, minutes: number, zaeti: readonly T[]): T | null {
  const s = new Date(at).getTime();
  const e = s + Math.max(1, minutes) * 60_000;
  return (
    zaeti.find((x) => {
      const bs = new Date(x.at).getTime();
      return bs < e && s < bs + Math.max(1, x.minutes) * 60_000;
    }) ?? null
  );
}

/**
 * Meet линкът, в който срещата трябва да мине при новия клоузър: неговият, ако има свой и
 * срещата е с друг. null — линкът не се пипа (няма свой линк или срещата вече е в неговата стая).
 */
export function novMeetLink(sega: string | null | undefined, naNoviya: string | null | undefined): string | null {
  const nov = (naNoviya ?? "").trim();
  if (!/^https:\/\/\S+$/.test(nov)) return null;
  return nov === (sega ?? "").trim() ? null : nov;
}

/** Първото име — за бутона („🔁 При Теодор“). */
export function parvoIme(ime: string): string {
  return ime.trim().split(/\s+/)[0] || ime.trim();
}

/** Какво вижда човекът, натиснал бутона, след преместването. */
export function porachkaSledPremestvane(a: {
  ime: string;
  koga: string;
  nov: string;
  novLink: boolean;
  pokanaKlouzar: boolean;
  pokanaChovek: boolean;
  imaImeil: boolean;
  izvanGrafika: boolean;
  kartonPriNego: boolean;
  /** срещата е през Cal.com ("da") или е влязла от календара и най-често е оттам ("mozhe") — старото събитие остава в календарите */
  prezCal?: false | "da" | "mozhe";
}): string {
  const nov = parvoIme(a.nov);
  const parts = [`Срещата с ${a.ime} (${a.koga}) вече е при ${nov}.`];
  parts.push(a.pokanaKlouzar ? `${nov} я получи в календара си и в CRM-а.` : `${nov} я вижда в „📅 Календар“ в CRM-а (покана по имейл не тръгна).`);
  if (a.novLink) {
    parts.push(
      a.pokanaChovek
        ? "Срещата е с неговия Meet линк — човекът получи новия линк по имейл."
        : a.imaImeil
          ? "Срещата е с неговия Meet линк, но писмото до човека не тръгна — прати му новия линк по телефона или Viber („💜 Съобщения за срещите“)."
          : "Срещата е с неговия Meet линк. Човекът няма имейл — прати му новия линк по телефона или Viber („💜 Съобщения за срещите“)."
    );
  }
  if (a.prezCal) {
    const otkade = a.prezCal === "da" ? "Срещата беше записана през Cal.com —" : "Срещата е влязла от календара. Ако е записана през Cal.com,";
    parts.push(
      a.novLink
        ? `${otkade} старото събитие остава в календарите със стария линк. Важи новият: кажи го на човека и по телефона или Viber.`
        : `${otkade} старото събитие остава и в календара на предишния клоузър.`
    );
  }
  if (a.kartonPriNego) parts.push("Картонът също е при него.");
  if (a.izvanGrafika) parts.push(`⚠️ Часът е извън графика на ${nov} — увери се, че може тогава.`);
  return parts.join(" ");
}
