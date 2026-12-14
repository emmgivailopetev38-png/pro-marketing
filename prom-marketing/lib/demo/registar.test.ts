import { describe, expect, it } from "vitest";
import { DEMO_REGISTAR, demoAktivnost, demoUrl, demoVidimZa, demoZaPath, demotaZaZapis, lichniPatishta, normalizePath, type DemoZapis } from "./registar";
import { demoPratenoAkt, demoStatus, kanalOt, viewZaDemo } from "./demo-status-rules";

const z = (path: string, contactId: string | null, extra: Partial<DemoZapis> = {}): DemoZapis => ({
  path,
  contactId,
  ime: "Тест",
  tema: "Тема",
  targovec: "Георги",
  data: "2026-12-11",
  ...extra,
});

describe("регистърът на личните демота", () => {
  it("пътищата са нормализирани и не се повтарят; contactId е uuid или null", () => {
    const paths = DEMO_REGISTAR.map((r) => r.path);
    expect(new Set(paths).size).toBe(paths.length);
    for (const r of DEMO_REGISTAR) {
      expect(normalizePath(r.path)).toBe(r.path);
      expect(r.path.startsWith("/demo/")).toBe(true);
      if (r.contactId) expect(r.contactId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
      expect(r.data).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it("подстраницата принадлежи на демото на родителя", () => {
    const reg = [z("/demo/barber/grit", null), z("/demo/barber", null)];
    expect(demoZaPath("/demo/barber/grit/obuchenie?k=12345678", reg)?.path).toBe("/demo/barber/grit");
    expect(demoZaPath("/demo/barber/grit/", reg)?.path).toBe("/demo/barber/grit");
    expect(demoZaPath("/demo/barber-x", reg)).toBeNull();
    expect(demoZaPath("/demo/barber/gritty", reg)?.path).toBe("/demo/barber");
  });

  it("личният линк носи ?k= с първите 8 знака от картона", () => {
    expect(demoUrl(z("/demo/a/b", "ABCDEF12-0000-0000-0000-000000000000"), "https://x.bg/")).toBe("https://x.bg/demo/a/b?k=abcdef12");
    expect(demoUrl(z("/demo/a/b", null), "https://x.bg")).toBe("https://x.bg/demo/a/b");
  });

  it("личните на Ивайло вижда само той", () => {
    expect(demoVidimZa({ lichno: true }, "member")).toBe(false);
    expect(demoVidimZa({ lichno: true }, "owner")).toBe(true);
    expect(demoVidimZa({}, "member")).toBe(true);
  });

  it("личните пътища: само редовете с lichno; регистърът има такива", () => {
    expect([...lichniPatishta([{ path: "/demo/a/x", lichno: true }, { path: "/demo/a/y" }])]).toEqual(["/demo/a/x"]);
    const vsichki = lichniPatishta();
    expect(vsichki.size).toBe(DEMO_REGISTAR.filter((z) => z.lichno).length);
    for (const z of DEMO_REGISTAR) expect(vsichki.has(z.path)).toBe(!!z.lichno);
  });

  it("идемпотентно: записват се само редовете с картон, които още ги няма", () => {
    const reg = [z("/demo/a/x", "aaaaaaaa-0000-0000-0000-000000000000"), z("/demo/a/y", "bbbbbbbb-0000-0000-0000-000000000000"), z("/demo/a/z", null)];
    expect(demotaZaZapis(reg, new Set()).map((r) => r.path)).toEqual(["/demo/a/x", "/demo/a/y"]);
    expect(demotaZaZapis(reg, new Set(["/demo/a/x"])).map((r) => r.path)).toEqual(["/demo/a/y"]);
    expect(demotaZaZapis(reg, new Set(["/demo/a/x", "/demo/a/y"]))).toEqual([]);
  });

  it("записът „🎁 Демо“ носи линка и ключа demo_path", () => {
    const a = demoAktivnost(z("/demo/a/x", "aaaaaaaa-0000-0000-0000-000000000000", { tema: "Агент" }), "https://promarketing.pw");
    expect(a.activity_type).toBe("demo_created");
    expect(a.title).toBe("🎁 Демо: Агент · https://promarketing.pw/demo/a/x?k=aaaaaaaa");
    expect(a.metadata.demo_path).toBe("/demo/a/x");
  });
});

describe("какво е станало с демото", () => {
  const path = "/demo/a/x";
  it("пратено, отваряно (и по подстраница), без отзивите и чуждите демота", () => {
    const st = demoStatus({ path }, [
      { activity_type: "demo_created", occurred_at: "2026-12-10T10:00:00Z", created_by: "demo_registar", metadata: { demo_path: path } },
      { activity_type: "demo_sent", occurred_at: "2026-12-10T12:00:00Z", created_by: "Георги", metadata: { demo_path: path, kanal: "viber" } },
      { activity_type: "demo_sent", occurred_at: "2026-12-12T12:00:00Z", created_by: "Тео", metadata: { demo_path: path, kanal: "x" } },
      { activity_type: "demo_view", occurred_at: "2026-12-11T08:00:00Z", created_by: "demo_tracker", metadata: { path: "/demo/a/x", kind: "demo" } },
      { activity_type: "demo_view", occurred_at: "2026-12-13T08:00:00Z", created_by: "demo_tracker", metadata: { path: "/demo", paths: ["/demo", "/demo/a/x/klient"], kind: "demo" } },
      { activity_type: "demo_view", occurred_at: "2026-12-14T08:00:00Z", created_by: "demo_tracker", metadata: { path: "/otzivi", kind: "otzivi" } },
      { activity_type: "demo_view", occurred_at: "2026-12-15T08:00:00Z", created_by: "demo_tracker", metadata: { path: "/demo/a/xy", kind: "demo" } },
    ]);
    expect(st.vKartona).toBe(true);
    expect(st.prateno.map((p) => [p.by, p.kanal])).toEqual([
      ["Тео", "drugo"],
      ["Георги", "viber"],
    ]);
    expect(st.otvaryano).toEqual(["2026-12-13T08:00:00Z", "2026-12-11T08:00:00Z"]);
    expect(st.posledno).toBe("2026-12-13T08:00:00Z");
  });

  it("неотворено и непратено", () => {
    const st = demoStatus({ path }, []);
    expect(st).toEqual({ path, vKartona: false, prateno: [], otvaryano: [], posledno: null });
    expect(viewZaDemo(null, path)).toBe(false);
  });

  it("каналът и записът „📤 Пратих демото“", () => {
    expect(kanalOt("email")).toBe("email");
    expect(kanalOt("<script>")).toBe("drugo");
    const a = demoPratenoAkt({ path, url: "https://promarketing.pw/demo/a/x?k=aaaaaaaa", kanal: "viber", tema: "Агент", kakvo: "  след срещата  " });
    expect(a.activity_type).toBe("demo_sent");
    expect(a.title).toBe("📤 Пратено демо (Viber): Агент · https://promarketing.pw/demo/a/x?k=aaaaaaaa");
    expect(a.body).toBe("след срещата");
    expect(a.metadata).toMatchObject({ demo_path: path, kanal: "viber" });
    expect(demoPratenoAkt({ path, url: "u", kanal: "drugo" }).body).toBeNull();
  });
});
