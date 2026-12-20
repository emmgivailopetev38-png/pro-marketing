// @vitest-environment node
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { tabloPartnyori, type TabloPartnyorVhod } from "./tablo-rules";

const NOW = new Date("2026-12-20T12:00:00Z");
const PRESNO = "2026-12-18T09:00:00Z";
const STARO = "2026-12-01T09:00:00Z";

const vhod: TabloPartnyorVhod = {
  partnyori: [
    { id: "k", full_name: "Камелия", city: "Русе", enabled: true, vitrina_views: 17, last_seen_at: PRESNO },
    { id: "x", full_name: "Спрян", city: null, enabled: false, vitrina_views: 3, last_seen_at: null },
  ],
  firmi: [
    { partner_id: "k", source: "partner", status: "won", created_at: STARO },
    { partner_id: "k", source: "ai", status: "new", created_at: PRESNO },
    { partner_id: "k", source: "partner", status: "interested", created_at: PRESNO },
    { partner_id: "x", source: "partner", status: "won", created_at: PRESNO },
  ],
  aktivnosti: [
    { partner_id: "k", kind: "call", outcome: "interested", created_at: PRESNO },
    { partner_id: "k", kind: "no_answer", outcome: "no_answer", created_at: STARO },
    { partner_id: "k", kind: "demo_request", outcome: null, created_at: PRESNO },
    { partner_id: "k", kind: "meeting_request", outcome: "meeting", created_at: STARO },
    { partner_id: "k", kind: "payment_request", outcome: "proforma", created_at: PRESNO },
    { partner_id: "k", kind: "note", outcome: "showcase_view", created_at: PRESNO },
    { partner_id: "k", kind: "note", outcome: null, created_at: PRESNO },
    { partner_id: "x", kind: "call", outcome: null, created_at: PRESNO },
  ],
  demo: [
    { partner_id: "k", status: "gotovo", created_at: STARO },
    { partner_id: "k", status: "nova", created_at: PRESNO },
  ],
  neprocheteni: [{ partner_id: "k" }, { partner_id: "x" }],
};

describe("таблото: партньорите · други канали", () => {
  const r = tabloPartnyori(vhod, NOW);

  it("само включените партньори", () => {
    expect(r.map((x) => x.id)).toEqual(["k"]);
  });

  it("7 дни и общо се броят от реалните редове", () => {
    const k = r[0];
    expect(k.sedmica).toEqual({ firmi: 2, firmiSama: 1, obazhdania: 1, interes: 1, sreshti: 1, demoPoruchki: 1, plashtania: 1, gledania: 1 });
    expect(k.obshto).toEqual({ firmi: 3, firmiSama: 2, obazhdania: 2, interes: 1, sreshti: 2, demoPoruchki: 2, plashtania: 1, gledania: 1 });
    expect(k.specheleni).toBe(1);
    expect(k.demoGotovi).toBe(1);
    expect(k.neprocheteni).toBe(1);
    expect(k.stranichka).toBe(17);
  });

  it("без партньори → празно (секцията не се показва)", () => {
    expect(tabloPartnyori({ partnyori: [], firmi: [], aktivnosti: [], demo: [], neprocheteni: [] }, NOW)).toEqual([]);
  });

  it("⛔ секцията е сървърна и не стига до AdminShell", () => {
    const root = path.resolve(__dirname, "../..");
    const comp = readFileSync(path.join(root, "app/admin/(protected)/partnyori/TabloPartnyori.tsx"), "utf8");
    expect(comp).not.toMatch(/^\s*["']use client["']/m);
    const shell = readFileSync(path.join(root, "components/admin/AdminShell.tsx"), "utf8");
    expect(shell).not.toMatch(/partnyor/i);
    const page = readFileSync(path.join(root, "app/admin/(protected)/page.tsx"), "utf8");
    expect(page).not.toMatch(/^\s*["']use client["']/m);
  });
});
