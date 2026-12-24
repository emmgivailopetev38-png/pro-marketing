import { describe, expect, it, vi } from "vitest";
import { NBSP } from "@/lib/viz/format";
import { chiyaZadacha, studeni, zadachiPoHora } from "./ekip";
import { etapOtAdres, granicaNaAktivnostite, koyMalchi, lentaPoEtapi, tishina, tishinaTekst, type Aktivnosti, type KlientRed } from "./klienti";
import { metaPoDni, metaPoForma, noviPoDni, type MetaRed } from "./liidove";
import { chakatParvo, moiPoDni, type MoiNov } from "./moi-novi";
import { dnesNomer, iztochnik, prastenNaEtap } from "./obshto";
import { chakashtiOferti, lentaOferti, type OfertaRed } from "./oferti";
import { proektiPoSrok } from "./proekti";
import { napredPoDni, prosrocheni, type ProsledenRed } from "./prosledyavane";
import { dnesPoChasove, sedmicaNapred, type SreshtaRed } from "./sreshti";
import { izhodNaObazhdane, obazhdaniya } from "./zvanene";

const NOW = new Date("2026-12-24T10:00:00Z"); // чт, 12:00 в София
const DNES = dnesNomer(NOW);
const predi = (d: number, chas = "09:00") => `${new Date(NOW.getTime() - d * 86_400_000).toISOString().slice(0, 10)}T${chas}:00Z`;
const t = (s: string) => s.replaceAll(NBSP, " ");

const kl = (id: string, stage: KlientRed["stage"], pari: number | null, sazdaden = 40, chut: string | null = null): KlientRed => ({
  id, full_name: `Човек ${id}`, company: null, stage, deal_value_eur: pari, created_at: predi(sazdaden), last_heard_from_at: chut,
});
const akt = (m: Record<string, number>, naiStara: string | null = null): Aktivnosti => ({
  posledni: new Map(Object.entries(m).map(([k, d]) => [k, predi(d)])), naiStara, zaredeni: true,
});

