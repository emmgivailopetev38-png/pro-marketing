import { describe, expect, it } from "vitest";
import { NBSP } from "@/lib/viz/format";
import { pulsNaKlienta, vidNaAktivnost } from "./puls";

const NOW = new Date("2026-12-24T10:00:00Z");
const d = (dni: number, chas = "09:00") => `${new Date(NOW.getTime() - dni * 86_400_000).toISOString().slice(0, 10)}T${chas}:00Z`;
const a = (activity_type: string, dni: number, title = "Запис") => ({ activity_type, title, occurred_at: d(dni) });
const oferta = (over: object) => ({ title: "Оферта", status: "sent" as const, amount_gross: 3900, sent_at: d(8), created_at: d(8), valid_until: null, ...over });
const puls = (over: Partial<Parameters<typeof pulsNaKlienta>[0]> = {}) =>
  pulsNaKlienta({ contact: { created_at: d(30), next_followup_at: null, last_heard_from_at: null }, activities: [], payments: [], offers: [], now: NOW, ...over });
const t = (s: string) => s.replaceAll(NBSP, " ");
const red = (p: ReturnType<typeof puls>, vid: string) => p.redove.find((r) => r.vid === vid);

describe("пулс на клиента", () => {
  it("последното чуване не брои невдигнатото", () => {
    const p = puls({ activities: [a("call", 1, "Не вдигна"), a("call", 6, "Говорихме"), a("email_sent", 0)] });
    expect(t(p.zaglavie)).toBe("Последно се чухте преди 6 дни (обаждане), няма дата за следваща стъпка");
    expect(red(p, "obazhdane")?.broi).toBe(2);
  });
  it("следваща стъпка, закъсняло обаждане и изпълнено обещание", () => {
    const c = (next: string) => ({ created_at: d(30), next_followup_at: next, last_heard_from_at: null });
    expect(t(puls({ contact: c(d(-4)) }).zaglavie)).toBe("Още не сте се чували, следва обаждане на 28 дек");
    const k = puls({ contact: c(d(3)) });
    expect(t(k.zaglavie)).toContain("обещаното обаждане закъснява с 3 дни");
    expect(k.trevoga).toBe(true);
    expect(puls({ contact: c(d(3)), activities: [a("call", 1, "Не вдигна")] }).napred).toEqual([]);
  });
  it("бъдещата среща е напред, а не минало събитие", () => {
    const p = puls({ activities: [a("meeting", -1), a("meeting", 5)] });
    expect(red(p, "sreshta")?.broi).toBe(1);
    expect(t(p.zaglavie)).toBe("Последно се чухте преди 5 дни (среща), следва среща утре");
  });
  it("плащането и офертата не се броят два пъти със записа за същия ден", () => {
    const p = puls({ activities: [a("payment_received", 2), a("offer_sent", 8), a("offer_sent", 20)], payments: [{ amount: 1500, paid_at: d(2) }], offers: [oferta({ valid_until: "2026-12-31" })] });
    expect(red(p, "plashtane")).toMatchObject({ broi: 1, suma: 1500 });
    expect(red(p, "oferta")?.broi).toBe(2);
    expect(p.napred).toEqual([expect.objectContaining({ ime: "край на офертата", losho: false })]);
    expect(t(p.zaglavie)).toContain("офертата важи до 31 дек");
  });
  it("дълга история: показва 180 дни и казва колко са по-старите", () => {
    const p = puls({ activities: [a("call", 400, "Говорихме"), a("note", 10)] });
    expect(t(p.pod)).toContain("по-старите събития са 1");
    expect(red(p, "obazhdane")).toMatchObject({ broi: 1, tochki: [] });
    for (const r of p.redove) for (const x of r.tochki) expect(x.x).toBeGreaterThanOrEqual(0);
  });
  it("кратка история: през седмица датите са за скриване на телефон, „днес“ никога", () => {
    const os = puls({ contact: { created_at: d(24), next_followup_at: d(-16), last_heard_from_at: null } }).os;
    expect(os.map((o) => [t(o.tekst), !!o.ryadka])).toEqual([["3 дек", true], ["10 дек", false], ["17 дек", true], ["днес", false], ["31 дек", true], ["7 яну", false]]);
    expect(puls({ activities: [a("call", 170)] }).os.some((o) => o.ryadka)).toBe(false);
  });
  it("празно", () => {
    const p = puls();
    expect(p.prazno).toBeTruthy();
    expect(p.dnesX).toBeGreaterThan(0);
    expect(p.redove.some((r) => r.vid === "drugo")).toBe(false);
    expect(vidNaAktivnost("neshto_novo")).toBe("drugo");
  });
});
