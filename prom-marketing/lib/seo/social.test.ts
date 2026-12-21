import { describe, expect, it } from "vitest";
import { OG_IMAGES, withSocial } from "./social";

describe("withSocial — споделянето на едно място", () => {
  it("страница с openGraph без картинка получава /opengraph-image 1200×630 и twitter на самата страница", () => {
    const m = withSocial({
      title: { absolute: "AI агенти" },
      description: "Описание на страницата",
      alternates: { canonical: "https://promarketing.pw/ai-agenti" },
      robots: { index: true, follow: true },
      openGraph: { type: "article", title: "AI агенти", description: "Описание на страницата" },
    });
    const img = (m.openGraph?.images as { url: string; width: number; height: number }[])[0];
    expect(img.url).toBe("https://promarketing.pw/opengraph-image?v=petevai");
    expect([img.width, img.height]).toEqual([1200, 630]);
    expect((m.openGraph as { type?: string }).type).toBe("article");
    expect(m.twitter).toMatchObject({ card: "summary_large_image", title: "AI агенти", description: "Описание на страницата" });
    expect(m.twitter?.images).toEqual(OG_IMAGES);
    expect(m.robots).toEqual({ index: true, follow: true });
    expect(m.alternates?.canonical).toBe("https://promarketing.pw/ai-agenti");
  });

  it("собствената картинка остава", () => {
    const own = [{ url: "https://promarketing.pw/x.png", width: 1200, height: 630 }];
    const m = withSocial({ title: "T", openGraph: { title: "T", images: own } });
    expect(m.openGraph?.images).toBe(own);
    expect(m.twitter?.images).toBe(own);
  });

  it("без openGraph (напр. /ai-reshenia) се прави от заглавието, описанието и canonical", () => {
    const m = withSocial({ title: { absolute: "AI решения" }, description: "Д", alternates: { canonical: "/ai-reshenia" } });
    expect(m.openGraph).toMatchObject({ title: "AI решения", description: "Д", url: "/ai-reshenia", locale: "bg_BG" });
    expect(m.openGraph?.images).toEqual(OG_IMAGES);
    expect(m.twitter).toMatchObject({ card: "summary_large_image", title: "AI решения" });
  });
});
