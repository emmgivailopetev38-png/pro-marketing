#!/usr/bin/env node
/* Скелет на ново лично демо върху комплекта.
   node scripts/demo-kit/novo.mjs <ekip|partnyor> <tema> <ime> [--slug kamelia] [--vid topla] [--shrift rubik-onest] [--obrashtenie ti|vie] [--kade <корен>]
   ekip → app/demo/<tema>/<ime>/ · partnyor → app/t/[slug]/demo/<ime>/ (само за нейния slug).
   Всяко място за попълване е в двойни ъглови кавички; proveri.mjs не пуска демо, в което е останало. */
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { danniTs, demoTsx, modulCss, ogTsx, pageEkip, pagePartnyor, uauTsx } from "./shabloni.mjs";

const TUK = dirname(fileURLToPath(import.meta.url));
const VIDOVE = ["topla", "hladna", "tamna", "zelena", "grafit", "vino"];
const SHRIFTOVE = readdirSync(join(TUK, "../../components/demo-kit/shriftove")).map((f) => f.replace(/\.ts$/, ""));

function kray(m) {
  console.error(`❌ ${m}`);
  process.exit(1);
}

const poz = [];
const opt = {};
const arg = process.argv.slice(2);
for (let i = 0; i < arg.length; i++) {
  if (arg[i].startsWith("--")) opt[arg[i].slice(2)] = arg[++i];
  else poz.push(arg[i]);
}
const [chie, tema, ime] = poz;
if (!["ekip", "partnyor"].includes(chie) || !tema || !ime) kray("Ползване: novo.mjs <ekip|partnyor> <tema> <ime> [--slug …] [--vid …] [--shrift …] [--obrashtenie ti|vie] [--kade …]");
for (const [k, v] of [["tema", tema], ["ime", ime], ["slug", opt.slug ?? "x"]]) if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(v)) kray(`${k} е само с малки латински букви, цифри и тире: „${v}“`);
if (chie === "partnyor" && !opt.slug) kray("За партньор трябва --slug (напр. --slug kamelia)");
const vid = opt.vid ?? "topla";
if (!VIDOVE.includes(vid)) kray(`--vid е едно от: ${VIDOVE.join(", ")}`);
const shrift = opt.shrift ?? "rubik-onest";
if (!SHRIFTOVE.includes(shrift)) kray(`--shrift е едно от: ${SHRIFTOVE.join(", ")}`);
const obr = opt.obrashtenie ?? (chie === "partnyor" ? "vie" : "ti");
if (!["ti", "vie"].includes(obr)) kray("--obrashtenie е ti или vie");

const pat = chie === "ekip" ? `/demo/${tema}/${ime}` : `/t/${opt.slug}/demo/${ime}`;
const papka = join(resolve(opt.kade ?? process.cwd()), chie === "ekip" ? `app/demo/${tema}/${ime}` : `app/t/[slug]/demo/${ime}`);
if (existsSync(papka)) kray(`Папката вече съществува: ${papka}`);

const Ime = ime.split("-").map((d) => d[0].toUpperCase() + d.slice(1)).join("");
const c = { chie, tema, ime, Ime, slug: opt.slug, vid, shrift, obr, url: `https://promarketing.pw${pat}`, pat };
const failove = {
  "page.tsx": chie === "ekip" ? pageEkip(c) : pagePartnyor(c),
  "danni.ts": danniTs(c),
  [`${Ime}Demo.tsx`]: demoTsx(c),
  "Uau.tsx": uauTsx(c),
  "opengraph-image.tsx": ogTsx(c),
  [`${ime}.module.css`]: modulCss(c),
};
mkdirSync(papka, { recursive: true });
for (const [f, s] of Object.entries(failove)) writeFileSync(join(papka, f), s);
console.log(`✅ ${papka}\n   ${Object.entries(failove).map(([f, s]) => `${f} ${s.trimEnd().split("\n").length}`).join(" · ")}\n   Попълни danni.ts, после Uau.tsx. Проверка: node scripts/demo-kit/proveri.mjs "${chie === "ekip" ? `app/demo/${tema}/${ime}` : `app/t/[slug]/demo/${ime}`}"`);
