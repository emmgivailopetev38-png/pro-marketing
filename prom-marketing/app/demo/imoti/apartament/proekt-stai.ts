// Спалнята, детската и коридорът.

import { OTSTOYANIA, OTVORI, RAZMERI } from "./danni";
import { lica, mb, pr, r2, r3, staiaR } from "./proekt-osnova";
import { dagaKutia, slobodnoPred, type Vrati } from "./proekt-prostor";
import { razst, smx } from "./proekt-banya";
import type { Mebel, Proverka, Stena } from "./tipove";

export type StaiRezultat = {
  mebeli: Mebel[];
  proverki: Proverka[];
  akcentStena: { stenaId: string; strana: "minus" | "plus" } | null;
};

export function sglobiDrugiStai(steni: Stena[], vrati: Vrati): StaiRezultat {
  const mebeli: Mebel[] = [];
  const proverki: Proverka[] = [];

  // ───────── спалнята: таблата на стената към дневната ─────────
  const S = lica(staiaR("spalnya"), steni);
  const LG = RAZMERI.leglo;
  const yc = r2((S.y0 + S.y1) / 2 - 0.1);
  const leglo = pr(S.x0, yc - LG.sh / 2, S.x0 + LG.d, yc + LG.sh / 2);
  mebeli.push(mb("leglo", "leglo", "spalnya", leglo, "E", 1.05, "zavivka", { mat2: "dekor" }));
  mebeli.push(mb("noshtno-1", "noshtnoShkafche", "spalnya", pr(S.x0, leglo.y0 - 0.47, S.x0 + 0.4, leglo.y0 - 0.02), "E", 0.5, "dekor"));
  mebeli.push(mb("noshtno-2", "noshtnoShkafche", "spalnya", pr(S.x0, leglo.y1 + 0.02, S.x0 + 0.4, leglo.y1 + 0.47), "E", 0.5, "dekor"));
  const garderob = pr(S.x1 - RAZMERI.garderobD, yc - 1.2, S.x1, yc + 1.2);
  mebeli.push(mb("garderob-spalnya", "garderob", "spalnya", garderob, "W", 2.4, "dekor"));
  const prechki = [{ r: garderob }];
  const nagore = slobodnoPred(leglo, "N", S, prechki);
  const nadolu = slobodnoPred(leglo, "S", S, prechki);
  const prohod = Math.max(nagore, nadolu);
  proverki.push({
    id: "leglo",
    tekst: `Легло ${smx(LG.sh, LG.d)} · отстрани ${razst(prohod)} проход`,
    podrobno: `нужни са ${razst(OTSTOYANIA.kraiLegloto)} поне от едната страна`,
    ok: prohod >= OTSTOYANIA.kraiLegloto - 1e-6,
  });
  const akcent = steni.find((s) => s.id === "s-dnevna-spalnya");
  const akcentStena = akcent ? { stenaId: akcent.id, strana: akcent.lice.plus === "spalnya" ? ("plus" as const) : ("minus" as const) } : null;

  // ───────── детската ─────────
  const D = lica(staiaR("detska"), steni);
  const prozorec = OTVORI.find((o) => o.id === "p-detska");
  const wc = prozorec ? prozorec.c : (D.y0 + D.y1) / 2;
  const dagaD = vrati.dagi.find((d) => d.staia === "detska");
  const doVratata = dagaD ? dagaKutia(dagaD).x0 - 0.1 : D.x1 - 0.1;
  const DL = RAZMERI.detskoLeglo;
  mebeli.push(mb("detsko-leglo", "detskoLeglo", "detska", pr(D.x0, D.y1 - DL.sh, D.x0 + DL.d, D.y1), "E", 0.9, "zavivka", { mat2: "dekor" }));
  mebeli.push(mb("biuro", "biuro", "detska", pr(D.x0, wc - 0.6, D.x0 + 0.6, wc + 0.6), "E", 0.75, "dekor", { mat2: "metalMebeli" }));
  const st = RAZMERI.stol;
  mebeli.push(mb("stol-biuro", "stol", "detska", pr(D.x0 + 0.5, wc - st.sh / 2, D.x0 + 0.5 + st.d, wc + st.sh / 2), "W", 0.85, "dekor", { mat2: "metalMebeli" }));
  mebeli.push(mb("garderob-detska", "garderob", "detska", pr(doVratata - 1.8, D.y0, doVratata, D.y0 + RAZMERI.garderobD), "S", 2.2, "dekor"));
  mebeli.push(mb("polica-detska", "polica", "detska", pr(D.x1 - 0.3, D.y1 - 0.9, D.x1, D.y1 - 0.1), "W", 1.8, "dekor"));
  mebeli.push(mb("kilim-detska", "kilim", "detska", pr(D.x0 + 1.2, wc - 0.5, D.x0 + 2.6, wc + 0.5), "E", 0.01, "kilim"));

  // ───────── коридорът: шкаф за обувки и закачалка, далеч от вратите ─────────
  const K = lica(staiaR("koridor"), steni);
  const podhodD = vrati.podhodi.find((p) => p.id === "v-detska");
  const y0 = r3((podhodD ? podhodD.r.y1 : K.y0) + 0.4);
  const y1 = r3(Math.min(y0 + 1.2, K.y1 - 0.3));
  mebeli.push(mb("shkaf-koridor", "shkafKoridor", "koridor", pr(K.x0, y0, K.x0 + 0.4, y1), "E", 1.1, "dekor"));
  mebeli.push(mb("zakachalka", "zakachalka", "koridor", pr(K.x0, y0 + 0.2, K.x0 + 0.08, y1 - 0.2), "E", 0.25, "metalMebeli", { z: 1.55 }));

  return { mebeli, proverki, akcentStena };
}
