// Банята, WC и П.пом. по чертежа: санитарията в мащаб, мивката между крилото
// на вратата и тоалетната, пералнята в П.пом., проверките и поправките на агента.

import { MIVKI, OTSTOYANIA, OTVORI, RAZMERI, VISOCHINA_PLOCHKI, type MivkaId } from "./danni";
import { chislo, metri, sm } from "./format";
import { lica, mb, pr, r3, type R } from "./proekt-osnova";
import { dagaKutia, dagaUdrya, nameriMesto, slobodnoPred, type Prechka, type Vrati } from "./proekt-prostor";
import type { Etiket, Kota, Mebel, Popravka, ProektStaia, Proverka, Stena } from "./tipove";

export type BanyaRezultat = {
  mebeli: Mebel[];
  proverki: Proverka[];
  popravki: Popravka[];
  koti: Kota[];
  etiketi: Etiket[];
  belezhka: string;
  mivka: { sh: number; d: number };
};

export const razst = (n: number) => (n < 1 ? sm(n) : metri(n));
export const smx = (a: number, b: number) => `${chislo(Math.round(a * 100), 0)} × ${chislo(Math.round(b * 100), 0)} см`;
export const mx = (a: number, b: number) => `${chislo(a)} × ${chislo(b)} м`;

const nameri = (stai: ProektStaia[], id: ProektStaia["id"]) => stai.find((s) => s.id === id) as ProektStaia;

