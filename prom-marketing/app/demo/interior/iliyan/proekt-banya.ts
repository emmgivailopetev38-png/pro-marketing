// Банята и мокрото помещение: санитарията в мащаб, мивката до вратата,
// пералнята (в банята или изнесена), проверките и поправките на агента.

import { OTSTOYANIA, OTVORI, RAZMERI, STRANG_V, VISOCHINA_PLOCHKI, type Banya } from "./danni";
import { chislo, kvm, metri, sm } from "./format";
import { lica, mb, pr, r3, zonaPred, type R } from "./proekt-osnova";
import { nameriMesto, slobodnoPred, type Prechka, type Vrati } from "./proekt-prostor";
import type { Etiket, Kota, Mebel, Popravka, ProektStaia, Proverka, Stena } from "./tipove";

export type BanyaRezultat = {
  mebeli: Mebel[];
  proverki: Proverka[];
  popravki: Popravka[];
  koti: Kota[];
  etiketi: Etiket[];
  belezhka: string;
  peralnyaVKilera: boolean;
  mivka: { sh: number; d: number };
};

// Пред мивката важи същата норма като пред тоалетната.
const PRED_MIVKA = OTSTOYANIA.predToaletna;

export const razst = (n: number) => (n < 1 ? sm(n) : metri(n));
export const smx = (a: number, b: number) => `${chislo(Math.round(a * 100), 0)} × ${chislo(Math.round(b * 100), 0)} см`;
export const mx = (a: number, b: number) => `${chislo(a)} × ${chislo(b)} м`;