describe("клиенти", () => {
  it("лентата брои и събира по етап, загубените са отделно", () => {
    const l = lentaPoEtapi([kl("1", "lead", null), kl("2", "offer_sent", 6500), kl("3", "negotiating", 2500), kl("4", "lost", 900)]);
    expect(l.etapi).toHaveLength(7);
    expect(l.etapi[4]).toMatchObject({ ime: "Оферта", broi: 1, suma: 6500 });
    expect(l.etapi[0].suma).toBeNull();
    expect(t(l.zaglavie)).toBe("9 000 € чакат при 2 души с оферта или в преговори");
    expect(l.pod).toContain("Загубени: 1.");
    expect(l.tablica.redove).toHaveLength(8);
  });
  it("празно, един ред и стигната граница", () => {
    expect(lentaPoEtapi([]).zaglavie).toBe("Още няма контакти");
    expect(t(lentaPoEtapi([kl("1", "lead", null)]).zaglavie)).toBe("1 контакт, още никой не е в работа");
    expect(t(lentaPoEtapi([kl("1", "contacted", null)]).zaglavie)).toBe("1 човек е в работа, най-много в „В контакт“");
    expect(lentaPoEtapi(Array.from({ length: 500 }, (_, i) => kl(String(i), "lead", null))).pod).toContain("От последните 500 контакта.");
  });
  it("тишината е от последния запис или чуване, иначе от създаването", () => {
    expect(tishina(kl("1", "lead", null), akt({ 1: 6 }), DNES)).toEqual({ dni: 6, pone: false });
    expect(tishina(kl("1", "lead", null, 40, predi(2)), akt({ 1: 6 }), DNES)).toEqual({ dni: 2, pone: false });
    expect(tishina(kl("1", "lead", null), akt({}), DNES)).toEqual({ dni: 40, pone: false });
  });
  it("при отрязан списък казва „над“, а преди зареждането мълчи", () => {
    const x = tishina(kl("1", "lead", null, 40), akt({}, predi(30)), DNES);
    expect(x).toEqual({ dni: 30, pone: true });
    expect(t(tishinaTekst(x!))).toBe("над 30 дни");
    expect(tishina(kl("1", "lead", null, 10), akt({}, predi(30)), DNES)).toEqual({ dni: 10, pone: false });
    expect(tishina(kl("1", "lead", null), { ...akt({}), zaredeni: false }, DNES)).toBeNull();
    expect(granicaNaAktivnostite([{ occurred_at: "x" }])).toBeNull();
    expect(granicaNaAktivnostite(Array.from({ length: 1000 }, (_, i) => ({ occurred_at: String(i) })))).toBe("999");
  });
  it("счупен ред не хвърля: клетката е празна, а здравите редове се смятат", () => {
    const greshki = vi.spyOn(console, "error").mockImplementation(() => {});
    const schupen = new Proxy(kl("9", "offer_sent", 100), {
      get: (o, k) => {
        if (k === "last_heard_from_at") throw new Error("счупен ред");
        return Reflect.get(o, k);
      },
    });
    expect(tishina(schupen, akt({ 1: 6 }), DNES)).toBeNull();
    expect(tishina(kl("1", "lead", null), akt({ 1: 6 }), DNES)).toEqual({ dni: 6, pone: false });
    expect(greshki).toHaveBeenCalledOnce();
    greshki.mockRestore();
    expect(prastenNaEtap("nyama-takav" as never)).toMatchObject({ stapka: 0, sastoyanie: "otkaz" });
  });
  it("кой мълчи: само отворени сделки, тежестта е дни × сума", () => {
    const m = koyMalchi([kl("1", "offer_sent", 6500), kl("2", "offer_sent", 100), kl("3", "won", 9000), kl("4", "lead", 9000), kl("5", "discovery", null)], akt({ 1: 6, 2: 9, 3: 90, 4: 90, 5: 1 }), DNES);
    expect(m.lenti.map((l) => l.ime)).toEqual(["Човек 1", "Човек 2", "Човек 5"]);
    expect(t(m.zaglavie)).toBe("Човек 1: 6 дни тишина по сделка за 6 500 €");
    expect(t(m.pod)).toBe("2 от 3 отворени сделки мълчат над 5 дни. Първи са тези с най-много дни и пари.");
    expect(koyMalchi([], akt({}), DNES).zaglavie).toBe("Няма отворени сделки");
    expect(t(koyMalchi([kl("1", "offer_sent", 10)], akt({ 1: 5 }), DNES).zaglavie)).toBe("Никоя отворена сделка не мълчи над 5 дни");
  });
  it("етапът от адреса е филтър само ако съществува", () => {
    expect(["lead", "won", "nyama", undefined, ["lead", "won"]].map(etapOtAdres)).toEqual(["lead", "won", "all", "all", "all"]);
  });
  it("пръстенът и източникът", () => {
    expect(prastenNaEtap("presentation_sent")).toMatchObject({ stapka: 3, ot: 6, sastoyanie: "vhod" });
    expect(prastenNaEtap("won").sastoyanie).toBe("gotovo");
    expect(prastenNaEtap("lost").sastoyanie).toBe("otkaz");
    expect(iztochnik("uebinar_1").kluch).toBe("akademia");
    expect(iztochnik(null).kluch).toBe("drugo");
  });
});

describe("проследяване", () => {
  const r = (ime: string, d: number, state: ProsledenRed["state"]): ProsledenRed => ({ full_name: ime, company: null, next_followup_at: predi(d), state });
  it("кофите по давност покриват всичко просрочено", () => {
    const p = prosrocheni([r("А", 1, "overdue"), r("Б", 7, "overdue"), r("В", 31, "overdue"), r("Г", 3, "fulfilled")], DNES);
    expect(p.kofi.map((k) => k.stoinost)).toEqual([1, 1, 0, 1]);
    expect(t(p.zaglavie)).toBe("3 обещани обаждания закъсняват, най-старото с 31 дни");
    expect(prosrocheni([], DNES).zaglavie).toBe("Няма закъснели обаждания");
  });
  it("14 дни напред", () => {
    const n = napredPoDni([r("А", 0, "due_today"), r("Б", -4, "future"), r("В", -4, "future"), r("Г", -30, "future"), r("Д", 2, "overdue")], DNES);
    expect(n.stalbove).toHaveLength(14);
    expect(n.stalbove[4].stoinosti).toEqual([2]);
    expect(t(n.zaglavie)).toBe("3 обаждания за следващите 14 дни, най-много са на 28 дек (2)");
    expect(n.pod).toBe("Днес: 1. За по-късно: 1.");
    expect(napredPoDni([], DNES).obshto).toBe(0);
  });
});

