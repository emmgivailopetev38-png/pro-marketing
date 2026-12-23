import { describe, expect, it } from "vitest";
import { DEN_NACHALO, NAI_MNOGO_MS, denStapka, izchakvaniya, type SastoyanieDen } from "./den-logika";

const mini = (d: Parameters<typeof denStapka>[1][], obshto = 3) => d.reduce<SastoyanieDen>((s, x) => denStapka(s, x, obshto), DEN_NACHALO);

describe("един ден", () => {
  it("върви събитие по събитие и свършва без цикъл", () => {
    expect(mini(["pusni", "takt"])).toEqual({ faza: "varvi", broi: 1 });
    expect(mini(["pusni", "takt", "takt", "takt"])).toEqual({ faza: "gotovo", broi: 3 });
    expect(mini(["pusni", "takt", "takt", "takt", "takt"])).toEqual({ faza: "gotovo", broi: 3 });
  });
  it("паузата спира такта и продължава оттам", () => {
    expect(mini(["pusni", "takt", "pauza", "takt"])).toEqual({ faza: "pauza", broi: 1 });
    expect(mini(["pusni", "takt", "pauza", "prodalzhi", "takt"])).toEqual({ faza: "varvi", broi: 2 });
  });
  it("„Покажи края“ работи от всяка фаза, дори преди ▶", () => {
    for (const p of [[], ["pusni"], ["pusni", "takt", "pauza"]] as const) expect(mini([...p, "kraya"])).toEqual({ faza: "gotovo", broi: 3 });
  });
  it("отначало и повторно пускане", () => {
    expect(mini(["kraya", "otnachalo"])).toEqual(DEN_NACHALO);
    expect(mini(["kraya", "pusni"])).toEqual({ faza: "varvi", broi: 0 });
    expect(mini(["pauza"])).toEqual(DEN_NACHALO);
    expect(mini(["pusni"], 0).faza).toBe("gotovo");
  });
  it("дългият ден се свива до 30 s, краткият остава, какъвто е", () => {
    const sbor = (x: number[]) => x.reduce((a, b) => a + b, 0);
    expect(sbor(izchakvaniya(Array.from({ length: 40 }, () => ({ ms: 3000 }))))).toBeLessThanOrEqual(NAI_MNOGO_MS);
    expect(izchakvaniya([{ ms: 1000 }, {}, { ms: 9 }])).toEqual([500, 1000, 1600]);
  });
});
