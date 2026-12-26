import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { KartaSistema } from "./KartaSistema";

const vrazki = (html: string) => [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);

describe("киберсигурността под картата", () => {
  it("всяка карта води към /kibersigurnost, точно веднъж", () => {
    const html = renderToStaticMarkup(
      <KartaSistema aktiven="/ai-crm" oshte={[{ href: "/kibersigurnost", title: "Киберсигурност" }, { href: "/demo", title: "Демо" }]} />,
    );
    expect(vrazki(html).filter((h) => h === "/kibersigurnost")).toHaveLength(1);
    expect(vrazki(html)).toContain("/demo");
  });

  it("на самата страница няма връзка към себе си", () => {
    expect(vrazki(renderToStaticMarkup(<KartaSistema aktiven="/kibersigurnost" />))).not.toContain("/kibersigurnost");
  });
});