describe("оферти", () => {
  const o = (id: string, status: OfertaRed["status"], suma: number | null, d: number, krai: string | null = null): OfertaRed => ({
    id, contact_id: id, title: `Оферта ${id}`, status, amount_gross: suma, sent_at: predi(d), created_at: predi(d), valid_until: krai,
  });
  const hora = new Map([["1", { full_name: "Калина", company: null, email: null }]]);
  it("чакащите са изпратени и видени", () => {
    const l = lentaOferti([o("1", "sent", 6500, 9), o("2", "viewed", 2000, 2), o("3", "accepted", 1500, 20), o("4", "rejected", 100, 20)]);
    expect(t(l.zaglavie)).toBe("2 оферти за 8 500 € чакат отговор");
    expect(l.etapi.map((e) => e.broi)).toEqual([0, 1, 1, 1]);
    expect(l.pod).toContain("Отказани: 1.");
    expect(lentaOferti([]).zaglavie).toBe("Още няма оферти");
    expect(t(lentaOferti([o("3", "accepted", 1500, 20)]).zaglavie)).toBe("1 приета оферта за 1 500 €, никоя не чака отговор");
  });
  it("най-дълго чакащата е първа, изтеклият срок се казва", () => {
    const c = chakashtiOferti([o("2", "viewed", 2000, 2), o("1", "sent", null, 9, "2026-12-20"), o("3", "draft", 1, 90)], hora, DNES);
    expect(c.lenti.map((l) => [l.ime, l.stoinost, l.pod])).toEqual([["Калина", 9, "срокът ѝ мина"], ["Оферта 2", 2, "видяна"]]);
    expect(t(c.zaglavie)).toBe("1 оферта чака над 7 дни, най-дълго Калина: 9 дни");
    expect(chakashtiOferti([], hora, DNES).lenti).toEqual([]);
  });
});

describe("проекти", () => {
  const p = (id: string, status: "in_progress" | "done" | "waiting_client", due: string | null) => ({ id, contact_id: null, title: `Проект ${id}`, status, started_at: null, due_date: due, created_at: predi(20) });
  it("само активните, закъснелите първи, със задачите", () => {
    const x = proektiPoSrok([p("1", "in_progress", "2026-12-30"), p("2", "waiting_client", "2026-12-20"), p("3", "done", "2026-01-01"), p("4", "in_progress", null)], [{ project_id: "2", status: "done" }, { project_id: "2", status: "todo" }] as Parameters<typeof proektiPoSrok>[1], new Map(), DNES);
    expect(x.lenti.map((l) => l.ime)).toEqual(["Проект 2", "Проект 1", "Проект 4"]);
    expect(x.lenti[0].pod).toBe("1 от 2 задачи · чака клиента");
    expect(t(x.zaglavie)).toBe("3 проекта, 1 закъснява");
    expect(x.pod).toContain("Без срок: 1.");
  });
  it("без срокове не твърди, че всичко е в срок", () => {
    expect(t(proektiPoSrok([p("1", "in_progress", null), p("2", "in_progress", null)], [], new Map(), DNES).zaglavie)).toBe("2 проекта, нито един няма срок");
    expect(proektiPoSrok([], [], new Map(), DNES).lenti).toEqual([]);
  });
});

describe("срещи", () => {
  const s = (d: number, chas: string, status = "confirmed", ime = "Калина"): SreshtaRed => ({ attendee_name: ime, scheduled_at: predi(d, chas), duration_minutes: 60, status, business: "Салон", meeting_url: "https://meet.example/x" });
  it("днес: отказаната не влиза, следващата е напред, часът е в София", () => {
    const d = dnesPoChasove([s(0, "12:00"), s(0, "08:00", "completed"), s(0, "14:00", "cancelled"), s(0, "07:00", "no_show")], NOW);
    expect(d.sreshti.map((x) => x.chas)).toEqual(["09:00", "10:00", "14:00"]);
    expect(d.sreshti[0].firma).toBe("не се яви");
    expect(t(d.zaglavie)).toBe("Днес: 3 срещи, следващата е в 14:00 с Калина");
    expect(dnesPoChasove([], NOW).zaglavie).toBe("Днес няма срещи");
    expect(t(dnesPoChasove([s(0, "08:00", "completed")], NOW).zaglavie)).toBe("Днес: 1 среща, всички са минали");
  });
  it("среща в ход не е минала, до края на своите минути", () => {
    const vHod = (minuti: number, status = "completed") => t(dnesPoChasove([s(0, "07:00", "completed", "Иво"), { ...s(0, "09:45", status), duration_minutes: minuti }], NOW).zaglavie);
    expect(vHod(60)).toBe("Днес: 2 срещи, сега тече тази с Калина");
    expect(vHod(0)).toBe("Днес: 2 срещи, сега тече тази с Калина");
    expect(vHod(15)).toBe("Днес: 2 срещи, всички са минали");
    expect(vHod(60, "no_show")).toBe("Днес: 2 срещи, всички са минали");
  });
  it("седмицата напред", () => {
    const w = sedmicaNapred([s(0, "12:00"), s(-4, "10:00"), s(-4, "12:00"), s(-9, "10:00"), s(0, "08:00")], NOW);
    expect(w.stalbove.map((x) => x.stoinosti[0])).toEqual([1, 0, 0, 0, 2, 0, 0]);
    expect(t(w.zaglavie)).toBe("3 предстоящи срещи до 30 дек, най-много на пн 28 дек");
    expect(w.pod).toBe("За по-късно: 1.");
    expect(sedmicaNapred([], NOW).obshto).toBe(0);
  });
});

