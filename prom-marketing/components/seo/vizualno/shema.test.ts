import { describe, expect, it } from "vitest";
import { GUIDES } from "@/lib/seo/guides";
import { webPageSchema } from "@/lib/seo/schema";
import { chisloBg } from "./Grafika";
import { articleSchema, denSChas, sKartinka, traeneIso, videaShema } from "./shema";

describe("схемата на ръководствата", () => {
  it("Article има корица с абсолютен адрес и размери", () => {
    for (const g of GUIDES) {
      const img = articleSchema(g).image as { url: string; width: number; height: number };
      expect(img.url).toMatch(/^https:\/\/promarketing\.pw\/demo-3d\/[a-z0-9]+\.webp$/);
      expect([img.width, img.height]).toEqual([1200, 900]);
    }
  });

  it("основната картинка на страницата е корицата, не логото", () => {
    const [w] = sKartinka(webPageSchema({ path: "/x", name: "x", description: "x" }), "kolko-struva-chatbot");
    expect(JSON.stringify(w.primaryImageOfPage)).toContain("/demo-3d/kompyutri.webp");
  });

  it("видеото в текста става VideoObject", () => {
    const [v] = videaShema({
      slug: "x",
      sections: [
        {
          id: "a",
          h2: "A",
          blocks: [
            { type: "video", youtubeId: "abc", zaglavie: "З", opisanie: "О", kacheno: "2026-12-01", sekundi: 754 },
          ],
        },
      ],
    });
    expect(v).toMatchObject({ "@type": "VideoObject", uploadDate: "2026-12-01T12:00:00+02:00", duration: "PT12M34S" });
    expect(denSChas("2026-08-18")).toBe("2026-08-18T12:00:00+03:00");
    expect(traeneIso(60)).toBe("PT1M");
    expect(traeneIso(3600)).toBe("PT1H");
  });

  it("числата се изписват както в текста", () => {
    expect(chisloBg(1500)).toBe("1\u00a0500");
    expect(chisloBg(87.7)).toBe("87,7");
  });
});
