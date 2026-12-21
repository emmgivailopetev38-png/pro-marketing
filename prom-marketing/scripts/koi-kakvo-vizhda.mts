/**
 * Кой какво вижда в /ekip — по истинските редове от `team_members`, през същата
 * логика като менюто (lib/team/roles.ts → canSee). Ползва го задачата за CRM-а
 * (【06:05】Системите, ЧАСТ D, т. 6): никога „ролята го дава“ — винаги какво вижда човекът.
 *
 *   node --import tsx scripts/koi-kakvo-vizhda.mts < redove.json
 *
 * redove.json = резултатът от
 *   select full_name, role, org, title, permissions, active from team_members where active
 * Изход: по ред на човек + ⚠️ редовете; код 1, ако има предупреждение.
 */
import { readFileSync } from "node:fs";
import { proveriDostapi, type DostapRow } from "../lib/team/dostapi-rules";

const rows = JSON.parse(readFileSync(0, "utf8")) as DostapRow[];
const out = proveriDostapi(rows);
let warn = 0;
for (const r of out) {
  console.log(`${r.ime} · ${r.vizhda.length} модула: ${r.vizhda.join(", ")}`);
  for (const p of r.preduprezhdenia) {
    warn += 1;
    console.log(`  ⚠️ ${p}`);
  }
}
console.log(warn ? `⚠️ ${warn} разминавания` : "✅ достъпите съвпадат с длъжностите");
process.exit(warn ? 1 : 0);
