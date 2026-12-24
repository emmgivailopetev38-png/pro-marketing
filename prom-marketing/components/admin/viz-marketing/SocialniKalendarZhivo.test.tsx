// @vitest-environment node
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { SocialniKalendarZhivo } from "./SocialniKalendarZhivo";

/* Постовете не идват никога: така се вижда само това, което стои, докато се четат. */
vi.mock("@/lib/admin/viz-marketing/social-zarezhdane", () => ({ nasrocheniPostove: () => new Promise(() => {}) }));

const html = (platformi: string[]) => renderToStaticMarkup(<SocialniKalendarZhivo akaunti={platformi.map((platform, i) => ({ id: `a${i}`, platform }))} />);

describe("SocialniKalendarZhivo", () => {
  it("пази мястото на готовия календар, докато се четат постовете: 197 px и по 35 px на мрежа", () => {
    const h = html(["facebook", "instagram", "tiktok", "youtube"]);
    expect(h).toContain("--mk-v:337px");
    expect(h).toContain("--mk-v-tel:377px");
    expect(h).toContain("Чета насрочените постове…");
  });

  it("двата вида TikTok са един ред, а без нито един канал мястото е за един ред", () => {
    expect(html(["tiktok", "tiktok_business", "facebook"])).toContain("--mk-v:267px");
    expect(html([])).toContain("--mk-v:232px");
  });
});
