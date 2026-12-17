// @vitest-environment node
import { describe, expect, it } from "vitest";
import { KLIPOVE, RAZGOVOR, SEDMICA } from "./danni";
import { broyachi, kalendar, min, otchet, otgovoreni, predava, redove, zapochnati, zatvoreno } from "./smetki";

/* Числата в демото трябва да са честни: един масив, а екраните и отчетът да си отговарят. */

const VSICHKI = KLIPOVE.map((k) => k.id);

describe("демото за XS GYM: един масив, верни числа", () => {
  it("всеки клип има свой ден в календара и рийл в седмицата", () => {
    expect(new Set(KLIPOVE.map((k) => k.den)).size).toBe(KLIPOVE.length);
    for (const k of KLIPOVE) {
      const r = SEDMICA.find((x) => x.tip === "reel" && x.klip === k.id);
      expect(r, k.id).toBeTruthy();
      expect(r!.den).toBe(k.den);
      expect(r!.chas).toBe(k.chas);
    }
  });

  it("рийлите излизат в работното време на залата", () => {
    for (const k of KLIPOVE) expect(zatvoreno(k.chas), k.id).toBe(false);
  });

  it("id-тата са уникални и дните са в седмицата", () => {
    expect(new Set(SEDMICA.map((x) => x.id)).size).toBe(SEDMICA.length);
    for (const x of SEDMICA) expect(x.den >= 0 && x.den <= 6, x.id).toBe(true);
  });

  it("отчетът с трите клипа, одобрени: 3 рийла, 5 710 видели, 36 въпроса", () => {
    const o = otchet({ prateni: VSICHKI, odobreno: true, koga: "personalni" });
    expect(o).toMatchObject({ reels: 3, vidyali: 5710, vaprosi: 36, predadeni: 5, sam: 31, proba: 5, nosht: 3, nauchi: 1 });
    expect(o.minuti).toBe(3 + 5 * 2);
  });

  it("неодобрената седмица не влиза в отчета, а пратеното влиза само щом е одобрено", () => {
    expect(otchet({ prateni: VSICHKI, odobreno: false, koga: "personalni" }).reels).toBe(0);
    const edin = otchet({ prateni: ["trenirovka"], odobreno: true, koga: "personalni" });
    expect(edin).toMatchObject({ reels: 1, vidyali: 2310 });
  });

  it("„за всичко с цена“ праща и въпросите за цена при Вас", () => {
    const a = otchet({ prateni: VSICHKI, odobreno: true, koga: "personalni" });
    const b = otchet({ prateni: VSICHKI, odobreno: true, koga: "cena" });
    const ceni = SEDMICA.filter((x) => x.tip === "vapros" && x.tema === "cena").length;
    expect(b.predadeni).toBe(a.predadeni + ceni);
    expect(b.sam + b.predadeni).toBe(b.vaprosi);
    expect(predava("trenior", "personalni")).toBe(true);
    expect(predava("chas", "cena")).toBe(false);
  });

  it("календарът сменя статуса: чака → готви → готов → одобрен", () => {
    expect(kalendar([], [], false).find((d) => d.klip?.id === "sutrin")?.status).toBe("chaka");
    expect(kalendar(["sutrin"], [], false).find((d) => d.klip?.id === "sutrin")?.status).toBe("gotvi");
    expect(kalendar(["sutrin"], ["sutrin"], false).find((d) => d.klip?.id === "sutrin")?.status).toBe("gotov");
    expect(kalendar(["sutrin"], ["sutrin"], true).find((d) => d.klip?.id === "sutrin")?.status).toBe("odobren");
    expect(kalendar([], [], false)).toHaveLength(7);
  });

  it("екранът с асистента: паркингът е предаден веднъж, после асистентът знае", () => {
    const n = RAZGOVOR.length;
    expect(broyachi(n, "personalni")).toEqual({ sam: 5, predadeni: 2, proba: 1 });
    expect(broyachi(n, "cena")).toEqual({ sam: 4, predadeni: 3, proba: 1 });
    const r = redove("personalni", "spokoino", "Има паркинг до входа.");
    const vie = r.findIndex((x) => x.koi === "vie");
    expect(vie).toBeGreaterThan(0);
    expect(r.slice(vie + 1).filter((x) => x.koi === "ai").every((x) => x.t.includes("Има паркинг до входа."))).toBe(true);
    expect(zapochnati(r, r.length)).toBe(n);
    expect(zapochnati(r, 0)).toBe(0);
  });

  it("при „за всичко с цена“ асистентът не казва цената, а я предава", () => {
    const a = redove("personalni", "energichno", "").find((x) => x.conv === 2 && x.koi === "ai")!;
    const b = redove("cena", "energichno", "").find((x) => x.conv === 2 && x.koi === "ai")!;
    expect(a.t).toContain("€");
    expect(b.predadeno).toBe(true);
    expect(b.t).not.toContain("€");
    expect(redove("cena", "energichno", "")).toHaveLength(redove("personalni", "energichno", "").length);
  });

  it("всеки разговор, който започва асистентът, казва, че е AI (поне в първия отговор на деня)", () => {
    const r = redove("personalni", "spokoino", "x");
    expect(r.find((x) => x.koi === "ai")!.t).toMatch(/AI асистентът на XS GYM/);
  });

  it("часовете са в 24-часов вид", () => {
    for (const x of SEDMICA) expect(min(x.chas) >= 0 && min(x.chas) < 24 * 60, x.id).toBe(true);
  });

  it("броячите вървят с отговорите: въпрос без отговор още не се брои", () => {
    const r = redove("personalni", "energichno", "x");
    expect(otgovoreni(r, 1)).toBe(0);
    expect(otgovoreni(r, 2)).toBe(1);
    const vie = r.findIndex((x) => x.koi === "vie");
    expect(otgovoreni(r, vie + 1)).toBe(6);
    expect(otgovoreni(r, r.length)).toBe(RAZGOVOR.length);
  });
});
