import { describe, expect, it } from "vitest";
import { ZALI, type PodredbaKey, type ZalaKey } from "./tipove";
import { kutiiOborudvane, kutiyaMasa, kutiyaMesto, OTZAD, podredi, vidimiMesta, type Kutiya } from "./podredbi";

const ZALI_K: ZalaKey[] = ["evropa", "balkan"];
const PODREDBI_K: PodredbaKey[] = ["kino", "p", "klas"];
const EPS = 1e-6;

const zastapvat = (a: Kutiya, b: Kutiya) => a.x0 < b.x1 - EPS && b.x0 < a.x1 - EPS && a.z0 < b.z1 - EPS && b.z0 < a.z1 - EPS;

describe("подредбите на залите", () => {
  for (const zala of ZALI_K) {
    for (const pod of PODREDBI_K) {
      const kap = ZALI[zala].kapacitet[pod];
      const { d, sh } = ZALI[zala].razmer;
      const r = podredi(zala, pod);
      const kutii: Kutiya[] = [...r.mesta.map(kutiyaMesto), ...r.masi.map(kutiyaMasa)];

      it(`${zala} ${pod}: точно ${kap} места при пълна зала`, () => {
        expect(r.mesta.length).toBe(kap);
        expect(vidimiMesta(zala, pod, kap)).toBe(kap);
        expect(vidimiMesta(zala, pod, kap + 25)).toBe(kap);
        expect(vidimiMesta(zala, pod, 0)).toBe(0);
      });

      it(`${zala} ${pod}: всичко е вътре в стените и с ≥ 0,6 m пътека откъм вратата`, () => {
        for (const k of kutii) {
          expect(k.x0).toBeGreaterThanOrEqual(0.05);
          expect(k.x1).toBeLessThanOrEqual(sh - 0.05);
          expect(k.z0).toBeGreaterThanOrEqual(0.05);
          expect(k.z1).toBeLessThanOrEqual(d - 0.6);
          expect(k.z1).toBeLessThanOrEqual(d - OTZAD + EPS);
        }
      });

      it(`${zala} ${pod}: нищо не се застъпва (столове, маси, оборудване)`, () => {
        const vsichki = [...kutii, ...kutiiOborudvane(zala)];
        for (let i = 0; i < vsichki.length; i++)
          for (let j = i + 1; j < vsichki.length; j++) {
            const a = vsichki[i];
            const b = vsichki[j];
            if (zastapvat(a, b)) throw new Error(`${a.ime} [${a.x0.toFixed(2)},${a.z0.toFixed(2)}] застъпва ${b.ime} [${b.x0.toFixed(2)},${b.z0.toFixed(2)}]`);
          }
      });

      it(`${zala} ${pod}: местата са отпред назад`, () => {
        if (pod === "p") return; // при П първо са външните места, после вътрешните
        for (let i = 1; i < r.mesta.length; i++) expect(r.mesta[i].z).toBeGreaterThanOrEqual(r.mesta[i - 1].z - EPS);
      });

      it(`${zala} ${pod}: всяка маса е свързана с местата си`, () => {
        for (const m of r.masi) {
          if (!m.vinagi) expect(m.mesta.length).toBeGreaterThan(0);
          for (const i of m.mesta) expect(i).toBeLessThan(kap);
        }
      });
    }
  }
});
