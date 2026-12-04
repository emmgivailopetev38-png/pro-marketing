import { describe, expect, it } from "vitest";
import { dalzhimoSled, denIme, prozorec, sglobiSled, sledTekst, sofiaChas, sofiaPolunosht, variantZa, vPoredicata, zashtoNe, type Sastoyanie } from "./sled-uebinara";

const START = "2026-12-03T19:00:00+02:00"; // четвъртък (второто издание, преместено от 06.12)
const T = (iso: string) => new Date(iso).getTime();

const chist: Sastoyanie = {
  email: "maria@abv.bg",
  full_name: "Мария Иванова",
  stage: "new",
  followup_status: null,
  zapisalChas: false,
  otpisan: false,
  akademia: false,
  ekip: false,
  opiti: [],
  dnesImaPismo: false,
};

describe("времето спрямо датата на уебинара", () => {
  it("П1 пт 10:30, П2 сб 19:00, П3 нд 12:30 (българско време)", () => {
    expect(prozorec(1, START).ot).toBe(T("2026-12-04T10:30:00+02:00"));
    expect(prozorec(2, START).ot).toBe(T("2026-12-05T19:00:00+02:00"));
    expect(prozorec(3, START).ot).toBe(T("2026-12-06T12:30:00+02:00"));
  });

  it("лятното време се смята правилно", () => {
    expect(sofiaChas("2027-06-06T19:00:00+03:00", 1, "10:30")).toBe(T("2027-06-07T10:30:00+03:00"));
  });

  it("полунощ в София", () => {
    expect(sofiaPolunosht(T("2026-12-04T10:30:00+02:00"))).toBe(T("2026-12-04T00:00:00+02:00"));
  });

  it("имената на дните", () => {
    expect(denIme(T(START))).toBe("четвъртък");
    expect(denIme(prozorec(3, START).ot)).toBe("неделя");
    expect(denIme(T("2026-11-29T19:00:00+02:00"))).toBe("неделя");
  });

  it("дължимото писмо: само в прозореца и само веднъж", () => {
    expect(dalzhimoSled(T("2026-12-04T10:00:00+02:00"), new Set(), START)).toBeNull();
    expect(dalzhimoSled(T("2026-12-04T10:31:00+02:00"), new Set(), START)).toBe(1);
    expect(dalzhimoSled(T("2026-12-04T10:31:00+02:00"), new Set([1]), START)).toBeNull();
    expect(dalzhimoSled(T("2026-12-04T22:00:00+02:00"), new Set(), START)).toBeNull();
    expect(dalzhimoSled(T("2026-12-05T19:05:00+02:00"), new Set(), START)).toBe(2);
    expect(dalzhimoSled(T("2026-12-06T12:35:00+02:00"), new Set(), START)).toBe(3);
    expect(dalzhimoSled(T("2026-12-06T20:00:00+02:00"), new Set(), START)).toBeNull();
    expect(vPoredicata(T("2026-12-03T21:00:00+02:00"), START)).toBe(false);
    expect(vPoredicata(T("2026-12-05T12:00:00+02:00"), START)).toBe(true);
  });
});

describe("кой получава", () => {
  it("обикновеният записан — да", () => expect(zashtoNe(chist)).toBeNull());
  it("със записан час — не", () => expect(zashtoNe({ ...chist, zapisalChas: true })).toBe("записал час"));
  it("клиент, оферта, загубен — не", () => {
    for (const stage of ["won", "offer_sent", "negotiating", "lost"]) expect(zashtoNe({ ...chist, stage })).not.toBeNull();
  });
  it("незаинтересован или отказ по телефона — не", () => {
    expect(zashtoNe({ ...chist, followup_status: "not_interested" })).not.toBeNull();
    expect(zashtoNe({ ...chist, opiti: [{ activity_type: "call", outcome: "not_interested" }] })).not.toBeNull();
    expect(zashtoNe({ ...chist, opiti: [{ activity_type: "call", outcome: "dq" }] })).not.toBeNull();
  });
  it("отписан, Академията, екипът, тестове — не", () => {
    expect(zashtoNe({ ...chist, otpisan: true })).not.toBeNull();
    expect(zashtoNe({ ...chist, akademia: true })).not.toBeNull();
    expect(zashtoNe({ ...chist, ekip: true })).not.toBeNull();
    expect(zashtoNe({ ...chist, email: "test123@gmail.com" })).not.toBeNull();
    expect(zashtoNe({ ...chist, email: "x@promarketing.pw" })).not.toBeNull();
    expect(zashtoNe({ ...chist, full_name: "Тест Тестов" })).not.toBeNull();
  });
  it("един имейл на ден", () => expect(zashtoNe({ ...chist, dnesImaPismo: true })).not.toBeNull());
});

