// @vitest-environment node
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { kamMd, katalog, koment } from "./katalog.mjs";

const TUK = "scripts/demo-kit";
let kade;
beforeAll(() => {
  kade = mkdtempSync(join(tmpdir(), "demo-kit-"));
});
afterAll(() => rmSync(kade, { recursive: true, force: true }));

const novo = (...a) => spawnSync("node", [`${TUK}/novo.mjs`, ...a, "--kade", kade], { encoding: "utf8" });
const proveri = (p) => spawnSync("node", [`${TUK}/proveri.mjs`, p], { encoding: "utf8" });

describe("novo.mjs", () => {
  it("прави екипно демо, което proveri.mjs не пуска, докато не е попълнено", () => {
    expect(novo("ekip", "proba", "test-edno", "--vid", "zelena").status).toBe(0);
    const p = join(kade, "app/demo/proba/test-edno");
    for (const f of ["page.tsx", "danni.ts", "TestEdnoDemo.tsx", "Uau.tsx", "opengraph-image.tsx", "test-edno.module.css"]) expect(existsSync(join(p, f)), f).toBe(true);
    expect(readFileSync(join(p, "page.tsx"), "utf8")).toContain("index: false");
    const r = proveri(p);
    expect(r.status).toBe(1);
    expect(r.stdout).toContain("непопълнени места");
  });
  it("прави партньорско демо само за нейния слъг, на „Вие“", () => {
    expect(novo("partnyor", "proba", "test2", "--slug", "kamelia").status).toBe(0);
    const p = join(kade, "app/t/[slug]/demo/test2");
    const page = readFileSync(join(p, "page.tsx"), "utf8");
    for (const x of ['const SLUG = "kamelia"', "demoMayak(partner", 'dynamic = "force-dynamic"', "index: false"]) expect(page).toContain(x);
    expect(readFileSync(join(p, "danni.ts"), "utf8")).toContain('obrashtenie: "vie"');
  });
  it("отказва съществуваща папка, лошо име и непозната тема", () => {
    expect(novo("ekip", "proba", "test-edno").status).toBe(1);
    expect(novo("ekip", "proba", "../bqgstvo").status).toBe(1);
    expect(novo("ekip", "proba", "x", "--vid", "rozova").status).toBe(1);
    expect(novo("partnyor", "proba", "x").status).toBe(1);
  });
});

describe("proveri.mjs", () => {
  it("пуска примера", () => {
    expect(() => execFileSync("node", [`${TUK}/proveri.mjs`, "app/demo/kit/primer"])).not.toThrow();
  });
});

describe("katalog.mjs", () => {
  it("намира примера и старите демота", () => {
    const d = katalog(process.cwd());
    expect(d.find((x) => x.path === "/demo/kit/primer")?.kit).toBe(true);
    expect(d.find((x) => x.path === "/demo/patronazh/milen")?.data).toBe("2026-12-17");
    expect(d.find((x) => x.path.endsWith("/demo/bulstroy"))?.redove).toBeGreaterThan(1000);
    expect(d.find((x) => x.path === "/demo/protokol/tisoft")?.papka).toBe("app/demo/protokol");
    expect(kamMd(d)).toContain("| /demo/kit/primer |");
  });
  it("взима първия ред на коментара", () => {
    expect(koment('import x from "y";\n/**\n * Уау-то.\n * Второ.\n */')).toBe("Уау-то.");
    expect(koment("const a = 1;")).toBe("");
  });
});
