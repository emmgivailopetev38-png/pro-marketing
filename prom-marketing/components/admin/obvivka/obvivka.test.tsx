import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/font/google", () => new Proxy({}, { get: () => () => ({ className: "f", variable: "f" }), has: () => true, ownKeys: () => [] }));
vi.mock("@/lib/admin/shrift", () => ({ ADM_SHRIFT_KLASOVE: "shriftove" }));
vi.mock("next/navigation", () => ({ usePathname: () => "/admin/clients/abc", useRouter: () => ({ push() {}, refresh() {} }) }));

import { ADMIN_TEMA_COOKIE } from "@/lib/admin/tema";
import { ALL_LINKS, AdminShell } from "@/components/admin/AdminShell";
import { aktivenHref } from "./pomosht";

const nova = renderToStaticMarkup(<AdminShell email="a@primer.bg">съдържание</AdminShell>);
const stara = renderToStaticMarkup(<AdminShell email="a@primer.bg" demo>съдържание</AdminShell>);

describe("обвивката на собственика", () => {
  it("носи всички страници от менюто и всяка свети със своя линк", () => {
    const hrefs = ALL_LINKS.map((l) => l.href);
    for (const h of hrefs) {
      expect(nova).toContain(`href="${h}"`);
      expect(aktivenHref(h, hrefs)).toBe(h);
    }
  });
  it("е новата, тъмна по подразбиране, без измислени показатели", () => {
    expect(nova).toMatch(/class="admin-v2 adm3[^"]*" data-tema="tamna"/);
    expect(nova).not.toMatch(/sync|uplink|system online/i);
    expect(nova).toContain("⌘K");
    expect(nova).toContain("Нов контакт");
    expect(nova).toContain("Дневен изглед");
    expect(nova).toContain("Изход");
  });
  it("картонът на клиента свети като „Клиенти“ в менюто", () => {
    expect(nova).toMatch(/<a [^>]*aria-current="page"[^>]*href="\/admin\/clients"|<a [^>]*href="\/admin\/clients"[^>]*aria-current="page"/);
  });
});

describe("гледащият „Демо“", () => {
  it("остава на старата обвивка и старата бисквитка", () => {
    expect(stara).not.toContain("adm3");
    expect(stara).not.toContain("obv-");
    expect(stara).toMatch(/uplink/i);
    expect(ADMIN_TEMA_COOKIE).toBe("admin_tema");
  });
});
