// Двете спални и коридорът по чертежа: легло с таблата на северната стена,
// гардероб по цялата южна стена до вратата, шкаф за обувки в коридора.

import { OTSTOYANIA, RAZMERI, type StaiaId } from "./danni";
import { lica, mb, pr, r2, r3, type R } from "./proekt-osnova";
import { dagaKutia, dagaUdrya, slobodnoPred, type Vrati } from "./proekt-prostor";
import { razst, smx } from "./proekt-banya";
import type { Mebel, ProektStaia, Proverka, Stena } from "./tipove";

export type StaiRezultat = {
  mebeli: Mebel[];
  proverki: Proverka[];
  akcentStena: { stenaId: string; strana: "minus" | "plus"; dalzh: number } | null;
};

function spalnya(id: StaiaId, s: ProektStaia, steni: Stena[], vrati: Vrati, mebeli: Mebel[], proverki: Proverka[]) {
  const S = lica(s.r, steni);
  const LG = RAZMERI.leglo;
  const xc = r2((S.x0 + S.x1) / 2);
  const leglo = pr(xc - LG.sh / 2, S.y0, xc + LG.sh / 2, S.y0 + LG.d);
  mebeli.push(mb(`leglo-${id}`, "leglo", id, leglo, "S", 1.05, "zavivka", { mat2: "dekor" }));
  mebeli.push(mb(`noshtno-1-${id}`, "noshtnoShkafche", id, pr(leglo.x0 - 0.47, S.y0, leglo.x0 - 0.02, S.y0 + 0.4), "S", 0.5, "dekor"));
  mebeli.push(mb(`noshtno-2-${id}`, "noshtnoShkafche", id, pr(leglo.x1 + 0.02, S.y0, leglo.x1 + 0.47, S.y0 + 0.4), "S", 0.5, "dekor"));
  // гардеробът: по южната стена, от стената до 10 см преди крилото на вратата
  const daga = vrati.dagi.find((d) => d.staia === id);
  const kr: R = daga ? dagaKutia(daga) : pr(S.x1, S.y1, S.x1, S.y1);
  const otLyavo = kr.x0 - S.x0 > S.x1 - kr.x1;
  const gx0 = otLyavo ? S.x0 : r3(kr.x1 + 0.1);
  const gx1 = otLyavo ? r3(kr.x0 - 0.1) : S.x1;
  const garderob = pr(gx0, S.y1 - RAZMERI.garderobD, gx1, S.y1);
  mebeli.push(mb(`garderob-${id}`, "garderob", id, garderob, "N", 2.4, "dekor"));
  const prohod = slobodnoPred(leglo, "S", S, [{ r: garderob }]);
  proverki.push({
    id: `leglo-${id}`,
    tekst: `${s.ime}: легло ${smx(LG.sh, LG.d)}, гардероб ${smx(garderob.x1 - garderob.x0, RAZMERI.garderobD)} · между тях ${razst(prohod)}`,
    podrobno: `нужни са ${razst(OTSTOYANIA.kraiLegloto)}`,
    ok: prohod >= OTSTOYANIA.kraiLegloto - 1e-6,
  });
}

export function sglobiDrugiStai(stai: ProektStaia[], steni: Stena[], vrati: Vrati): StaiRezultat {
  const mebeli: Mebel[] = [];
  const proverki: Proverka[] = [];
  const st = (id: StaiaId) => stai.find((s) => s.id === id) as ProektStaia;

  spalnya("spalnya1", st("spalnya1"), steni, vrati, mebeli, proverki);
  spalnya("spalnya2", st("spalnya2"), steni, vrati, mebeli, proverki);

  // стената зад леглото в спалня 2: северната външна стена
  const s2 = lica(st("spalnya2").r, steni);
  const akcent = steni.find((s) => s.id === "vn-s2-sever");
  const akcentStena = akcent ? { stenaId: akcent.id, strana: "plus" as const, dalzh: r3(s2.x1 - s2.x0) } : null;

  // коридорът: шкаф за обувки и закачалка по северната стена, извън крилото на входната врата
  const K = lica(st("koridor").r, steni);
  const vhodna = vrati.dagi.find((d) => d.id === "vhodna");
  const sx0 = r3(Math.max(K.x0 + 0.12, vhodna ? dagaKutia(vhodna).x1 + 0.05 : 0));
  const shkaf = pr(sx0, K.y0, sx0 + 0.9, K.y0 + 0.35);
  mebeli.push(mb("shkaf-koridor", "shkafKoridor", "koridor", shkaf, "S", 1.1, "dekor"));
  mebeli.push(mb("zakachalka", "zakachalka", "koridor", pr(shkaf.x0 + 0.2, K.y0, shkaf.x1 - 0.2, K.y0 + 0.08), "S", 0.25, "metalMebeli", { z: 1.55 }));
  const shir = r3(K.y1 - shkaf.y1);
  const vKriloto = vhodna ? dagaUdrya(shkaf, vhodna) : false;
  proverki.push({
    id: "koridor",
    tekst: `Коридор: шкаф за обувки ${smx(shkaf.x1 - shkaf.x0, shkaf.y1 - shkaf.y0)} · остават ${razst(shir)} за минаване`,
    podrobno: vKriloto ? "шкафът е в крилото на входната врата" : `нужни са ${razst(OTSTOYANIA.pateka)}, входната врата се отваря свободно`,
    ok: shir >= OTSTOYANIA.pateka - 1e-6 && !vKriloto,
  });

  return { mebeli, proverki, akcentStena };
}
