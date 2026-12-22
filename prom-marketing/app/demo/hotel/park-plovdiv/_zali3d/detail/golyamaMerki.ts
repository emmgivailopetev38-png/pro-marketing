/* Мерките на тавана в голямата зала: ползват ги и строежът, и отражението в стъклената стена. */

import { oborudvane } from "../podredbi";
import { ZALI } from "../tipove";

const { sh, d } = Object.values(ZALI).map((z) => oborudvane(z.key)).find((o) => o.golyama)!;

/** Окачената част вляво: широчина и долна граница. */
export const GREDA = { sh: 1.7, y: 2.84 };
const pole = sh - GREDA.sh;

/** LED линиите: редове по z през st, по две в ред. */
export const LED = { z0: 1.7, z1: d - 0.6, st: 2.25, x: [GREDA.sh + pole * 0.26, GREDA.sh + pole * 0.74], pol: pole * 0.18 };
