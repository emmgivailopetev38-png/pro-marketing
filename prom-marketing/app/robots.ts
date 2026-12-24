import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo/site";

/* =====================================================================
   robots.txt — до 27.08.2026 връщаше 404.

   Две решения тук са нарочни:

   1. AI роботите (GPTBot, ClaudeBot, PerplexityBot, Google-Extended) са
      ИЗРИЧНО допуснати. Все повече запитвания идват от хора, които питат
      ChatGPT „коя фирма прави AI автоматизации в България". Забраниш ли
      ги, изчезваш от този канал, а той расте по-бързо от класическото
      търсене.

   2. Клиентските оферти и презентациите са забранени. Те са персонални
      и тънки — в индекса само разреждат авторитета и излагат имена.
   ===================================================================== */

const DISALLOW = [
  "/admin",
  "/api/",
  "/oferta/",
  "/dogovor/",
  "/prezentacia/",
  "/razgovorat/",
  "/pregled/",
  "/pitch",
  "/webinar",
  "/trading",
  "/ai-trading",
  "/v2",
  "/kurs/uspeh",
  // "/model" нарочно НЕ е тук: страницата беше индексирана и трябва Google
  // да я обходи, за да види noindex-а в метаданните ѝ и да я свали.
  // Вътрешните материали за продавачите (ценоразпис, скриптове) — не са за търсачките.
  "/materiali/",
  // Адресите с параметри за проследяване от реклами и споделяне нарочно НЕ са тук
  // (махнати на 24.12.2026): забранен адрес не се отваря, ботът не вижда canonical-а
  // му и външната връзка не предава сигнал към истинската страница.
];

const AI_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-User",
  // 17.12.2026: ботът, с който Claude търси в мрежата (отделен от ClaudeBot за обучение).
  "Claude-SearchBot",
  "anthropic-ai",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "CCBot",
  "cohere-ai",
  "Bytespider",
  "meta-externalagent",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: DISALLOW },
      // Да не си харчим бюджета за обхождане по картинките на админа.
      { userAgent: "Googlebot-Image", allow: ["/images/", "/videa/", "/ads/"], disallow: "/admin" },
      ...AI_CRAWLERS.map((userAgent) => ({
        userAgent,
        allow: "/",
        // Същите забрани като за всички (17.12.2026): преди тук липсваха /trading,
        // /webinar, /materiali/ и др. — AI ботовете виждаха това, което Google не вижда.
        disallow: DISALLOW,
      })),
      // Скрейпъри за чужди SEO инструменти — ядат ресурс, не носят клиенти.
      { userAgent: ["SemrushBot", "AhrefsBot", "MJ12bot", "DotBot", "PetalBot"], disallow: "/" },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
