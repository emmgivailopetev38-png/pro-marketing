// @vitest-environment node
import { expect, it } from "vitest";
import { lentaNaChovek } from "./lenta-chovek";

it("нулата прекъсва коритото и остава пунктир", () => {
  const l = lentaNaChovek([148, 61, 27, 9, 0, 0], 148);
  expect(l.patishta).toHaveLength(1);
  expect(l.suho).toEqual([[400, 600]]);
  expect(l.patishta[0]).toMatch(/^M0 0H45C/);
});
it("всичко нула е само пунктир, а едно число е поне видима линия", () => {
  expect(lentaNaChovek([0, 0, 0, 0, 0, 0], 100)).toEqual({ patishta: [], suho: [[0, 600]] });
  expect(lentaNaChovek([0, 1, 0], 1000).patishta).toEqual(["M200 20.8H400V23.3H200Z"]);
});
it("няма счупени числа и при празен екип", () => {
  expect(JSON.stringify(lentaNaChovek([3, 0, 5, 7, 0, 2], 0))).not.toMatch(/NaN|Infinity|null/);
});
