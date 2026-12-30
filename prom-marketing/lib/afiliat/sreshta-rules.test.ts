import { describe, expect, it } from "vitest";
import { MAX_SRESHTI_NA_DEN, eSlot, eZaSreshta, nadDnevniya, obediniChasove, otkazZaSreshta, poDni, pokaziZapishi, predlozhiChasove, saobshtenieZaChas, sreshtaAktivnost } from "./sreshta-rules";

describe("кой клиент може да получи час", () => {
  const k = { kak: "forma", sastoyanie: "priet", contact_id: "c1" } as const;
  it("само вписан от партньора, приет и с картон", () => {
    expect(eZaSreshta(k)).toBe(true);
    expect(eZaSreshta({ ...k, kak: "link" })).toBe(false);
    expect(eZaSreshta({ ...k, sastoyanie: "dublikat" })).toBe(false);
    expect(eZaSreshta({ ...k, contact_id: null })).toBe(false);
  });

  it("връзката в „Моите клиенти“ е само при „Ще му се обадим“ и „Говорихме с него“", () => {
    expect((["chaka", "govorihme"] as const).every((status) => pokaziZapishi({ kak: "forma", status }))).toBe(true);
    for (const status of ["dublikat", "zatvoren", "otkaz", "oferta", "sreshta", "mina_sreshta"] as const) expect(pokaziZapishi({ kak: "forma", status })).toBe(false);
    expect(pokaziZapishi({ kak: "link", status: "chaka" })).toBe(false);
  });

  const v = { proben: false, stage: "lead", followup_status: null, predstoyashta: null };
  it("отказите", () => {
    expect(otkazZaSreshta(v)).toBeNull();
    expect(otkazZaSreshta({ ...v, proben: true })).toMatch(/пробен/);
    expect(otkazZaSreshta({ ...v, stage: "won" })).toMatch(/затворен/);
    expect(otkazZaSreshta({ ...v, stage: "lost" })).toMatch(/се отказа/);
    expect(otkazZaSreshta({ ...v, followup_status: "not_interested" })).toMatch(/се отказа/);
    expect(otkazZaSreshta({ ...v, predstoyashta: "2027-01-05T14:00" })).toBe("Вече има записана среща на вторник, 5 януари, 14:00.");
  });

  it("до 10 срещи за денонощие", () => {
    expect(MAX_SRESHTI_NA_DEN).toBe(10);
    expect(nadDnevniya(9)).toBe(false);
    expect(nadDnevniya(10)).toBe(true);
  });
});

describe("часовете", () => {
  it("обединени, без повторения и без имена, по дни", () => {
    const ch = obediniChasove([{ slots: ["2027-01-06T12:00", "2027-01-05T14:00"] }, { slots: ["2027-01-05T14:00", "2027-01-05T10:00"] }]);
    expect(ch).toEqual(["2027-01-05T10:00", "2027-01-05T14:00", "2027-01-06T12:00"]);
    expect(poDni(ch)).toEqual([["2027-01-05", ["2027-01-05T10:00", "2027-01-05T14:00"]], ["2027-01-06", ["2027-01-06T12:00"]]]);
  });
  it("видът на часа от формата", () => {
    expect(eSlot("2027-01-05T14:00")).toBe(true);
    for (const x of ["", null, "2027-01-05", "2027-01-05T14:00:00Z"]) expect(eSlot(x)).toBe(false);
  });
});

describe("готовото съобщение за клиента", () => {
  it("кога, онлайн, 60 минути, линкът и сайтът на отделни редове", () => {
    const t = saobshtenieZaChas({ ime: "Петър Димитров", slot: "2027-01-05T14:00", meet: "https://meet.google.com/abc" });
    expect(t).toContain("Здравей, Петър!");
    expect(t).toContain("вторник, 5 януари, 14:00");
    expect(t).toContain("онлайн и е 60 минути");
    expect(t.split("\n")).toContain("https://meet.google.com/abc");
    expect(t.split("\n").at(-1)).toBe("🌐 petevai.com · promarketing.pw");
    expect(t).not.toMatch(/[—–€?]|гаранц|\/booking/);
  });
  it("без линк и без ясно име", () => {
    const t = saobshtenieZaChas({ ime: "0888123456", slot: "2027-01-05T14:00", meet: null });
    expect(t).toMatch(/^Здравей! /);
    expect(t).not.toContain("линк");
  });
});

it("следата в картона носи срещата и партньора", () => {
  const a = sreshtaAktivnost({ id: "af1", full_name: " Мария Иванова ", city: "Русе", phone: "0888" }, { bookingId: "b1", koga: "вт 05.01, 14:00" });
  expect(a.title).toBe("📅 Афилиейт Мария Иванова (Русе) записа среща на вт 05.01, 14:00");
  expect(a.metadata).toMatchObject({ kind: "sreshta", booking_id: "b1", afiliat_id: "af1" });
});

describe("„💬 Предложи часове“", () => {
  const den = (d: string, ch: string[]) => ch.map((c) => `${d}T${c}`);
  const CH = [
    ...den("2026-12-31", ["12:00", "14:00", "16:00"]),
    ...den("2027-01-04", ["12:00", "12:30", "13:00", "13:30", "14:00", "14:30", "17:00"]),
    ...den("2027-01-05", ["13:00"]),
    ...den("2027-01-06", ["15:00"]),
  ];
  it("до 3 дни и до 4 часа на ден, разпръснати през деня, на Вие", () => {
    expect(predlozhiChasove(CH, true)).toBe(
      "Имам свободни часове за безплатната консултация (онлайн, 60 минути):\n• четвъртък, 31.12: 12:00, 14:00, 16:00\n• понеделник, 04.01: 12:00, 13:00, 14:00, 17:00\n• вторник, 05.01: 13:00\nКой Ви е удобен?\n\n🌐 petevai.com · promarketing.pw",
    );
  });
  it("предлага само свободни часове, без повторение; на ти", () => {
    const t = predlozhiChasove(CH, false)!;
    expect(t).toContain("Кой ти е удобен?");
    const chasove = t.split("\n").find((r) => r.includes("04.01"))!.split(": ")[1].split(", ");
    expect(new Set(chasove).size).toBe(4);
    for (const c of chasove) expect(CH).toContain(`2027-01-04T${c}`);
  });
  it("без часове няма съобщение", () => expect(predlozhiChasove([], true)).toBeNull());
});

it("потвърждението и на Вие", () => {
  const t = saobshtenieZaChas({ ime: "Петър Димитров", slot: "2027-01-05T14:00", meet: "https://meet.google.com/abc", vie: true });
  expect(t).toMatch(/^Здравейте, Петър! Запазих Ви час/);
  expect(t).toContain("Влизате в уречения час");
});
