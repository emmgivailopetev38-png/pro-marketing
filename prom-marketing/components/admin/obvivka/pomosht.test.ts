import { describe, expect, it } from "vitest";
import { adminTema3Ot, adminTemaOt } from "@/lib/admin/tema";
import { aktivenHref, chistoIme, denIChas } from "./pomosht";

const hrefs = ["/admin", "/admin/clients", "/admin/reklami", "/admin/reklami/stefcho", "/admin/zvanene"];

describe("активният линк в менюто", () => {
  it("таблото свети само на самото табло", () => {
    expect(aktivenHref("/admin", hrefs)).toBe("/admin");
    expect(aktivenHref("/admin/nyama-takava", hrefs)).toBeNull();
  });
  it("картонът на клиента свети като „Клиенти“", () => {
    expect(aktivenHref("/admin/clients/abc", hrefs)).toBe("/admin/clients");
  });
  it("печели най-дългото съвпадение, а не общото начало на думата", () => {
    expect(aktivenHref("/a/b/c", ["/a", "/a/b"])).toBe("/a/b");
    expect(aktivenHref("/admin/clients-stari", ["/admin/clients"])).toBeNull();
  });
});

describe("надписите", () => {
  it("маха емоджито отпред и нищо друго", () => {
    expect(chistoIme("🆕 Моите нови")).toBe("Моите нови");
    expect(chistoIme("Реклами · Стефчо")).toBe("Реклами · Стефчо");
    expect(chistoIme("24 часа")).toBe("24 часа");
  });
  it("денят и часът са по българско време, зиме и лете", () => {
    expect(denIChas(Date.UTC(2026, 11, 24, 10, 40))).toEqual({ den: "Четвъртък, 24 декември", chas: "12:40" });
    expect(denIChas(Date.UTC(2026, 6, 1, 21, 5))).toEqual({ den: "Четвъртък, 2 юли", chas: "00:05" });
  });
});

describe("изгледът", () => {
  it("собственикът е на тъмно, докато сам не избере дневния", () => {
    expect(adminTema3Ot(undefined)).toBe("tamna");
    expect(adminTema3Ot("glupost")).toBe("tamna");
    expect(adminTema3Ot("svetla")).toBe("svetla");
  });
  it("„Демо“ пази старото правило", () => {
    expect(adminTemaOt(undefined)).toBe("svetla");
  });
});
