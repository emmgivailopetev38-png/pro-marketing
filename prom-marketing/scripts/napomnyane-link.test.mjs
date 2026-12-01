import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { napraviZapis, slugify } from "./napomnyane-link.mjs";

const TOKEN = "B".repeat(43);

describe("scripts/napomnyane-link.mjs", () => {
  it("SQL с хеша, без токена; линкът е с токена", () => {
    const z = napraviZapis({ ime: "Росенка Симеонова", telefon: "0888 123 456", token: TOKEN, now: new Date("2026-12-01T12:00:00Z") });
    expect(z.slug).toBe("rosenka-simeonova");
    expect(z.email).toBe("rosenka-simeonova@napomnyane.invalid");
    expect(z.sql).toContain(createHash("sha256").update(TOKEN).digest("hex"));
    expect(z.sql).not.toContain(TOKEN);
    expect(z.sql).toContain("'napomnyane'");
    expect(z.sql).toContain("where public.team_members.role = 'napomnyane'");
    expect(z.expires).toBe("2026-12-22T12:00:00.000Z");
    expect(z.link).toBe(`https://promarketing.pw/ekip/v/${TOKEN}`);
  });
  it("апострофът в името не чупи SQL-а", () => {
    expect(napraviZapis({ ime: "O'Нийл", token: TOKEN }).sql).toContain("'O''Нийл'");
  });
  it("непознат org → грешка", () => {
    expect(() => napraviZapis({ ime: "Х", org: "drug", token: TOKEN })).toThrow();
  });
  it("slugify е като в repository.ts", () => {
    expect(slugify("Щерю Ъглов")).toBe("shteryu-aglov");
  });
});