export function sglobiBanya(mivkaId: MivkaId, stai: ProektStaia[], steni: Stena[], vrati: Vrati, plochka: { sh: number; v: number }): BanyaRezultat {
  const banya = nameri(stai, "banya");
  const B = lica(banya.chasti[0], steni); // горната част: 2,28 × 1,20
  const K = lica(banya.chasti[1], steni); // частта надолу: 0,93 широка
  const vrata = OTVORI.find((o) => o.kam === "banya" && o.vid === "vrata");
  if (!vrata) throw new Error("Банята няма врата");
  const dagaB = vrati.dagi.find((d) => d.id === vrata.id);
  const krilo = dagaB ? dagaKutia(dagaB) : pr(B.x0, B.y0, B.x0, B.y0);
  const mebeli: Mebel[] = [];
  const proverki: Proverka[] = [];
  const popravki: Popravka[] = [];

  // душ в долния край на тясната част, до двете външни стени
  const D = RAZMERI.dush;
  const dR = pr(K.x1 - D.sh, K.y1 - D.d, K.x1, K.y1);
  mebeli.push(mb("dush", "dush", "banya", dR, "N", 2.0, "staklo", { mat2: "metalSmesitel" }));

  // стенна тоалетна на северната стена, на 38 см от източната; бойлерът над нея
  const T = RAZMERI.toaletna;
  const tx = r3(B.x1 - OTSTOYANIA.toaletnaOtStena);
  const tR = pr(tx - T.sh / 2, B.y0, tx + T.sh / 2, B.y0 + T.d);
  mebeli.push(mb("toaletna", "toaletna", "banya", tR, "S", 0.42, "keramika", { mat2: "metalSmesitel" }));
  const br = RAZMERI.boiler.r;
  mebeli.push(mb("boiler", "boiler", "banya", pr(tx - br, B.y0, tx + br, B.y0 + 2 * br), "S", RAZMERI.boiler.v, "keramika", { z: 1.4 }));

  // мивката: на северната стена, след крилото на вратата, преди тоалетната
  const ot = r3(krilo.x1 + OTSTOYANIA.mivkaDoKriloto);
  const doT = r3(tR.x0 - OTSTOYANIA.mivkaDoToaletna);
  const mesto = r3(doT - ot);
  const iskana = MIVKI.find((m) => m.id === mivkaId) ?? MIVKI[1];
  const vlizat = MIVKI.filter((m) => m.sh <= mesto + 1e-6);
  const izbrana = iskana.sh <= mesto + 1e-6 ? iskana : (vlizat[vlizat.length - 1] ?? MIVKI[0]);
  if (izbrana.id !== iskana.id) {
    popravki.push({
      tekst: `Първо сложих мивка ${sm(iskana.sh)}. Между крилото на вратата и тоалетната остават ${sm(mesto)}. Смених я на ${sm(izbrana.sh)}.`,
    });
  }
  const mc = r3(ot + Math.min(mesto, iskana.sh) / 2);
  const mR = pr(mc - izbrana.sh / 2, B.y0, mc + izbrana.sh / 2, B.y0 + izbrana.d);
  mebeli.push(mb("mivka", "mivkaBanya", "banya", mR, "S", 0.5, "dekor", { z: 0.35, mat2: "keramika" }));
  mebeli.push(mb("ogledalo", "ogledalo", "banya", pr(mR.x0, B.y0, mR.x1, B.y0 + 0.03), "S", izbrana.sh + 0.2, "ogledalo", { z: 1.05 }));

  // проверките на мащаба
  const predT = slobodnoPred(tR, "S", pr(B.x0, B.y0, B.x1, K.y1), [{ r: dR }]);
  const doKriloto = r3(mR.x0 - krilo.x1);
  const naRed = Math.ceil((B.x1 - B.x0) / plochka.sh - 1e-6);
  const redove = Math.ceil(VISOCHINA_PLOCHKI / plochka.v - 1e-6);
  proverki.push(
    { id: "vrata", tekst: `Врата ${smx(vrata.sh, vrata.v)}`, podrobno: "по чертежа, отваря се навътре", ok: true },
    {
      id: "toaletna",
      tekst: `Тоалетна ${smx(T.sh, T.d)} · пред нея ${razst(predT)} свободно`,
      podrobno: `нужни са ${sm(OTSTOYANIA.predToaletna)} · средата ѝ е на ${sm(OTSTOYANIA.toaletnaOtStena)} от стената`,
      ok: predT >= OTSTOYANIA.predToaletna - 1e-6,
    },
    {
      id: "mivka",
      tekst: `Мивка ${smx(izbrana.sh, izbrana.d)} · до крилото на вратата ${sm(doKriloto)}`,
      podrobno: `мястото между вратата и тоалетната е ${sm(mesto)}`,
      ok: doKriloto >= OTSTOYANIA.mivkaDoKriloto - 1e-6 && !(dagaB && dagaUdrya(mR, dagaB)),
    },
    { id: "dush", tekst: `Душ ${smx(D.sh, D.d)}`, podrobno: "в тясната част на банята, ниско корито и стъклен панел", ok: true },
    {
      id: "plochki-red",
      tekst: `Стена ${metri(B.x1 - B.x0)} ÷ ${metri(plochka.sh)} = ${naRed} плочки на ред`,
      podrobno: `фаянс ${smx(plochka.sh, plochka.v)}, изправен`,
      ok: true,
    },
    {
      id: "plochki-redove",
      tekst: `${metri(VISOCHINA_PLOCHKI)} ÷ ${metri(plochka.v)} = ${redove} реда`,
      podrobno: `плочките стигат до ${metri(VISOCHINA_PLOCHKI)}, примерно`,
      ok: true,
    },
  );

  // WC и П.пом.
  const wc = sglobiWc(nameri(stai, "wc"), steni, vrati);
  mebeli.push(...wc.mebeli);
  proverki.push(...wc.proverki);
  const pp = sglobiPpom(nameri(stai, "ppom"), steni, vrati);
  mebeli.push(...pp.mebeli);
  proverki.push(...pp.proverki);

  // размерите и етикетите
  const z = 2.45;
  const koti: Kota[] = [
    { id: "banya-sh", a: [B.x0, B.y0], b: [B.x1, B.y0], z, tekst: metri(B.x1 - B.x0), grupa: "banya" },
    { id: "banya-d", a: [B.x0, B.y0], b: [B.x0, B.y1], z, tekst: metri(B.y1 - B.y0), grupa: "banya" },
    { id: "banya-k", a: [K.x0, K.y1], b: [K.x1, K.y1], z, tekst: metri(K.x1 - K.x0), grupa: "banya" },
    { id: "mivka-krilo", a: [krilo.x1, mR.y1 + 0.05], b: [mR.x0, mR.y1 + 0.05], z: 0.95, tekst: sm(doKriloto), grupa: "banya" },
  ];
  const c = (r: R): [number, number] => [r3((r.x0 + r.x1) / 2), r3((r.y0 + r.y1) / 2)];
  const etiketi: Etiket[] = [
    { id: "e-vrata", tekst: `Врата ${smx(vrata.sh, vrata.v)}`, poz: [r3(B.x0 + 0.42), vrata.c, 2.15], grupa: "banya" },
    { id: "e-toaletna", tekst: `Тоалетна ${smx(T.sh, T.d)}`, poz: [...c(tR), 0.6], grupa: "banya" },
    { id: "e-mivka", tekst: `Мивка ${smx(izbrana.sh, izbrana.d)}`, poz: [...c(mR), 0.98], grupa: "banya" },
    { id: "e-dush", tekst: `Душ ${smx(D.sh, D.d)}`, poz: [...c(dR), 2.12], grupa: "banya" },
  ];
  if (pp.peralnya) etiketi.push({ id: "e-peralnya", tekst: `Пералня ${smx(RAZMERI.peralnya.sh, RAZMERI.peralnya.d)}`, poz: [...c(pp.peralnya), 0.98], grupa: "banya" });

  const belezhka =
    izbrana.id === iskana.id
      ? `Мивка ${sm(izbrana.sh)} влиза: до крилото на вратата ${sm(doKriloto)}, пералнята е в П.пом.`
      : `Мивка ${sm(iskana.sh)} не влиза: мястото е ${sm(mesto)}. Сложих ${sm(izbrana.sh)}`;
  return { mebeli, proverki, popravki, koti, etiketi, belezhka, mivka: izbrana };
}