export function sglobiBanya(
  b: Banya,
  stai: ProektStaia[],
  steni: Stena[],
  vrati: Vrati,
  plochka: { sh: number; v: number },
): BanyaRezultat {
  const B = (stai.find((s) => s.id === "banya") as ProektStaia).r;
  const kiler = stai.find((s) => s.id === "kiler") as ProektStaia;
  const vrata = OTVORI.find((o) => o.kam === "banya" && o.vid === "vrata");
  if (!vrata) throw new Error("Банята няма врата");
  const dagaB = vrati.dagi.find((d) => d.id === vrata.id);
  const kasa = r3(vrata.c + vrata.sh / 2); // долният край на отвора по стената с вратата
  const mebeli: Mebel[] = [];
  const proverki: Proverka[] = [];
  const popravki: Popravka[] = [];

  // душ: ниско корито + стъклен панел
  const dR = pr(B.x0 + b.dush.u, B.y0 + b.dush.v, B.x0 + b.dush.u + b.dush.sh, B.y0 + b.dush.v + b.dush.d);
  const dushLice = dR.y0 <= B.y0 + 1e-6 ? "S" : "N";
  mebeli.push(mb("dush", "dush", "banya", dR, dushLice, 2.0, "staklo", { mat2: "metalSmesitel" }));

  // стенна тоалетна на дясната стена, гледа наляво; бойлерът е над нея
  const T = RAZMERI.toaletna;
  const ty = B.y0 + b.toaletna.centarV;
  const tR = pr(B.x1 - T.d, ty - T.sh / 2, B.x1, ty + T.sh / 2);
  mebeli.push(mb("toaletna", "toaletna", "banya", tR, "W", 0.42, "keramika", { mat2: "metalSmesitel" }));
  const br = RAZMERI.boiler.r;
  mebeli.push(mb("boiler", "boiler", "banya", pr(B.x1 - 2 * br, ty - br, B.x1, ty + br), "W", RAZMERI.boiler.v, "keramika", { z: 1.4 }));

  // мивката: сифонът е на щранга; първо 80 см, после по-малка
  const strang = r3(B.y0 + STRANG_V);
  const [m80, ...drugi] = RAZMERI.mivki;
  const opit = (m: { sh: number }) => {
    const c = Math.min(strang, B.y1 - m.sh / 2);
    return { c, praz: r3(c - m.sh / 2 - kasa) };
  };
  const parvo = r3(strang - m80.sh / 2 - kasa);
  let izbrana = drugi[drugi.length - 1];
  let poz = opit(izbrana);
  const otkazani: string[] = [];
  for (const m of drugi) {
    const o = opit(m);
    if (o.praz >= OTSTOYANIA.mivkaDoVratata - 1e-6) {
      izbrana = m;
      poz = o;
      break;
    }
    otkazani.push(`Мивка ${sm(m.sh)} оставяше ${sm(Math.max(0, o.praz))}.`);
  }
  if (parvo < OTSTOYANIA.mivkaDoVratata) {
    popravki.push({
      tekst: [
        `Първо сложих мивка ${sm(m80.sh)}.`,
        `До касата на вратата оставаха ${sm(parvo)}.`,
        ...otkazani,
        `Смених я на ${sm(izbrana.sh)}.`,
      ].join(" "),
    });
  } else {
    izbrana = m80;
    poz = { c: strang, praz: parvo };
  }
  const mR = pr(B.x0, poz.c - izbrana.sh / 2, B.x0 + izbrana.d, poz.c + izbrana.sh / 2);
  mebeli.push(mb("mivka", "mivkaBanya", "banya", mR, "E", 0.5, "dekor", { z: 0.35, mat2: "keramika" }));
  mebeli.push(mb("ogledalo", "ogledalo", "banya", pr(B.x0, mR.y0, B.x0 + 0.03, mR.y1), "E", izbrana.sh + 0.2, "ogledalo", { z: 1.05 }));

  // пералнята: място до стена, без да пречи на тоалетната, мивката и вратата
  const P = RAZMERI.peralnya;
  const prechki: Prechka[] = [
    { r: dR },
    { r: tR },
    { r: zonaPred(tR, "W", OTSTOYANIA.predToaletna) },
    { r: mR },
    { r: zonaPred(mR, "E", PRED_MIVKA) },
  ];
  if (dagaB) prechki.push({ daga: dagaB });
  const mesto = nameriMesto(B, P.sh, P.d, prechki, ["S", "N", "W", "E"]);
  const vleze = mesto !== null && mesto.slobodno >= OTSTOYANIA.predPeralnya - 1e-6;
  let belezhka: string;
  let peralnyaR: R | null = null;
  const banyaTxt = `Баня ${mx(b.sh, b.d)}`;
  if (vleze && mesto) {
    peralnyaR = mesto.r;
    mebeli.push(mb("peralnya", "peralnya", "banya", mesto.r, mesto.lice, P.v, "uredi"));
    belezhka = `${banyaTxt}: мивка ${sm(izbrana.sh)}, пералнята е в банята, пред нея ${razst(mesto.slobodno)}`;
    proverki.push({
      id: "peralnya",
      tekst: `Пералня ${smx(P.sh, P.d)} · пред нея ${razst(mesto.slobodno)}`,
      podrobno: `нужни са ${sm(OTSTOYANIA.predPeralnya)}`,
      ok: true,
    });
  } else {
    const prichina = (glagol: string) =>
      mesto
        ? `пред нея ${glagol} ${sm(mesto.slobodno)} при нужни ${sm(OTSTOYANIA.predPeralnya)}`
        : `няма стена с ${sm(P.sh)} свободно до тоалетната, мивката и вратата`;
    belezhka = `${banyaTxt}, мивка ${sm(izbrana.sh)}. Пералнята не влиза: ${prichina("остават")} → преместена в мокрото помещение (${kvm(kiler.plosht)})`;
    popravki.push({ tekst: `Пералнята не влизаше в банята: ${prichina("оставаха")}. Преместих я в мокрото помещение.` });
    proverki.push({
      id: "peralnya",
      tekst: `Пералня ${smx(P.sh, P.d)} · в мокрото помещение`,
      podrobno: `в банята ${prichina("остават")}`,
      ok: true,
    });
  }

  // мокрото помещение: рафтове на дясната стена и пералнята, ако е изнесена
  const kilerMebeli = sglobiKiler(kiler, steni, vrati, !vleze);
  mebeli.push(...kilerMebeli.mebeli);
  if (kilerMebeli.peralnya) {
    belezhka += `, там пред нея ${razst(kilerMebeli.peralnya.slobodno)}`;
  }

  // проверките на мащаба
  const predT = slobodnoPred(tR, "W", B, [{ r: dR }, { r: mR }, ...(peralnyaR ? [{ r: peralnyaR }] : [])]);
  const naRed = Math.ceil(b.sh / plochka.sh - 1e-6);
  const redove = Math.ceil(VISOCHINA_PLOCHKI / plochka.v - 1e-6);
  const panel = b.dush.sh >= 1.2 ? 0.9 : 0.7;
  proverki.unshift(
    { id: "vrata", tekst: `Врата ${smx(vrata.sh, vrata.v)}`, podrobno: "стандартна врата, в мащаб с банята", ok: true },
    {
      id: "toaletna",
      tekst: `Тоалетна ${smx(T.sh, T.d)} · пред нея ${razst(predT)} свободно`,
      podrobno: `нужни са ${sm(OTSTOYANIA.predToaletna)}`,
      ok: predT >= OTSTOYANIA.predToaletna - 1e-6,
    },
    {
      id: "mivka",
      tekst: `Мивка ${smx(izbrana.sh, izbrana.d)} · до касата на вратата ${sm(poz.praz)}`,
      podrobno: `нужни са ${sm(OTSTOYANIA.mivkaDoVratata)} · първо опитах ${sm(m80.sh)}`,
      ok: poz.praz >= OTSTOYANIA.mivkaDoVratata - 1e-6,
    },
    { id: "dush", tekst: `Душ ${smx(b.dush.sh, b.dush.d)}`, podrobno: `ниско корито и стъклен панел ${sm(panel)}`, ok: true },
    {
      id: "plochki-red",
      tekst: `Стена ${metri(b.sh)} ÷ ${metri(plochka.sh)} = ${naRed} плочки на ред`,
      podrobno: `фаянс ${smx(plochka.sh, plochka.v)}, изправен`,
      ok: true,
    },
    {
      id: "plochki-redove",
      tekst: `${metri(VISOCHINA_PLOCHKI)} ÷ ${metri(plochka.v)} = ${redove} реда`,
      podrobno: `плочките стигат до ${metri(VISOCHINA_PLOCHKI)}`,
      ok: true,
    },
  );

  // размерите и етикетите
  const z = 2.45;
  const koti: Kota[] = [
    { id: "banya-sh", a: [B.x0, B.y0], b: [B.x1, B.y0], z, tekst: metri(b.sh), grupa: "banya" },
    { id: "banya-d", a: [B.x1, B.y0], b: [B.x1, B.y1], z, tekst: metri(b.d), grupa: "banya" },
    { id: "mivka-kasa", a: [B.x0, kasa], b: [B.x0, mR.y0], z: 0.95, tekst: sm(poz.praz), grupa: "banya" },
  ];
  const c = (r: R): [number, number] => [r3((r.x0 + r.x1) / 2), r3((r.y0 + r.y1) / 2)];
  const etiketi: Etiket[] = [
    { id: "e-vrata", tekst: `Врата ${smx(vrata.sh, vrata.v)}`, poz: [B.x0, vrata.c, 2.15], grupa: "banya" },
    { id: "e-toaletna", tekst: `Тоалетна ${smx(T.sh, T.d)}`, poz: [...c(tR), 0.6], grupa: "banya" },
    { id: "e-mivka", tekst: `Мивка ${smx(izbrana.sh, izbrana.d)}`, poz: [...c(mR), 0.98], grupa: "banya" },
    { id: "e-dush", tekst: `Душ ${smx(b.dush.sh, b.dush.d)}`, poz: [...c(dR), 2.12], grupa: "banya" },
  ];
  if (peralnyaR) etiketi.push({ id: "e-peralnya", tekst: `Пералня ${smx(P.sh, P.d)}`, poz: [...c(peralnyaR), 0.98], grupa: "banya" });

  return { mebeli, proverki, popravki, koti, etiketi, belezhka, peralnyaVKilera: !vleze, mivka: izbrana };
}

