/**
 * „📋 Текст за Viber група“ на картата на записана среща в „💜 Срещите“ (15.12.2026):
 * готовият първи текст за групата с лийда. Само копиране, без запис в базата.
 */
const TZ = "Europe/Sofia";

/** Първото име („Иван Петров“ → „Иван“); празно → „Здравейте!“ без име. */
export function parvoIme(ime: string | null | undefined): string {
  return (ime ?? "").trim().split(/\s+/)[0] ?? "";
}

/** Денят, датата и часът по софийско време: { den: "сряда", data: "16.12", chas: "14:00" }. */
export function denDataChas(iso: string): { den: string; data: string; chas: string } {
  const d = new Date(iso);
  const den = d.toLocaleDateString("bg-BG", { weekday: "long", timeZone: TZ });
  const data = d.toLocaleDateString("bg-BG", { day: "2-digit", month: "2-digit", timeZone: TZ }).replace(/\s*г\.?$/, "");
  const chas = d.toLocaleTimeString("bg-BG", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: TZ });
  return { den, data, chas };
}

export function viberGrupaTekst(s: { name: string | null; whenIso: string; closer: string | null; meetingUrl: string | null }): string {
  const ime = parvoIme(s.name);
  const { den, data, chas } = denDataChas(s.whenIso);
  const s_kogo = (s.closer ?? "").trim() || "Ивайло";
  const pozdrav = ime ? `Здравейте, ${ime}!` : "Здравейте!";
  const link = (s.meetingUrl ?? "").trim();
  const imaLink = /^https?:\/\//i.test(link);
  const kraj = imaLink ? "Линкът за срещата е на долния ред, а в деня ще Ви напомним тук." : "Тук ще Ви пратим линка и напомняне в деня.";
  const redove = [`${pozdrav} Това е групата за срещата ни на ${den}, ${data} в ${chas} ч. с ${s_kogo} от ProMarketing. ${kraj}`];
  if (imaLink) redove.push(link);
  redove.push("🌐 promarketing.pw");
  return redove.join("\n");
}
