import { describe, expect, it } from "vitest";
import { storiesByContact, storyText, type StoryRow } from "./istoria-rules";

const row = (contact_id: string, at: string, metadata: Record<string, unknown> | null, title = "Говорихме · чуване пак"): StoryRow => ({
  contact_id,
  activity_type: "call",
  title,
  occurred_at: at,
  created_by: "Сезер",
  metadata,
});

describe("История на лийда — разказът към изхода", () => {
  it("изход от опашката: точно написаното в полето", () => {
    expect(storyText({ metadata: { outcome: "talked", note: "  Има салон, иска да види цени. Възражение: няма време.  " } })).toBe(
      "Има салон, иска да види цени. Възражение: няма време."
    );
  });

  it("изход без разказ не е история", () => {
    expect(storyText({ metadata: { outcome: "no_answer", note: null } })).toBeNull();
    expect(storyText({ metadata: null })).toBeNull();
  });

  it("„Записах разговор“ от продажбите: полетата на дневника на редове", () => {
    expect(storyText({ metadata: { kind: "dnevnik", talked: "за офертата", they_promised: "ще прати лого", happened: "", next_step: "среща в чт" } })).toBe(
      "Какво говорихме: за офертата\nТой обеща: ще прати лого\nСледваща стъпка: среща в чт"
    );
  });

  it("по картон, най-новата отгоре, с изхода и автора; без разказ се прескача", () => {
    const m = storiesByContact([
      row("a", "2026-11-28T10:00:00Z", { note: "стара" }),
      row("a", "2026-11-30T10:00:00Z", { note: "нова" }, "🗣 Говорихме · без среща засега"),
      row("a", "2026-11-29T10:00:00Z", { outcome: "no_answer" }, "Не вдигна"),
      row("b", "2026-11-30T09:00:00Z", { note: "друг" }),
    ]);
    expect(m.get("a")).toEqual([
      { at: "2026-11-30T10:00:00Z", by: "Сезер", title: "🗣 Говорихме · без среща засега", text: "нова" },
      { at: "2026-11-28T10:00:00Z", by: "Сезер", title: "Говорихме · чуване пак", text: "стара" },
    ]);
    expect(m.get("b")).toHaveLength(1);
  });

  it("таванът на картата", () => {
    const rows = Array.from({ length: 8 }, (_, i) => row("a", `2026-11-${String(10 + i).padStart(2, "0")}T10:00:00Z`, { note: `р${i}` }));
    expect(storiesByContact(rows, 5).get("a")).toHaveLength(5);
  });
});
