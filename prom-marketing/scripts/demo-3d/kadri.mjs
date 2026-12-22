/* Преснима готовите кадри на 3D диорамите: public/demo-3d/<тема>.webp (1200x900, прозрачен фон).
   Пуска се от prom-marketing/ след всяка промяна в components/scena3d/demo:

     npx next dev -p 3000                                  (в друг прозорец)
     node scripts/demo-3d/kadri.mjs                        всички теми
     node scripts/demo-3d/kadri.mjs obyavi,transport       само тези
     URL=http://localhost:9333 node scripts/demo-3d/kadri.mjs

   Скриптът сам създава временната страница app/d3-proba и сам я маха накрая. */
import fs from "node:fs";
import { chromium } from "playwright";
import sharp from "sharp";

const URL_OSNOVA = process.env.URL ?? "http://localhost:3000";
const IZHOD = "public/demo-3d";
const PAPKA = "app/d3-proba";
const vsichki = fs.readdirSync("components/scena3d/demo/temi").filter((x) => x.endsWith(".ts")).map((x) => x.slice(0, -3));
const teme = process.argv[2] ? process.argv[2].split(",") : vsichki;
const nepoznati = teme.filter((t) => !vsichki.includes(t));
if (nepoznati.length) throw new Error(`Няма такава тема: ${nepoznati.join(", ")}`);
if (fs.existsSync(PAPKA)) throw new Error(`${PAPKA} вече съществува, провери я и я махни`);

const STRANICA = `"use client";
import { useEffect, useState } from "react";
import { DemoDiorama } from "@/components/scena3d/demo/DemoDiorama";
import type { ImeTema } from "@/components/scena3d/demo/spisak";
export default function P() {
  const [t, setT] = useState<ImeTema | null>(null);
  useEffect(() => { setT(new URLSearchParams(location.search).get("tema") as ImeTema); }, []);
  return <div id="k" style={{ position: "fixed", inset: 0, zIndex: 9999 }}><style>{"#k figure{height:100vh!important}#k figure>div{border-radius:0}"}</style>{t ? <DemoDiorama tema={t} /> : null}</div>;
}
`;
// остават само предметите и сянката им: без рамка, фон, етикети, бутони и без самия готов кадър
const SAMO_MAKETAT = "html,body,#k,#k figure,#k figure>div{background:transparent!important;box-shadow:none!important}nextjs-portal,[class*=kopcheta],[class*=nadpisi],img[class*=kadar],body>*:not(:has(#k)):not(#k){visibility:hidden!important}";

let br;
try {
  fs.mkdirSync(PAPKA);
  fs.writeFileSync(`${PAPKA}/page.tsx`, STRANICA);
  for (let i = 0; ; i++) {
    const kod = await fetch(`${URL_OSNOVA}/d3-proba`).then((r) => r.status, () => 0);
    if (kod === 200) break;
    if (i > 60) throw new Error(`${URL_OSNOVA}/d3-proba не отговаря (последно ${kod}). Върви ли next dev?`);
    await new Promise((r) => setTimeout(r, 1000));
  }
  br = await chromium.launch({ args: ["--use-gl=angle", ...(process.platform === "darwin" ? ["--use-angle=metal"] : []), "--ignore-gpu-blocklist"] });
  const opashka = [...teme];
  const rabotnik = async () => {
    for (let t = opashka.shift(); t; t = opashka.shift()) {
      const c = await br.newContext({ viewport: { width: 1200, height: 900 }, reducedMotion: "reduce" });
      const p = await c.newPage();
      await p.goto(`${URL_OSNOVA}/d3-proba?tema=${t}`, { waitUntil: "load", timeout: 90_000 });
      await p.waitForSelector('[data-sastoyanie="zhivo"]', { timeout: 60_000 });
      await p.waitForTimeout(1100);
      await p.addStyleTag({ content: SAMO_MAKETAT });
      const snimka = await p.screenshot({ omitBackground: true });
      if ((await sharp(snimka).stats()).isOpaque) throw new Error(`${t}: фонът не е прозрачен`);
      const f = `${IZHOD}/${t}.webp`;
      await sharp(snimka).webp({ quality: 82, alphaQuality: 80, effort: 6 }).toFile(f);
      console.log(t, Math.round(fs.statSync(f).size / 1024) + " KB");
      await c.close();
    }
  };
  await Promise.all([rabotnik(), rabotnik(), rabotnik()]);
} finally {
  await br?.close();
  fs.rmSync(PAPKA, { recursive: true, force: true });
}
