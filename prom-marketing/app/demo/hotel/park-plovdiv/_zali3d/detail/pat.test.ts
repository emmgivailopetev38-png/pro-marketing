import { describe, expect, it } from "vitest";
import { oborudvane } from "../podredbi";
import { ZALI, type PodredbaKey, type ZalaKey } from "../tipove";
import { Pod, prepyatstviya, tochki } from "./pat";

const VSICHKO = { proektor: true, mikrofoni: true, flipchart: true, kafe: true };

describe("разходката в залата", () => {
  for (const zala of Object.keys(ZALI) as ZalaKey[])
    for (const pod of ["kino", "p", "klas"] as PodredbaKey[]) {
      const { cx, d, sh } = oborudvane(zala);
      const prep = prepyatstviya(zala, pod, 999, VSICHKO, []);
      const p = new Pod(sh, d, prep);

      it(`${zala} ${pod}: от вратата се влиза и има поне 2 точки`, () => {
        expect(p.svoboden({ x: cx, z: d - 0.9 })).toBe(true);
        expect(tochki(zala, p).length).toBeGreaterThanOrEqual(2);
      });

      it(`${zala} ${pod}: пътят не минава през мебел или стена`, () => {
        const t = tochki(zala, p);
        for (const a of t)
          for (const b of t) {
            const l = p.pat(a, b);
            expect(l).not.toBeNull();
            for (let i = 1; i < l!.length; i++)
              for (let s = 0; s <= 20; s++) {
                const x = l![i - 1].x + ((l![i].x - l![i - 1].x) * s) / 20;
                const z = l![i - 1].z + ((l![i].z - l![i - 1].z) * s) / 20;
                for (const k of prep) if (x > k.x0 && x < k.x1 && z > k.z0 && z < k.z1) throw new Error(`минава през мебел при ${x.toFixed(2)}, ${z.toFixed(2)}`);
              }
          }
      });
    }

  it("заградено място не е достижимо", () => {
    const p = new Pod(6, 6, [{ x0: 0, x1: 6, z0: 2.5, z1: 3 }]);
    expect(p.pat({ x: 3, z: 5 }, { x: 3, z: 1 })).toBeNull();
  });
});
