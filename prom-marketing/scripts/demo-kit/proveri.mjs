#!/usr/bin/env node
/* Проверява едно демо върху комплекта: node scripts/demo-kit/proveri.mjs <папка>
   Гърми при останал маркер за попълване, ${…} в низ с кавички, страница извън комплекта или над 900 собствени реда (предупреждава над 600). */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const papka = process.argv[2];
if (!papka || !existsSync(papka)) {
  console.error(`❌ няма папка: ${papka ?? "(дай папката на демото)"}`);
  process.exit(2);
}
const vsichki = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? vsichki(join(d, f)) : [join(d, f)]));
const failove = vsichki(papka).filter((f) => /\.(tsx?|css)$/.test(f) && !/\.test\./.test(f));

let zle = false;
let redove = 0;
const CHASTI = ["Nachalo", "Chuhme", "Rama", "Vodach", "DnesS", "Vaprosi", "Krai", "DolnaLenta"];
let stranica = false;
const chasti = new Set();
const markeri = [];
const nizove = [];
for (const f of failove) {
  const s = readFileSync(f, "utf8");
  const r = s.trimEnd().split("\n");
  redove += r.length;
  if (s.includes("@/components/demo-kit")) {
    stranica ||= /<DemoStranica\b/.test(s);
    for (const c of CHASTI) if (new RegExp(`<${c}\\b`).test(s)) chasti.add(c);
  }
  r.forEach((x, i) => {
    if (x.includes("«")) markeri.push(`${relative(papka, f)}:${i + 1}: ${x.trim().slice(0, 90)}`);
    /* ${…} в низ с двойни кавички излиза буквално пред клиента. Ред с обратен апостроф се пропуска. */
    if (!f.endsWith(".css") && !x.includes("`") && /"[^"]*\$\{[^"]*"/.test(x)) nizove.push(`${relative(papka, f)}:${i + 1}: ${x.trim().slice(0, 90)}`);
  });
}
const ne = (m) => {
  zle = true;
  console.log(`❌ ${m}`);
};
if (markeri.length) ne(`непопълнени места: ${markeri.length}\n   ${markeri.slice(0, 8).join("\n   ")}`);
else console.log("✅ няма непопълнени места");
if (nizove.length) ne(`\${…} в низ с кавички (ще се покаже буквално): ${nizove.length}\n   ${nizove.slice(0, 5).join("\n   ")}`);
/* Стъпва върху комплекта = страницата е DemoStranica, или поне 3 от неговите части, сглобени на ръка. */
if (stranica || chasti.size >= 3) console.log(`✅ стъпва върху комплекта (${stranica ? "DemoStranica" : [...chasti].join(", ")})`);
else ne("не стъпва върху комплекта: няма <DemoStranica> и под 3 от частите му (Nachalo, Chuhme, Rama, Vodach, DnesS, Vaprosi, Krai, DolnaLenta)");
if (redove > 900) ne(`собствени редове: ${redove} (над 900, повтаряш нещо от комплекта)`);
else console.log(`${redove > 600 ? "⚠️" : "✅"} собствени редове: ${redove}${redove > 600 ? " (целта е до 600)" : ""}`);
process.exit(zle ? 1 : 0);
