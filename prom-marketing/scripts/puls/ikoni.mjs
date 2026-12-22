// Прави иконите на „Пулс“ от един знак (ЕКГ линия). Пускане: node scripts/puls/ikoni.mjs
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const kade = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../public/puls");
const LINIA = "M-150 22H-84L-58 -18L-26 104L22 -128L56 62L76 22H150";

/** `dial` — каква част от ширината заема знакът */
function svg({ dial, fon = true, cviat = "#22d3ee", debelina = 26 }) {
  const m = (512 * dial) / (300 + debelina);
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  ${fon ? '<rect width="512" height="512" fill="#05070d"/>' : ""}
  <g transform="translate(256 256) scale(${m}) translate(0 12)" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path d="${LINIA}" stroke="${cviat}" stroke-width="${debelina}"/>
  </g></svg>`);
}

const IKONI = [
  ["ikona-192.png", 192, svg({ dial: 0.74 }), true],
  ["ikona-512.png", 512, svg({ dial: 0.74 }), true],
  ["ikona-maskable-512.png", 512, svg({ dial: 0.56 }), true],
  ["apple-180.png", 180, svg({ dial: 0.72 }), true],
  ["znachka-96.png", 96, svg({ dial: 0.94, fon: false, cviat: "#ffffff", debelina: 34 }), false],
];

await mkdir(kade, { recursive: true });
for (const [ime, px, iztochnik, platen] of IKONI) {
  let s = sharp(iztochnik).resize(px, px);
  if (platen) s = s.flatten({ background: "#05070d" });
  await s.png({ compressionLevel: 9 }).toFile(path.join(kade, ime));
  console.log(ime, `${px}×${px}`);
}
