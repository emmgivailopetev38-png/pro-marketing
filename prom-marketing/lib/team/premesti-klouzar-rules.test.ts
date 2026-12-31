import { describe, expect, it } from "vitest";
import { celiZaKlouzar, novMeetLink, otkazPremestiKlouzar, parvoIme, porachkaSledPremestvane, zastapvane } from "./premesti-klouzar-rules";

const now = new Date("2026-12-31T10:00:00Z");
const closerIds = new Set(["g", "t"]);
const predstoi = { closerId: "g", status: "accepted", at: "2027-01-02T11:00:00Z" };

describe("otkazPremestiKlouzar — кой мести среща при друг клоузър", () => {
  it("Ивайло мести всяка предстояща среща, и своята (без клоузър)", () => {
    expect(otkazPremestiKlouzar({ kind: "owner" }, predstoi, closerIds, now)).toBeNull();
    expect(otkazPremestiKlouzar({ kind: "owner" }, { ...predstoi, closerId: null }, closerIds, now)).toBeNull();
  });
  it("клоузърът, сетърът и мениджърът местят срещите на екипа — и чуждата (да я поеме)", () => {
    for (const role of ["sales", "setter", "manager"]) {
      expect(otkazPremestiKlouzar({ kind: "member", role }, predstoi, closerIds, now)).toBeNull();
    }
  });
  it("среща при Ивайло не е на екипа", () => {
    expect(otkazPremestiKlouzar({ kind: "member", role: "sales" }, { ...predstoi, closerId: null }, closerIds, now)).toContain("мести я Ивайло");
  });
  it("консултантът само гледа; изпълнението няма права", () => {
    expect(otkazPremestiKlouzar({ kind: "member", role: "manager", konsultant: true }, predstoi, closerIds, now)).toContain("само за преглед");
    expect(otkazPremestiKlouzar({ kind: "member", role: "delivery" }, predstoi, closerIds, now)).toBe("Нямаш права за това действие.");
  });
  it("минала среща не се пипа — водещият ѝ е история", () => {
    expect(otkazPremestiKlouzar({ kind: "owner" }, { ...predstoi, at: "2026-12-30T11:00:00Z" }, closerIds, now)).toContain("вече е минала");
  });
  it("отменена или с изход не се мести", () => {
    for (const status of ["cancelled", "completed", "no_show"]) {
      expect(otkazPremestiKlouzar({ kind: "owner" }, { ...predstoi, status }, closerIds, now)).toContain("опресни страницата");
    }
  });
});

describe("celiZaKlouzar / zastapvane", () => {
  const closers = [{ id: "g" }, { id: "t" }];
  it("целите са клоузърите без сегашния водещ", () => {
    expect(celiZaKlouzar(closers, "g")).toEqual([{ id: "t" }]);
    expect(celiZaKlouzar(closers, null)).toEqual(closers);
  });
  it("новият клоузър е зает, ако негова среща се застъпва", () => {
    const zaeti = [{ at: "2027-01-02T10:30:00Z", minutes: 60, name: "Иван" }];
    expect(zastapvane("2027-01-02T11:00:00Z", 60, zaeti)?.name).toBe("Иван");
    expect(zastapvane("2027-01-02T11:30:00Z", 60, zaeti)).toBeNull();
    expect(zastapvane("2027-01-02T09:30:00Z", 60, zaeti)).toBeNull();
  });
});

describe("novMeetLink — срещата минава в стаята на новия клоузър", () => {
  const teo = "https://meet.google.com/vjg-knvv-oeq";
  const zhorka = "https://meet.google.com/vis-xgdj-bku";
  it("друг линк → неговият", () => {
    expect(novMeetLink(zhorka, teo)).toBe(teo);
    expect(novMeetLink(null, teo)).toBe(teo);
  });
  it("вече е в неговата стая или той няма свой линк → не се пипа", () => {
    expect(novMeetLink(teo, ` ${teo} `)).toBeNull();
    expect(novMeetLink(zhorka, null)).toBeNull();
    expect(novMeetLink(zhorka, "не е линк")).toBeNull();
  });
});

describe("porachkaSledPremestvane", () => {
  const base = { ime: "Христо Дяков", koga: "ср 06.01 10:00", nov: "Джордж Мандаджиев", novLink: true, pokanaKlouzar: true, pokanaChovek: true, imaImeil: true, izvanGrafika: false, kartonPriNego: true };
  it("всичко мина: при кого е, поканата, новият линк по имейл, картонът", () => {
    const t = porachkaSledPremestvane(base);
    expect(t).toContain("вече е при Джордж.");
    expect(t).toContain("получи новия линк по имейл");
    expect(t).toContain("Картонът също е при него.");
    expect(t).not.toContain("⚠️");
  });
  it("човек без имейл: казва да му се прати линкът", () => {
    expect(porachkaSledPremestvane({ ...base, pokanaChovek: false, imaImeil: false })).toContain("Човекът няма имейл — прати му новия линк");
  });
  it("същият линк: нищо за линка; извън графика: предупреждава", () => {
    const t = porachkaSledPremestvane({ ...base, novLink: false, izvanGrafika: true });
    expect(t).not.toContain("Meet линк");
    expect(t).toContain("⚠️ Часът е извън графика на Джордж");
  });
  it("среща през Cal.com: казва, че старото събитие остава и че важи новият линк", () => {
    const t = porachkaSledPremestvane({ ...base, prezCal: "da" });
    expect(t).toContain("Срещата беше записана през Cal.com — старото събитие остава в календарите със стария линк");
    expect(t).toContain("Важи новият");
    const bezLink = porachkaSledPremestvane({ ...base, novLink: false, prezCal: "da" });
    expect(bezLink).toContain("старото събитие остава и в календара на предишния клоузър");
    // Влязла от синхрона на календара (без uid от Cal.com): казва го условно.
    expect(porachkaSledPremestvane({ ...base, prezCal: "mozhe" })).toContain("Срещата е влязла от календара. Ако е записана през Cal.com, старото събитие остава");
    expect(porachkaSledPremestvane(base)).not.toContain("Cal.com");
    expect(porachkaSledPremestvane({ ...base, prezCal: false })).not.toContain("Cal.com");
  });
  it("parvoIme", () => {
    expect(parvoIme("Джордж Мандаджиев")).toBe("Джордж");
    expect(parvoIme("Теодор")).toBe("Теодор");
  });
});