describe("„не сме го чули“", () => {
  it("без опит → не успяхме да се чуем", () => expect(variantZa([])).toBe("nechuti"));
  it("звъняхме, не вдигна → звъняхме", () => {
    expect(variantZa([{ activity_type: "call", outcome: "no_answer" }])).toBe("zvanyahme");
    expect(variantZa([{ activity_type: "voice_outbound", outcome: null }])).toBe("zvanyahme");
  });
  it("чули сме се → без ред", () => {
    expect(variantZa([{ activity_type: "call", outcome: "talked" }])).toBeNull();
    expect(variantZa([{ activity_type: "meeting", outcome: null }])).toBeNull();
  });
});

describe("текстовете", () => {
  const vsichki = [
    sledTekst(1, { pateka: "gledal", fullName: "Мария Иванова", startIso: START }),
    sledTekst(1, { pateka: "propusnal", fullName: "Мария Иванова", startIso: START }),
    sledTekst(1, { pateka: "neyasno", fullName: "Мария Иванова", startIso: START }),
    sledTekst(2, { variant: null, fullName: "Мария", startIso: START }),
    sledTekst(2, { variant: "zvanyahme", fullName: "Мария", startIso: START }),
    sledTekst(2, { variant: "nechuti", fullName: "Мария", startIso: START }),
    sledTekst(3, { variant: null, fullName: "Мария", startIso: START }),
    sledTekst(3, { variant: "zvanyahme", fullName: "Мария", startIso: START }),
    sledTekst(3, { variant: "nechuti", fullName: "Мария", startIso: START }),
  ];

  it("без незаменени полета, без дълги тирета, с линка и подписа", () => {
    for (const { tema, tyalo } of vsichki) {
      expect(`${tema}\n${tyalo}`).not.toMatch(/[{}]|—/);
      expect(tyalo).toContain("ivailopetev.com/razgovor");
      expect(tyalo).toContain("Ивайло Петев\n🌐 ivailopetev.com");
      expect(tyalo.startsWith("Здравей, Мария,")).toBe(true);
      expect(tyalo).not.toMatch(/гарант|\d+\s?(€|евро|лв)/i);
    }
  });

  it("денят и крайният ден са от датата", () => {
    expect(vsichki[0].tyalo).toContain("до неделя вечер");
    expect(vsichki[1].tema).toBe("Какво пропусна в четвъртък");
  });

  it("редът „не сме се чули“ стои първи", () => {
    expect(vsichki[4].tyalo).toContain("Здравей, Мария,\n\nЕкипът ми ти звъня");
    expect(vsichki[8].tyalo).toContain("Здравей, Мария,\n\nПо телефона така и не се чухме");
    expect(vsichki[6].tyalo).toContain("P.S. След днес звъним само на записаните.");
  });

  it("04.12: П2/П3 без „дали е за теб“, без деня на уебинара (тръгват и до 29.11), с 22:00 и номера на писмото", () => {
    for (const { tema, tyalo } of vsichki.slice(3)) {
      expect(`${tema}\n${tyalo}`).not.toMatch(/пасва|за теб\b|дали |ако изобщо|четвъртък|неделя/i);
      expect(`${tema}\n${tyalo}`).toContain("22:00");
    }
    expect(vsichki[3].tyalo).toContain("ivailopetev.com/razgovor?v=e2");
    expect(vsichki[3].tyalo).toContain("40 секунди");
    expect(vsichki[3].tyalo).toContain("Кати");
    expect(vsichki[6].tyalo).toContain("ivailopetev.com/razgovor?v=e3");
    expect(vsichki[6].tyalo).toContain("изпълниш всичко и идваш на срещите");
    expect(vsichki[0].tyalo).toContain("ivailopetev.com/razgovor?v=e1");
  });

  it("без име — „Здравей,“", () => {
    expect(sledTekst(2, { fullName: null, startIso: START }).tyalo.startsWith("Здравей,\n")).toBe(true);
  });

  it("HTML: линкът е чист https, отписването е линк", () => {
    const m = sglobiSled(2, { fullName: "Мария", otpisvane: "https://ivailopetev.com/api/uebinar/otpisvane?k=x.y", startIso: START });
    expect(m.html).toContain('<a href="https://ivailopetev.com/razgovor?v=e2"');
    expect(m.html).toContain("отпиши ме");
    expect(m.html).not.toContain("google.com/url");
  });
});
