/* =====================================================================
   VideoObject за видеата на /portfolio, /uspehi, /otzivi и /booking.

   Без маркиране Google вижда само <video> таг. Имената и описанията идват
   от същите данни, които рисуват картите, за да съвпадат с видимото.

   uploadDate е ИСТИНСКАТА дата, на която mp4 файлът е качен на сайта:
     git log --diff-filter=A --format=%aI -- public<път>
   Ново видео → нов ред в KACHENI. Без ред видеото не получава маркиране
   (по-добре без, отколкото с измислена дата), а тестът videa.test.ts гърми.
   ===================================================================== */

import type { PortfolioVideo } from "@/lib/site/portfolio";
import type { Video } from "@/lib/site/uspehi";
import type { Karta } from "@/lib/site/otzivi-videa";
import { videoSchema } from "./schema";

const GRUPI: ReadonlyArray<readonly [data: string, fajlove: readonly string[]]> = [
  [
    "2026-11-13T19:18:54+02:00",
    [
      "alinee-asmr", "alinee-hero", "alinee-tava", "donkey-v2", "donkey-v6", "ge-a04", "ge-f02",
      "ge-m05", "homers-demo", "homers-k01", "homers-masivna", "homers-parcel", "homers-z01",
      "precise-v1", "premium", "shok-sh01", "shok-v01", "trip-a01", "trip-n01", "trip-t01",
      "vaglenche",
    ].map((id) => `/portfolio/${id}.mp4`),
  ],
  [
    "2026-11-03T13:11:02+02:00",
    ["komanden-centar", "eli-zvani", "palen-otchet", "ot-kolata", "predi-sled"].map((s) => `/videa/${s}.mp4`),
  ],
  ["2026-11-25T17:50:30+02:00", ["stroitel", "ivo", "neli", "kati"].map((s) => `/otzivi/video/${s}.mp4`)],
  ["2026-12-04T12:46:29+02:00", ["/ivailo/viber/0412-v-otziv-neli.mp4"]],
];

export const KACHENI: ReadonlyMap<string, string> = new Map(
  GRUPI.flatMap(([data, fajlove]) => fajlove.map((f) => [f, data] as const)),
);

/** „1:15“ → „PT1M15S“ (ISO 8601, както го иска schema.org). */
export function prodaljitelnost(len: string): string {
  const [m, s] = len.split(":").map(Number);
  return `PT${m ? `${m}M` : ""}${s}S`;
}

type Vhod = { name: string; description: string; mp4: string; poster: string; len: string };

function vazel({ name, description, mp4, poster, len }: Vhod) {
  const uploadDate = KACHENI.get(mp4);
  if (!uploadDate) return [];
  return [
    videoSchema({
      name,
      description,
      contentPath: mp4,
      thumbnailPath: poster,
      uploadDate,
      duration: prodaljitelnost(len),
    }),
  ];
}

/** Клиентските и пробните видеа на /portfolio. */
export function videaOtPortfolio(videa: readonly PortfolioVideo[]) {
  return videa.flatMap((v) =>
    vazel({
      name: v.title,
      description: [v.what, `${v.bransh}.`, v.etiket ? `${v.etiket}.` : ""].filter(Boolean).join(" "),
      mp4: `/portfolio/${v.id}.mp4`,
      poster: `/portfolio/${v.id}.jpg`,
      len: v.len,
    }),
  );
}

/** Видеата от системата (/uspehi и три от тях на /portfolio). */
export function videaOtSistemata(videa: readonly Video[]) {
  return videa.flatMap((v) =>
    vazel({
      name: v.title,
      description: [`${v.scene}: ${v.title}`, v.ai ? `🤖 ${v.ai}.` : ""].filter(Boolean).join(" "),
      mp4: `/videa/${v.slug}.mp4`,
      poster: `/videa/${v.slug}.jpg`,
      len: v.len,
    }),
  );
}

/** Видео отзивите. Цитат в името — само когато е казан в самото видео (без `cite`). */
export function videaOtOtzivi(karti: readonly Karta[]) {
  return karti.flatMap((k) =>
    vazel({
      name: k.cite ? `Кратък видео отзив: ${k.who}, ${k.role}` : `${k.who}: „${k.quote}“`,
      description: `Видео отзив. ${k.who}, ${k.role}. ${k.rezultat}`,
      mp4: k.video,
      poster: k.poster,
      len: k.len,
    }),
  );
}
