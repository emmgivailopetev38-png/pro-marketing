import type { MetadataRoute } from "next";
import { PILLAR_PAGES, SUPPORTING_PAGES, abs } from "@/lib/seo/site";
import { GUIDES } from "@/lib/seo/guides";
import { videoZaKartata } from "@/lib/seo/filmi";

/* =====================================================================
   sitemap.xml — до 27.08.2026 връщаше 404, тоест Google откриваше
   страниците само по вътрешни връзки. При сайт, чиято навигация е
   само лого + телефон, това означаваше, че почти нищо не се откриваше.

   Началната страница е 1.0. Стълбовете — 0.9+. Правните — 0.2.
   `lastModified` имат само ръководствата и видеата, с истинската дата от
   текста (вж. бележката долу). Датата на билда не се подава.
   ===================================================================== */

export default function sitemap(): MetadataRoute.Sitemap {
  // 17.12.2026: махнат `lastModified: now` от статичните страници. Датата на
  // билда казваше на Google „обновено“ при всяко пускане на код, а Google ползва
  // lastmod само ако е последователно вярна — иначе спира да вярва и на
  // истинските дати на ръководствата. Сега дата имат само ръководствата и хъбът.
  return [
    {
      url: abs("/"),
      changeFrequency: "weekly",
      priority: 1,
      alternates: {
        languages: { bg: abs("/"), en: abs("/en"), "x-default": abs("/") },
      },
    },
    ...[...PILLAR_PAGES, ...SUPPORTING_PAGES].map((p) => ({
      url: abs(p.path),
      changeFrequency: p.changeFrequency,
      priority: p.priority,
    })),

    // 03.11.2026 — успехите: числа, видеа, зад кадър.
    { url: abs("/uspehi"), changeFrequency: "weekly" as const, priority: 0.8 },
    { url: abs("/portfolio"), changeFrequency: "weekly" as const, priority: 0.8 },
    // 11.12.2026 — видео отзивите (строителят замъглен, Иво, Нели, Кати).
    { url: abs("/otzivi"), changeFrequency: "monthly" as const, priority: 0.7 },
    { url: abs("/obuchenia-s-vaucher"), changeFrequency: "monthly" as const, priority: 0.6 },
    { url: abs("/obuchenie-az"), changeFrequency: "monthly" as const, priority: 0.5 },
    { url: abs("/demo/protokol"), changeFrequency: "monthly" as const, priority: 0.5 },

    // Хъбът на ръководствата и всяко ръководство. Идват директно от
    // lib/seo/guides.ts — ново ръководство влиза в картата само.
    {
      url: abs("/rakovodstva"),
      // Хъбът се мени, когато се появи ново ръководство — датата е на най-новото.
      lastModified: new Date(GUIDES.reduce((m, g) => (g.updated > m ? g.updated : m), "2026-01-01")),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    },
    ...GUIDES.map((g) => ({
      url: abs(`/rakovodstva/${g.slug}`),
      // Тук датата е истинската от текста, не времето на билда — иначе
      // Google получава „обновено" при всяко пускане на код и спира да
      // вярва на сигнала.
      lastModified: new Date(g.updated),
      changeFrequency: "monthly" as const,
      priority: 0.85,
    })),

    // /video и всеки филм (lib/seo/filmi.ts); датата е на качването в YouTube.
    ...videoZaKartata().map((v, i) => ({
      url: v.url,
      lastModified: new Date(v.lastModified),
      changeFrequency: (i ? "monthly" : "weekly") as "monthly" | "weekly",
      priority: i ? 0.7 : 0.8,
    })),
  ];
}
