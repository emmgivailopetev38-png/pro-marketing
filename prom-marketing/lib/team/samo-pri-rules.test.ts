import { describe, expect, it } from "vitest";
import { SAMO_PRI, denKratko, samoPriFiltar, samoPriNadpis, samoPriOt, samoPriSega, type SamoPri } from "./samo-pri-rules";

const zhorka = { id: "g", slug: "dzhordzh-mandadzhiev", full_name: "Джордж Мандаджиев" };
const teo = { id: "t", slug: "teodor", full_name: "Теодор" };
const dvamata = [zhorka, teo];

describe("samoPriSega — до 04.01 вкл. всичко при Тео, после пак при двамата (Ивайло, 31.12.2026)", () => {
  it("живото правило е за Теодор до 04.01.2027", () => {
    expect(SAMO_PRI).toEqual([{ slug: "teodor", otDen: "2026-12-31", doDen: "2027-01-04" }]);
  });
  it("днес (31.12) важи; преди това — не", () => {
    expect(samoPriSega(new Date("2026-12-31T12:00:00Z"))?.slug).toBe("teodor");
    expect(samoPriSega(new Date("2026-12-30T12:00:00Z"))).toBeNull();
  });
  it("важи до края на 04.01 по българско време (23:59 София = 21:59 UTC)", () => {
    expect(samoPriSega(new Date("2027-01-04T21:59:00Z"))?.slug).toBe("teodor");
  });
  it("от 00:00 на 05.01 българско време вече не важи (22:00 UTC на 04.01)", () => {
    expect(samoPriSega(new Date("2027-01-04T22:00:00Z"))).toBeNull();
    expect(samoPriSega(new Date("2027-01-05T09:00:00Z"))).toBeNull();
  });
  it("правило с начален ден не важи преди него", () => {
    const p: SamoPri[] = [{ slug: "teodor", otDen: "2027-02-10", doDen: "2027-02-14" }];
    expect(samoPriSega(new Date("2027-02-09T12:00:00Z"), p)).toBeNull();
    expect(samoPriSega(new Date("2027-02-10T00:30:00Z"), p)?.slug).toBe("teodor");
    expect(samoPriSega(new Date("2027-02-15T00:30:00Z"), p)).toBeNull();
  });
});

describe("samoPriOt / samoPriFiltar — кой поема срещите", () => {
  const vSila = new Date("2027-01-02T10:00:00Z");
  const sled = new Date("2027-01-05T10:00:00Z");

  it("докато важи: само Тео", () => {
    expect(samoPriOt(dvamata, vSila)).toBe(teo);
    expect(samoPriFiltar(dvamata, vSila)).toEqual([teo]);
  });
  it("след края: пак двамата, в същия ред", () => {
    expect(samoPriOt(dvamata, sled)).toBeNull();
    expect(samoPriFiltar(dvamata, sled)).toEqual(dvamata);
  });
  it("Тео го няма в списъка (без график, неактивен) → правилото не важи, срещите не остават без водещ", () => {
    expect(samoPriOt([zhorka], vSila)).toBeNull();
    expect(samoPriFiltar([zhorka], vSila)).toEqual([zhorka]);
  });
  it("празен списък остава празен", () => {
    expect(samoPriFiltar([], vSila)).toEqual([]);
  });
});

describe("samoPriNadpis — редът за екипа", () => {
  it("докато важи казва при кого и докога", () => {
    expect(samoPriNadpis(dvamata, new Date("2027-01-02T10:00:00Z"))).toBe(
      "До 04.01 включително всяка нова среща се записва при Теодор. После пак се делят между клоузърите."
    );
  });
  it("след края няма надпис", () => {
    expect(samoPriNadpis(dvamata, new Date("2027-01-05T10:00:00Z"))).toBeNull();
  });
  it("denKratko", () => {
    expect(denKratko("2027-01-04")).toBe("04.01");
  });
});
