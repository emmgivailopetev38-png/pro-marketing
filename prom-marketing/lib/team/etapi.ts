/**
 * Етапът на картона с думи за екипа — един речник за /ekip (15.12.2026, картонът на лийда).
 * Думите са тези от търсачката в картата за звънене (components/ekip/LeadCard.tsx),
 * за да казват едно и също навсякъде. Без "server-only" — ползват го и клиентски части.
 */
export const ETAP_LABEL: Record<string, string> = {
  lead: "нов лийд",
  contacted: "говорено",
  discovery: "среща уговорена",
  presentation_sent: "презентация пратена",
  offer_sent: "оферта пратена",
  negotiating: "преговори",
  won: "клиент",
  lost: "отказал / затворен",
};

/** „won“ → „клиент“; непознат етап — както е; празен — „—“. */
export function etapLabel(stage: string | null | undefined): string {
  const s = (stage ?? "").trim();
  if (!s) return "—";
  return ETAP_LABEL[s] ?? s;
}
