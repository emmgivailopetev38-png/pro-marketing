import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Ikona, VIDOVE } from "./ikoni";

/* Страницата показва файловете от public/karta/. Тук се пази, че са точно
   рисунките от ikoni.tsx. Нови файлове: KARTA_ZAPISHI=1 npx vitest run <този файл> */
const pat = (vid: string) => `public/karta/${vid}.svg`;

describe("картинките в картата на системата", () => {
  it.each(VIDOVE)("%s: файлът е същият като рисунката", (vid) => {
    const svg = `${renderToStaticMarkup(createElement(Ikona, { vid }))}\n`;
    if (process.env.KARTA_ZAPISHI) {
      mkdirSync("public/karta", { recursive: true });
      writeFileSync(pat(vid), svg);
    }
    expect(readFileSync(pat(vid), "utf8")).toBe(svg);
  });
});
