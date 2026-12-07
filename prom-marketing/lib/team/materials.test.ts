import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { MATERIALS, materialsFor } from "./materials";

const pub = (p: string) => join(__dirname, "..", "..", "public", p.replace(/^\//, ""));

describe("материалите за обучение", () => {
  it("всеки файл е в public/ (и .html версията, освен при „само PDF“)", () => {
    for (const m of MATERIALS) {
      expect(existsSync(pub(m.file)), m.file).toBe(true);
      if (!m.samoPdf) expect(existsSync(pub(m.file.replace(/\.pdf$/, ".html"))), `${m.id}: .html`).toBe(true);
    }
  });

  it("скриптът за сетъра (фирми) е при сетъра, клоузъра, мениджъра и собственика", () => {
    const s = MATERIALS.find((m) => m.id === "skript-seter-firmi")!;
    expect(s.file).toBe("/materiali/skript-seter-firmi.pdf");
    expect(s.samoPdf).toBe(true);
    for (const role of ["setter", "sales", "owner"] as const) {
      expect(materialsFor(role, () => true).mine.map((m) => m.id), role).toContain("skript-seter-firmi");
    }
    expect(materialsFor("manager", () => true).mine.map((m) => m.id)).toContain("skript-seter-firmi");
    // изпълнението го вижда само в „за останалите роли“
    expect(materialsFor("delivery", () => true).other.map((m) => m.id)).toContain("skript-seter-firmi");
  });

  it("скриптът за клоузъра (фирми) е при клоузъра, мениджъра и собственика; сетърът го вижда в „други“", () => {
    const k = MATERIALS.find((m) => m.id === "skript-kloozar-firmi")!;
    expect(k.file).toBe("/materiali/skript-kloozar-firmi.pdf");
    expect(k.samoPdf).toBe(true);
    for (const role of ["sales", "manager", "owner"] as const) {
      expect(materialsFor(role, () => true).mine.map((m) => m.id), role).toContain("skript-kloozar-firmi");
    }
    const setter = materialsFor("setter", () => true);
    expect(setter.mine.map((m) => m.id)).not.toContain("skript-kloozar-firmi");
    expect(setter.other.map((m) => m.id)).toContain("skript-kloozar-firmi");
  });
});
