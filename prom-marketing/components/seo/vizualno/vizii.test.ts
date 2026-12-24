import { describe, expect, it } from "vitest";
import { GUIDES, getGuide } from "@/lib/seo/guides";
import { koricaZa } from "@/lib/seo/korici";
import { PO_RAZDEL, viziiZa } from "./vizii";

describe("сцените по раздели", () => {
  it("в едно ръководство няма повторена сцена и корицата не се среща втори път", () => {
    for (const g of GUIDES) {
      const v = Object.values(viziiZa(g)).filter(Boolean);
      expect(new Set(v).size, g.slug).toBe(v.length);
      expect(v, g.slug).not.toContain(`k:${koricaZa(g.slug).kadar}`);
    }
  });

  it("никое ръководство няма два поредни раздела без картинка", () => {
    for (const g of GUIDES) {
      const v = viziiZa(g);
      const prazni = g.sections.map((s) => s.id in v && !v[s.id]);
      prazni.forEach((p, i) => expect(p && prazni[i + 1], `${g.slug}: ${g.sections[i].id}`).toBeFalsy());
    }
  });

  it("непознат раздел получава сцена по думите в заглавието", () => {
    const g = getGuide("kolko-struva-chatbot")!;
    const nov = { slug: "neshto-novo", sections: [{ id: "x", h2: "Колко струва всичко това", blocks: [] }] };
    expect(viziiZa(nov).x).toBe("smetka");
    expect(viziiZa({ slug: g.slug, sections: [{ id: "nov", h2: "Телефонът след 18 ч.", blocks: [] }] }).nov).toBe("glas");
  });

  it("всеки ключ в картата е ръководство", () => {
    for (const slug of Object.keys(PO_RAZDEL)) expect(getGuide(slug), slug).toBeTruthy();
  });
});
