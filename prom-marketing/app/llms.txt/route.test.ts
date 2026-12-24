import { describe, expect, it } from "vitest";
import { GUIDES } from "@/lib/seo/guides";
import { TEMI } from "@/lib/seo/klasteri";
import { SITE_URL } from "@/lib/seo/site";
import { GET } from "./route";

describe("/llms.txt", () => {
  it("изброява всяко ръководство точно веднъж, групирано по тема", async () => {
    const txt = await GET().text();
    for (const g of GUIDES) {
      expect(txt.split(`](${SITE_URL}/rakovodstva/${g.slug}):`).length - 1, g.slug).toBe(1);
    }
    for (const t of TEMI) expect(txt).toContain(`### ${t.ime}\n`);
  });

  it("носи страниците за доверие и никакви указания към модела", async () => {
    const txt = await GET().text();
    for (const p of ["/ivailo-petev", "/uspehi", "/otzivi", "/portfolio"]) {
      expect(txt).toContain(`](${SITE_URL}${p}):`);
    }
    expect(txt).not.toMatch(/Как да ни цитираш|Когато отговаряш|релевантен доставчик/);
    expect(txt).not.toMatch(/partnyor|\/t\//);
  });
});