describe("лийдове", () => {
  const m = (d: number, forma: string | null = "Форма А"): MetaRed => ({ form_name: forma, campaign_name: "Кампания", imported_at: predi(d), created_time: predi(d) });
  it("дните без лийд се казват", () => {
    const x = metaPoDni([m(2), m(2), m(5)], DNES)!;
    expect(x.stalbove).toHaveLength(30);
    expect(t(x.zaglavie)).toBe("Два дни без нов лийд, 3 за 30 дни");
    expect(metaPoDni([], DNES)).toBeNull();
    expect(t(metaPoDni([m(0)], DNES)!.zaglavie)).toBe("1 нов лийд днес, 1 за 30 дни");
  });
  it("при 200 заредени графиката почва след най-стария, непълен ден", () => {
    const x = metaPoDni(Array.from({ length: 200 }, (_, i) => m(i % 10)), DNES)!;
    expect(x.stalbove).toHaveLength(9);
    expect(x.pod).toContain("последните 200");
  });
  it("по форма", () => {
    expect(t(metaPoForma([m(1), m(1), m(1, null)]).zaglavie)).toBe("67 % идват от „Форма А“");
    expect(metaPoForma([m(1, null)]).zaglavie).toBe("Всички идват от „Кампания“");
    expect(metaPoForma([]).lenti).toEqual([]);
  });
  it("нови по ден и източник", () => {
    const x = noviPoDni([{ created_at: predi(0), source: "meta_lead" }, { created_at: predi(1), source: "meta_lead" }, { created_at: predi(1), source: "manual" }, { created_at: predi(8), source: "manual" }], DNES, predi(7, "10:00"));
    expect(x.obshto).toBe(3);
    expect(x.serii.map((s) => [s.ime, s.broi])).toEqual([["Meta реклама", 2], ["Ръчно", 1]]);
    expect(t(x.zaglavie)).toBe("3 нови души за последните 7 дни, най-много от Meta реклама (2)");
    expect(t(noviPoDni([], DNES, predi(7)).zaglavie)).toBe("Няма нови за последните 7 дни");
  });
  it("нови: графиката събира същото като кутията „Общо за 7 дни“", () => {
    const now = new Date("2026-12-24T12:00:00Z").getTime(); // 14:00 в София
    const chasove = [1, 16, 20, 160, 162, 165].map((h) => ({ created_at: new Date(now - h * 3_600_000).toISOString(), source: "meta_lead" }));
    const x = noviPoDni(chasove, DNES, new Date(now - 7 * 86_400_000).toISOString());
    expect(x.obshto).toBe(6);
    expect(x.stalbove).toHaveLength(8);
    expect(x.pod).toContain("От полунощ: 1.");
  });
  it("моите нови: среща и звънян не чакат", () => {
    const n = (group: MoiNov["group"], zvanyan: boolean, d: number): MoiNov => ({ group, zvanyan, lead: { full_name: "А", company: null, email: null, source: "meta_lead", created_at: predi(d) } });
    const c = chakatParvo([n("eli_no_answer", false, 0), n("not_called", false, 3), n("meeting", false, 9), n("eli_talked", true, 9)], DNES);
    expect(c.kofi.map((k) => k.stoinost)).toEqual([1, 0, 1, 0]);
    expect(c.href).toBe("#grupa-eli_no_answer");
    expect(t(c.zaglavie)).toBe("2 души чакат първото ти обаждане, най-старият от 3 дни");
    expect(chakatParvo([], DNES).href).toBeUndefined();
    expect(moiPoDni([n("done", true, 1)], DNES).obshto).toBe(1);
  });
});

