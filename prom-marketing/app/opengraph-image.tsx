// Картинката при споделяне на линк (Viber, WhatsApp, Facebook, LinkedIn).
// 20.12.2026: Ивайло поиска портрета „PETEV AI“ с червения фон (същият като
// профилната му в чатовете) вместо тъмната плочка със знака. Файлът е готов
// (1200×630, портретът в средата, надпис „AI изображение“ долу в средата, за да
// остава и в квадратния преглед; JPEG коментар „AI-generated … EU AI Act Art. 50“)
// в public/images/og/petevai-og.jpg — тук само го сервираме на /opengraph-image.
// Изворът: ~/Documents/Pro Marketing/Лого/petevai-cherveno-portret-1254.jpg

import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const alt = "Ивайло Петев · PETEV AI · AI автоматизации за бизнеса";
export const size = { width: 1200, height: 630 };
export const contentType = "image/jpeg";

export default async function Image() {
  const file = await readFile(join(process.cwd(), "public/images/og/petevai-og.jpg"));
  return new Response(new Uint8Array(file), {
    headers: { "Content-Type": "image/jpeg" },
  });
}
