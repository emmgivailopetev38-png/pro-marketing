// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  aspektKluch, bolkaKluch, dveKluch, eKluch2, K_BOLKA, K_DRUGO, K_KOE_E_ZA_MEN, K_POPRAVKA, K_POVTOR, K_TARSENE, K_UTOCHNI, K_VODACH, K_ZAKACHKA,
  otAspektKluch, otBolkaKluch, otDveKluch, otpechatak, otVodachKluch, VODACH_RE, vodachKluch,
} from "./kluchove";
import { ASPEKTI_SPISAK } from "./temi";
import type { VodachIzbor } from "./vodach";

describe("слоените ключове", () => {
  it("тема и аспект: натам и обратно", () => {
    for (const a of ASPEKTI_SPISAK) {
      const k = aspektKluch("glasov-agent", a);
      expect(eKluch2(k)).toBe(true);
      expect(otAspektKluch(k)).toEqual({ tema: "glasov-agent", aspekt: a });
    }
    expect(aspektKluch("demo", "cena")).toBe("demo:cena");
    for (const k of ["ceni", "demo:нещо", "demo:kolko", "bolka:salon:crm", "bolka:cena", "vodach:demo", "a:cena:b", "ceni+srok", "demo:cena+srok", "", ":cena", "demo:"]) expect(otAspektKluch(k), k).toBeNull();
  });

  it("болка: само шестте бранша с демо", () => {
    expect(bolkaKluch("salon", "glasov-agent")).toBe("bolka:salon:glasov-agent");
    expect(otBolkaKluch("bolka:salon:glasov-agent")).toEqual({ bransh: "salon", usluga: "glasov-agent" });
    for (const k of ["bolka", "bolka:salon", "bolka:advokati:crm", "bolka:toString:crm", "salon:crm", "bolka:salon:crm:x", "bolka:salon:crm+srok"]) expect(otBolkaKluch(k), k).toBeNull();
  });

  it("две: до 60 знака, иначе остава първият", () => {
    expect(dveKluch("ceni", "srok")).toBe("ceni+srok");
    expect(otDveKluch("ceni+srok")).toEqual(["ceni", "srok"]);
    expect(otDveKluch(dveKluch("glasov-agent:cena", "crm:srok"))).toEqual(["glasov-agent:cena", "crm:srok"]);
    expect(dveKluch("a".repeat(40), "b".repeat(40))).toBe("a".repeat(40));
    expect(dveKluch("bolka:salon:crm", "bolka:hotel:crm")).toBe("bolka:salon:crm");
    for (const k of ["ceni", "a+b+c", "ceni+", "+srok"]) expect(otDveKluch(k), k).toBeNull();
  });

  it("водач: изборите вървят по ред", () => {
    const ok: [VodachIzbor, string][] = [
      [{}, "vodach"],
      [{ bransh: "salon" }, "vodach:salon"],
      [{ bransh: "drug", bolka: "telefon" }, "vodach:drug:telefon"],
      [{ bransh: "salon", bolka: "oferti", obem: "mnogo" }, "vodach:salon:oferti:mnogo"],
    ];
    for (const [v, k] of ok) {
      expect(vodachKluch(v)).toBe(k);
      expect(otVodachKluch(k)).toEqual(v);
      expect(eKluch2(k)).toBe(true);
      // в състоянието стои само докъдето още чакаме избор
      expect(VODACH_RE.test(k)).toBe(v.obem === undefined);
    }
    expect(vodachKluch({ bolka: "telefon" })).toBe("vodach");
    for (const k of ["vodach:салон", "vodach:salon:drugo", "vodach:salon:telefon:pet", "vodach:salon:telefon:malko:x", "vodacha", "vodach+ceni"]) expect(otVodachKluch(k), k).toBeNull();
  });

  it("служебните ключове са валидни и различни", () => {
    const k = [K_UTOCHNI, K_POVTOR, K_POPRAVKA, K_DRUGO, K_TARSENE, K_ZAKACHKA, K_VODACH, K_KOE_E_ZA_MEN, K_BOLKA];
    expect(new Set(k).size).toBe(k.length);
    expect(k.every(eKluch2)).toBe(true);
  });

  it("свободен текст не е ключ", () => {
    for (const k of ["Иван Петров", "ivan petrov", "0888123456", "a@b.bg", "a:b:c:d:e:f", "a".repeat(61), "ceni\n"]) expect(eKluch2(k), k).toBe(false);
  });
});

describe("отпечатъкът", () => {
  it("е осем шестнайсетични знака, а от празен текст е празен", () => {
    for (const t of ["имам салон", "0888 123 456", "а", "x".repeat(4000)]) expect(otpechatak(t)).toMatch(/^[0-9a-f]{8}$/);
    for (const t of ["", "  ", "???", "🙂"]) expect(otpechatak(t)).toBe("");
  });

  it("еднакви значещи думи дават едно и също: ред, регистър, пунктуация, шльокавица, пълнеж", () => {
    const o = otpechatak("колко струва");
    for (const t of ["Колко струва?", "а колко струва", "kolko struva", "струва колко", "колко ще ми струва това"]) expect(otpechatak(t), t).toBe(o);
  });

  it("различните съобщения се различават, и по едно „не“", () => {
    const t = ["имам салон", "имам салон с 3 стола и клиентите не идват", "искам чатбот", "не искам чатбот", "а", "и"];
    expect(new Set(t.map(otpechatak)).size).toBe(t.length);
  });
});