function sglobiKiler(kiler: ProektStaia, steni: Stena[], vrati: Vrati, sPeralnya: boolean) {
  const mebeli: Mebel[] = [];
  const glavna = lica(kiler.chasti[0], steni);
  // рафтовете: на дясната стена, възможно най-далеч от вратата
  const krilo = kiler.chasti[1] ? lica(kiler.chasti[1], steni) : null;
  const zaRaft = krilo ?? glavna;
  const dalzh = Math.min(1.2, r3(zaRaft.y1 - zaRaft.y0 - 0.2));
  const raft = pr(zaRaft.x1 - 0.4, zaRaft.y0 + 0.1, zaRaft.x1, zaRaft.y0 + 0.1 + dalzh);
  mebeli.push(mb("kiler-rafti", "polica", "kiler", raft, "W", 1.8, "korpus"));
  let peralnya: { slobodno: number } | null = null;
  if (sPeralnya) {
    const P = RAZMERI.peralnya;
    const prechki: Prechka[] = [{ r: raft }, ...vrati.dagi.filter((d) => d.staia === "kiler").map((d) => ({ daga: d }))];
    const m = nameriMesto(glavna, P.sh, P.d, prechki, ["S"]);
    if (m) {
      mebeli.push(mb("peralnya", "peralnya", "kiler", m.r, m.lice, P.v, "uredi"));
      peralnya = { slobodno: m.slobodno };
    }
  }
  return { mebeli, peralnya };
}
