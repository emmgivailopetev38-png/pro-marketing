import { describe, expect, it } from "vitest";
import { dueSequenceStep, optedOutIds } from "./lead-sequence-rules";
import { LEAD_SEQUENCE, NARACHNIK_FORM_IDS, VOICE_LEAD_SEQUENCE } from "./lead-steps";

const NARACHNIK_FORM = [...NARACHNIK_FORM_IDS][0];

describe("кое писмо е дължимо в крона", () => {
  it("първото писмо на лийд от формата на наръчника е наръчникът, не демотата", () => {
    const step = dueSequenceStep({ source: "meta_lead", ageDays: 0.4, formId: NARACHNIK_FORM });
    expect(step?.variant).toBe("narachnik");
    expect(step?.key).toBe("s1_lichno");
    expect(step?.subject).toContain("наръчника");
  });

  it("друга форма или без форма — демотата, както досега", () => {
    expect(dueSequenceStep({ source: "meta_lead", ageDays: 0.4, formId: "4166605913635626" })).toBe(LEAD_SEQUENCE[0]);
    expect(dueSequenceStep({ source: "meta_lead", ageDays: 0.4 })).toBe(LEAD_SEQUENCE[0]);
    expect(dueSequenceStep({ source: "website_form", ageDays: 0.4, formId: NARACHNIK_FORM })).toBe(LEAD_SEQUENCE[0]);
    expect(dueSequenceStep({ source: "voice_web", ageDays: 0.4 })).toBe(VOICE_LEAD_SEQUENCE[0]);
  });

  it("от ден 3 нататък стъпките са общите — и за наръчника (d3 / d7 / d11 от 11.12.2026)", () => {
    const s1 = new Set(["s1_lichno"]);
    const s12 = new Set(["s1_lichno", "s2_smetkata"]);
    const s123 = new Set(["s1_lichno", "s2_smetkata", "s3_demota"]);
    expect(dueSequenceStep({ source: "meta_lead", ageDays: 2.1, formId: NARACHNIK_FORM, sentKeys: s1 })).toBeNull();
    expect(dueSequenceStep({ source: "meta_lead", ageDays: 3.1, formId: NARACHNIK_FORM, sentKeys: s1 })?.key).toBe("s2_smetkata");
    expect(dueSequenceStep({ source: "meta_lead", ageDays: 7.1, formId: NARACHNIK_FORM, sentKeys: s12 })?.key).toBe("s3_demota");
    expect(dueSequenceStep({ source: "meta_lead", ageDays: 12, formId: NARACHNIK_FORM, sentKeys: s123 })?.key).toBe("s4_posledno");
  });

  it("пропуснат ден не губи писмо: идва ПЪРВОТО непратено, не последното дължимо (бъг 6)", () => {
    // ден 12, пратено е само s1 → s2, после s3, после s4 — по едно на ден
    expect(dueSequenceStep({ source: "meta_lead", ageDays: 12, sentKeys: new Set(["s1_lichno"]) })?.key).toBe("s2_smetkata");
  });

  it("под 20 часа след предишното ни писмо — нищо", () => {
    const sent = new Set(["s1_lichno"]);
    expect(dueSequenceStep({ source: "meta_lead", ageDays: 4, sentKeys: sent, hoursSinceLastEmail: 5 })).toBeNull();
    expect(dueSequenceStep({ source: "meta_lead", ageDays: 4, sentKeys: sent, hoursSinceLastEmail: 21 })?.key).toBe("s2_smetkata");
  });

  it("третото писмо не твърди, че сме му пратили демота — лийдът на наръчника не е получавал", () => {
    const s3 = dueSequenceStep({ source: "meta_lead", ageDays: 7.5, formId: NARACHNIK_FORM, sentKeys: new Set(["s1_lichno", "s2_smetkata"]) });
    const { html, text } = s3!.build("Иван", { contactId: "c1" });
    expect(html).not.toContain("които ти пратих");
    expect(text).not.toContain("които ти пратих");
  });
});

describe("„Спри писмата“", () => {
  it("бележката от страницата за отписване спира поредицата", () => {
    const ids = optedOutIds([
      { contact_id: "a", metadata: { email_opt_out: true } },
      { contact_id: "b", metadata: { email_opt_out: false } },
      { contact_id: "c", metadata: null },
    ]);
    expect([...ids]).toEqual(["a"]);
  });
});