// WC: тоалетна на източната стена, малка мивка в югозападния ъгъл, извън крилото на вратата.
function sglobiWc(wc: ProektStaia, steni: Stena[], vrati: Vrati) {
  const L = lica(wc.r, steni);
  const mebeli: Mebel[] = [];
  const T = RAZMERI.toaletna;
  const ty = r3((L.y0 + L.y1) / 2);
  const tR = pr(L.x1 - T.d, ty - T.sh / 2, L.x1, ty + T.sh / 2);
  mebeli.push(mb("wc-toaletna", "toaletna", "wc", tR, "W", 0.42, "keramika", { mat2: "metalSmesitel" }));
  const MW = RAZMERI.mivkaWc;
  const mR = pr(L.x0 + 0.04, L.y1 - MW.d, L.x0 + 0.04 + MW.sh, L.y1);
  mebeli.push(mb("wc-mivka", "mivkaBanya", "wc", mR, "N", 0.45, "dekor", { z: 0.4, mat2: "keramika" }));
  const daga = vrati.dagi.find((d) => d.staia === "wc");
  const predT = slobodnoPred(tR, "W", L, [{ r: mR }]);
  const svobodno = !daga || (!dagaUdrya(tR, daga) && !dagaUdrya(mR, daga));
  const proverki: Proverka[] = [
    {
      id: "wc",
      tekst: `WC: тоалетна ${smx(T.sh, T.d)} и мивка ${smx(MW.sh, MW.d)} · пред тоалетната ${razst(predT)}`,
      podrobno: svobodno ? "вратата 70 см се отваря, без да ги удря" : "вратата удря санитарията",
      ok: svobodno && predT >= OTSTOYANIA.predToaletna - 1e-6,
    },
  ];
  return { mebeli, proverki };
}

// П.пом.: пералнята и рафтове, извън крилото на вратата.
function sglobiPpom(pp: ProektStaia, steni: Stena[], vrati: Vrati) {
  const L = lica(pp.r, steni);
  const mebeli: Mebel[] = [];
  const P = RAZMERI.peralnya;
  const dagi: Prechka[] = vrati.dagi.filter((d) => d.staia === "ppom").map((d) => ({ daga: d }));
  // до южната стена, в ъгъла далеч от вратата; пред нея се мери при затворена врата
  const pR = pr(L.x1 - P.sh, L.y1 - P.d, L.x1, L.y1);
  const sreshta = dagi.some((d) => "daga" in d && dagaUdrya(pR, d.daga));
  const m = sreshta ? nameriMesto(L, P.sh, P.d, dagi, ["S", "E"]) : { r: pR, lice: "N" as const, slobodno: slobodnoPred(pR, "N", L, []) };
  let peralnya: R | null = null;
  const proverki: Proverka[] = [];
  if (m) {
    peralnya = m.r;
    mebeli.push(mb("peralnya", "peralnya", "ppom", m.r, m.lice, P.v, "uredi"));
    const raft = pr(L.x0, L.y1 - 0.35, Math.min(m.r.x0 - 0.05, L.x0 + 0.5), L.y1);
    if (raft.x1 - raft.x0 >= 0.3 && !dagi.some((d) => "daga" in d && dagaUdrya(raft, d.daga))) {
      mebeli.push(mb("ppom-rafti", "polica", "ppom", raft, "N", 1.8, "korpus"));
    }
    proverki.push({
      id: "peralnya",
      tekst: `Пералня ${smx(P.sh, P.d)} · в П.пом., пред нея ${razst(m.slobodno)}`,
      podrobno: `нужни са ${sm(OTSTOYANIA.predPeralnya)}`,
      ok: m.slobodno >= OTSTOYANIA.predPeralnya - 1e-6,
    });
  }
  return { mebeli, proverki, peralnya };
}
