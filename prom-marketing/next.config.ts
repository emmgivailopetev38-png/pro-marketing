import type { NextConfig } from "next";
import { VIBER_KANAL } from "./lib/seo/site";
import { UEBINAR_LINKOVE } from "./lib/uebinar/linkove";

const nextConfig: NextConfig = {
  // Версията на Next в отговорите не помага на никого освен на скенерите.
  poweredByHeader: false,

  images: {
    // AVIF пръв — при снимките на сайта сваля 30-50% спрямо WebP, а LCP
    // е един от трите показателя, по които Google мери страницата.
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    // Плакатите на филмите в /video идват от YouTube (lib/seo/filmi.ts).
    remotePatterns: [{ protocol: "https", hostname: "i.ytimg.com", pathname: "/vi/**" }],
  },

  async redirects() {
    return [
      // ─────────────────────────────────────────────────────────────
      // www → без www, с 301.
      //
      // До 27.08.2026 и двата адреса връщаха 200, тоест целият сайт
      // съществуваше два пъти за Google. Каноничният таг сочеше вярно,
      // но каноничният таг е препоръка; 301 е нареждане. Разделеният
      // авторитет между двата хоста е чиста загуба.
      // ─────────────────────────────────────────────────────────────
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.promarketing.pw" }],
        destination: "https://promarketing.pw/:path*",
        permanent: true,
      },

      // Стари/логични адреси, които хората и роботите пробват.
      { source: "/uslugi", destination: "/ai-avtomatizacia", permanent: true },
      { source: "/ai", destination: "/ai-avtomatizacia", permanent: true },
      { source: "/avtomatizacia", destination: "/ai-avtomatizacia", permanent: true },
      { source: "/chatbot", destination: "/ai-chatbot", permanent: true },
      { source: "/crm", destination: "/ai-crm", permanent: true },
      { source: "/kontakti", destination: "/booking", permanent: true },

      // Играта „ЛОСТ" — тренажорът, през който кандидатите за търговец
      // кандидатстват. Живее в отделен Vercel проект; временен redirect
      // (307), защото после ще се премести на igra.promarketing.pw.
      {
        source: "/rabota",
        destination: "https://igra.promarketing.pw/rabota",
        permanent: false,
      },
      {
        source: "/igra",
        destination: "https://igra.promarketing.pw/rabota",
        permanent: false,
      },

      // „Магазин" беше неточно име: страницата продава услуги, системи и
      // обучения, не стоки. Преименувана на „AI решения" — вярното
      // описание и същевременно реална търсена заявка на български.
      // 301, за да не се губи нищо от стария адрес.
      { source: "/magazin", destination: "/ai-reshenia", permanent: true },
      { source: "/reshenia", destination: "/ai-reshenia", permanent: true },

      // Viber каналът „AI България · Пари с AI“ — кратък адрес за имейли, SMS и
      // съобщения. Временен (307): ако Viber смени поканата, сменя се само тук.
      // ivailopetev.com/viber → каналът на ТЕКУЩОТО издание на уебинара (01.12.2026:
      // нов канал за 03.12). Стои ПРЕДИ общото правило: пренасочванията оттук
      // минават преди middleware-а, затова без този ред печелеше старият канал.
      ...(UEBINAR_LINKOVE.viberKanal
        ? ["ivailopetev.com", "www.ivailopetev.com"].map((host) => ({
            source: "/viber",
            has: [{ type: "host" as const, value: host }],
            destination: UEBINAR_LINKOVE.viberKanal as string,
            permanent: false,
          }))
        : []),
      { source: "/viber", destination: VIBER_KANAL, permanent: false },

      // Старите постнати линкове за календара: promarketing.pw/razgovor даваше
      // 404 (фунията живее на ivailopetev.com). Старото и новото име водят към
      // календара, за да работи всеки некогаш постнат линк. Временни (307).
      ...["promarketing.pw", "www.promarketing.pw"].flatMap((host) =>
        ["/razgovor", "/promyana", "/promqna"].map((source) => ({
          source,
          has: [{ type: "host" as const, value: host }],
          destination: "https://ivailopetev.com/razgovor",
          permanent: false,
        }))
      ),
    ];
  },

  async rewrites() {
    // ivailopetev.com (уебинарът): иконката в таба и на телефона е Ивайло,
    // не логото на Pro Marketing. Адресите в страницата са същите
    // (/favicon.ico, /icon.png, /apple-icon.png) — сменя се само какво връщат
    // на този домейн. beforeFiles, защото иначе файловете от app/ печелят.
    const ivailoIkoni = ["favicon.ico", "icon.png", "apple-icon.png"].map((f) => ({
      source: `/${f}`,
      has: [{ type: "host" as const, value: "ivailopetev.com" }],
      destination: `/ivailo/${f}`,
    }));
    return {
      beforeFiles: ivailoIkoni,
      afterFiles: [
        // Самостоятелна статична страница (Велко) — обслужва се от public/velko/index.html.
        // Скоупната само за /velko; не засяга нито един app/CRM маршрут.
        { source: "/velko", destination: "/velko/index.html" },
        // Демото за Арт Сувенири (Бургас) е статична страница — виж /oferta/art-suveniri.
        { source: "/oferta/art-suveniri/demo", destination: "/oferta/art-suveniri/demo/index.html" },
        // Демото „Община с AI“ (малка и голяма община) е статична страница в public/demo/obshtina.
        { source: "/demo/obshtina", destination: "/demo/obshtina/index.html" },
      ],
      fallback: [],
    };
  },

  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // Не помага на класирането пряко, но е част от „сайтът е поддържан".
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-DNS-Prefetch-Control", value: "on" },
        ],
      },
      {
        // Материалите за продавачите съдържат вътрешни цени: да не влизат в индекса
        // дори ако някой линк изтече (robots.txt само спира обхождането).
        source: "/materiali/:file*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        // Договорът на клиента (24.12.2026): тайният линк не бива да изтича през Referer, кеш или търсачка.
        // Стои след общия запис, за да надделее неговият Referrer-Policy.
        source: "/dogovor/:path*",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Cache-Control", value: "private, no-store" },
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
        ],
      },
      {
        // Обложките на „Отзиви от срещите“: страниците са noindex, картинките също.
        source: "/otzivi-sreshti/:file*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        // Картинките и видеата се сменят рядко — нека кешът работи.
        source: "/:path(videa|images|ads|vsl)/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
};

export default nextConfig;
