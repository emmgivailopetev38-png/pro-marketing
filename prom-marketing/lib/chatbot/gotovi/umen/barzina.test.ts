// @vitest-environment node
import { existsSync, writeFileSync } from "node:fs";
import { expect, it } from "vitest";
import { stariTablici } from "../stari-tablici";
import { NACHALO } from "../tipove";
import { umen } from "./index";

const PAPKA = "/private/tmp/claude-501/s/866165933290/scratchpad/chat2";
const NAI_MNOGO_PATI = 3;
const POVTORENIYA = 5;

const vsichki = stariTablici().ochakvano.map(([t]) => t);
const krachka = Math.floor(vsichki.length / 194);
const DALGI = [
  "имам автосервиз и изпускам обаждания, а жена ми отговаря на съобщенията вечер. ".repeat(8).slice(0, 600),
  "колко струва и за колко време става, правите ли сайтове и реклами? ".repeat(9).slice(0, 600),
  "щраусите бягат бързо по пясъка край морето и никой не ги гони. ".repeat(10).slice(0, 600),
  "абракадабра ".repeat(50).slice(0, 600),
  "здравейте, гледах ви в тикток и искам да питам нещо за моята работа. ".repeat(9).slice(0, 600),
  "ъъъ ммм ".repeat(75).slice(0, 600),
];
const SAOBSHTENIYA = [...vsichki.filter((_, i) => i % krachka === 0).slice(0, 194), ...DALGI];

const mediana = (x: number[]): number => [...x].sort((a, b) => a - b)[Math.floor(x.length / 2)];
/** Най-доброто от няколко пускания: останалото е шумът на машината. */
function izmeri(f: () => unknown): number {
  let nai = Infinity;
  for (let i = 0; i < POVTORENIYA; i++) {
    const t = performance.now();
    f();
    nai = Math.min(nai, performance.now() - t);
  }
  return nai;
}

it("umen.reshi е до три пъти по-бавен от ядрото", () => {
  expect(SAOBSHTENIYA).toHaveLength(200);
  for (const tekst of SAOBSHTENIYA) umen.reshi({ tekst }); // загряване
  const red = SAOBSHTENIYA.map((tekst) => ({ tekst, yadro: izmeri(() => umen.yadroZa({ tekst })), umen: izmeri(() => umen.reshi({ tekst }, NACHALO)) }));
  const yadro = mediana(red.map((x) => x.yadro));
  const obshto = mediana(red.map((x) => x.umen));
  const naiBavno = red.reduce((a, b) => (b.umen > a.umen ? b : a));
  const dalgi = red.slice(-DALGI.length).map((x) => ({ znaci: x.tekst.length, yadroMs: x.yadro, umenMs: x.umen, pati: x.umen / x.yadro }));
  if (existsSync(PAPKA)) {
    writeFileSync(
      `${PAPKA}/barzina.json`,
      JSON.stringify({ saobshteniya: red.length, medianaYadroMs: yadro, medianaUmenMs: obshto, pati: obshto / yadro, naiBavno: { tekst: naiBavno.tekst.slice(0, 80), yadroMs: naiBavno.yadro, umenMs: naiBavno.umen }, dalgi }, null, 2),
    );
  }
  expect(obshto / yadro).toBeLessThanOrEqual(NAI_MNOGO_PATI);
  // и дълго поставеният текст: слоевете не бива да го правят по-тежък от това
  for (const x of dalgi) expect(x.pati).toBeLessThanOrEqual(NAI_MNOGO_PATI);
}, 120_000);
