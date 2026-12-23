#!/usr/bin/env node
/* Проверява едно демо върху комплекта: node scripts/demo-kit/proveri.mjs <папка>
   Гърми при останал маркер за попълване, без импорт от комплекта или над 900 собствени реда (предупреждава над 600). */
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
let kit = false;
const markeri = [];
for (const f of failove) {
  const s = readFileSync(f, "utf8");
  const r = s.trimEnd().split("\n");
  redove += r.length;
  kit ||= s.includes("@/components/demo-kit");
  r.forEach((x, i) => x.includes("«") && markeri.push(`${relative(papka, f)}:${i + 1}: ${x.trim().slice(0, 90)}`));
}
const ne = (m) => {
  zle = true;
  console.log(`❌ ${m}`);
};
if (markeri.length) ne(`непопълнени места: ${markeri.length}\n   ${markeri.slice(0, 8).join("\n   ")}`);
else console.log("✅ няма непопълнени места");
if (kit) console.log("✅ стъпва върху комплекта");
else ne("няма импорт от @/components/demo-kit");
if (redove > 900) ne(`собствени редове: ${redove} (над 900, повтаряш нещо от комплекта)`);
else console.log(`${redove > 600 ? "⚠️" : "✅"} собствени редове: ${redove}${redove > 600 ? " (целта е до 600)" : ""}`);
process.exit(zle ? 1 : 0);
