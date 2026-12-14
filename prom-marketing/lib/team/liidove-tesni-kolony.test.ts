import { describe, expect, it } from "vitest";
import { LEAD_TOUCH_COLS, LEAD_TOUCH_META_KEYS, metadataOtKolony, summarizeLeadActivities, type LeadActivityRow, type LeadTouchDbRow } from "./liidove-rules";

/**
 * Скорост (15.12.2026): „Всички лийдове“ чете от metadata само LEAD_TOUCH_META_KEYS.
 * Тук: (1) обобщението с тесните колони е същото като с целия metadata;
 * (2) summarizeLeadActivities (и storyText) не четат друг ключ — нов ключ без
 * LEAD_TOUCH_META_KEYS би бил тихо празен на живо.
 */

const pylni: LeadActivityRow[] = [
  { contact_id: "a", activity_type: "call", title: "Говорихме", occurred_at: "2026-12-10T10:00:00Z", created_by: "Тео", metadata: { outcome: "talked", note: "  Иска оферта.  ", transcript: "x".repeat(5000) } },
  { contact_id: "a", activity_type: "call", title: "Не вдигна", occurred_at: "2026-12-09T10:00:00Z", created_by: "Тео", metadata: { outcome: "no_answer", note: null } },
  { contact_id: "a", activity_type: "call", title: "Пратен", occurred_at: "2026-12-08T10:00:00Z", created_by: "Тео", metadata: { outcome: "sent_to_webinar" } },
  { contact_id: "b", activity_type: "voice_call", title: "Ели", occurred_at: "2026-12-10T11:00:00Z", created_by: "eli", metadata: { duration_secs: 12, summary: "кратко" } },
  { contact_id: "b", activity_type: "voice_outbound", title: "Ели набира", occurred_at: "2026-12-10T10:59:00Z", created_by: "eli", metadata: null },
  { contact_id: "c", activity_type: "voice_call", title: "Ели", occurred_at: "2026-12-10T11:00:00Z", created_by: "eli", metadata: { duration_secs: 95 } },
  { contact_id: "d", activity_type: "meeting", title: "Записах среща", occurred_at: "2026-12-10T12:00:00Z", created_by: "Сезер", metadata: { outcome: "meeting", dq: true } },
  {
    contact_id: "e",
    activity_type: "call",
    title: "Дневник",
    occurred_at: "2026-12-10T13:00:00Z",
    created_by: "Жоро",
    metadata: { kind: "dnevnik", talked: "за цените", they_promised: "лого", we_promised: "оферта", happened: "", next_step: "чт" },
  },
  { contact_id: "f", activity_type: "meeting_outcome", title: "DQ", occurred_at: "2026-12-10T14:00:00Z", created_by: "Жоро", metadata: { outcome: "dq" } },
];

/** Какво връща PostgREST за `ключ:metadata->ключ`: стойността или null, когато ключа го няма. */
function kakotoOtBazata(r: LeadActivityRow): LeadTouchDbRow {
  const out: LeadTouchDbRow = { contact_id: r.contact_id, activity_type: r.activity_type, title: r.title, occurred_at: r.occurred_at, created_by: r.created_by };
  for (const k of LEAD_TOUCH_META_KEYS) out[k] = r.metadata && k in r.metadata ? r.metadata[k] : null;
  return out;
}

describe("Всички лийдове · тесните колони от metadata", () => {
  it("обобщението е същото като с целия metadata", () => {
    const tesni = pylni.map(kakotoOtBazata).map(metadataOtKolony);
    expect(summarizeLeadActivities(tesni)).toEqual(summarizeLeadActivities(pylni));
  });

  it("обобщението не чете ключ извън LEAD_TOUCH_META_KEYS", () => {
    const procheteni = new Set<string>();
    const sledeni = pylni.map((r) => ({
      ...r,
      metadata: r.metadata
        ? new Proxy(r.metadata, {
            get(t, k) {
              if (typeof k === "string") procheteni.add(k);
              return Reflect.get(t, k);
            },
          })
        : r.metadata,
    }));
    summarizeLeadActivities(sledeni);
    for (const k of procheteni) expect(LEAD_TOUCH_META_KEYS as readonly string[]).toContain(k);
  });

  it("заявката взима ключовете с типа им (->), не като текст (->>)", () => {
    expect(LEAD_TOUCH_COLS).toContain("duration_secs:metadata->duration_secs");
    expect(LEAD_TOUCH_COLS).not.toContain("->>");
  });

  it("липсващ или null ключ не влиза в metadata", () => {
    const r = metadataOtKolony({ contact_id: "x", activity_type: "call", title: null, occurred_at: "2026-12-10T10:00:00Z", created_by: null, outcome: null, dq: false });
    expect(r.metadata).toEqual({ dq: false });
  });
});