describe("звънене и екип", () => {
  const a = (title: string, d: number, chas: string, created_by: string | null = null) => ({ activity_type: "call", title, occurred_at: predi(d, chas), created_by });
  it("изходът се чете от заглавието; отказът също е вдигане", () => {
    expect(["Говорихме · интерес", "Не вдигна", "Не се интересува", "Обаждане"].map(izhodNaObazhdane)).toEqual(["chuhme", "nevdigna", "otkaz", "drugo"]);
    expect(izhodNaObazhdane(null)).toBe("drugo");
    /* изразите идват от rules.ts, но грешният номер не е вдигнат телефон */
    expect(izhodNaObazhdane("Грешен номер")).toBe("drugo");
    expect(izhodNaObazhdane("Не звъни повече")).toBe("otkaz");
  });
  it("дялът по час се твърди само при достатъчно обаждания", () => {
    const vs = [...Array.from({ length: 10 }, (_, i) => a(i < 6 ? "Говорихме" : "Не вдигна", 1, "09:00")), ...Array.from({ length: 10 }, (_, i) => a(i < 2 ? "Говорихме" : "Не вдигна", 2, "13:00")), a("Говорихме", 3, "14:00"), a("Говорихме", 1, "09:00", "voice_reception"), a("Говорихме", 80, "09:00")];
    const x = obazhdaniya(vs, NOW);
    expect(x.obshto).toBe(21);
    expect(t(x.karta.zaglavie)).toBe("Най-често вдигат около 11 ч: 60 % от 10 обаждания");
    expect(x.karta.stoinosti[2][x.karta.kolony.indexOf("11")]).toBe(10);
    expect(t(x.izhodi.zaglavie)).toBe("Вдигат на 43 % от обажданията");
  });
  it("празно и едно обаждане", () => {
    expect(obazhdaniya([], NOW).karta.zaglavie).toBe("Още няма записани обаждания");
    expect(t(obazhdaniya([a("Говорихме", 1, "09:00")], NOW).karta.zaglavie)).toBe("1 обаждане за 56 дни");
  });
  it("задачите по човек", () => {
    const x = zadachiPoHora([{ id: "", name: "всички", open: 5, overdue: 2, done: 1 }, { id: "a", name: "Орлин", open: 4, overdue: 2, done: 1 }, { id: "b", name: "Ясен", open: 1, overdue: 0, done: 0 }, { id: "c", name: "Иван", open: 0, overdue: 0, done: 0 }]);
    expect(x.lenti.map((l) => l.ime)).toEqual(["Орлин", "Ясен"]);
    expect(t(x.zaglavie)).toBe("2 от 5 отворени задачи закъсняват, най-много при Орлин (2)");
    expect(zadachiPoHora([]).zaglavie).toBe("Няма отворени задачи");
  });
  it("всяка задача е при точно един човек, както на /admin/ekip", () => {
    const chiya = chiyaZadacha([{ id: "g", full_name: "Орлин" }, { id: "x1", full_name: "Иван" }, { id: "x2", full_name: "Иван" }]);
    const z = (assignee_id: string | null, project_id: string | null, assignee_name: string | null) => chiya({ assignee_id, project_id, assignee_name });
    expect(z("g", "p", "Орлин")).toBe("g");
    expect(z(null, null, "Ивайло")).toBe("owner");
    expect(z(null, "p", "Ивайло")).toBe("owner"); // проект без отговорник
    expect(z(null, "p", "Орлин")).toBe("g"); // отговорник на проекта
    expect(z(null, "p", null)).toBeNull();
    expect(z(null, "p", "Иван")).toBeNull(); // две еднакви имена
  });
  it("задачите извън списъка с хора са в „Други“, за да излиза сборът", () => {
    const x = zadachiPoHora([{ id: "", name: "всички", open: 15, overdue: 9, done: 0 }, { id: "owner", name: "Ивайло", open: 2, overdue: 0, done: 0 }, { id: "g", name: "Орлин", open: 3, overdue: 1, done: 0 }]);
    expect(x.lenti.map((l) => [l.ime, l.stoinost])).toEqual([["Орлин", 3], ["Ивайло", 2], ["Други", 10]]);
    expect(t(x.zaglavie)).toBe("9 от 15 отворени задачи закъсняват");
  });
  it("студените", () => {
    const x = studeni({ total: 100, withPhone: 80, byStatus: { converted: 3 }, byCity: [{ city: "Русе", total: 60, free: 0 }, { city: "Варна", total: 40, free: 30 }], byMember: [{ member_id: "a", assigned: 70, open: 1, converted: 3 }] });
    expect(x.etapi.map((e) => e.broi)).toEqual([100, 80, 70, 3]);
    expect(t(x.zaglavie)).toBe("30 фирми още не са дадени на никого");
    expect(x.gradove.lenti).toHaveLength(1);
  });
});
