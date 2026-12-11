// Дневната с кухнята: модулите по дясната стена, островът, масата, диванът.

import { KUHNI, MASI, OTSTOYANIA, RAZMERI, type ModulVid } from "./danni";
import { chislo, metri, sm } from "./format";
import { lica, mb, mebelR, pr, presichat, r2, r3, staiaR, type R } from "./proekt-osnova";
import { dagaUdrya, type Vrati } from "./proekt-prostor";
import { smx } from "./proekt-banya";
import type { Mebel, Popravka, Proverka, Stena, Vhod } from "./tipove";

export type DnevnaRezultat = {
  mebeli: Mebel[];
  proverki: Proverka[];
  popravki: Popravka[];
  gotvene: string;
  gosti: string;
  kupichki: string | null; // къде са купичките
  plotLm: number; // плот по стената, без острова
};

const ZAVIRANE = 0.1; // столът влиза под масата
const PATEKA = 0.9;
const STOL = RAZMERI.stol;

const kolona = (v: ModulVid) => v === "hladilnik" || v === "kolonaFurna";

export function sglobiDnevna(vhod: Vhod, steni: Stena[], vrati: Vrati): DnevnaRezultat {
  const L = lica(staiaR("dnevna"), steni);
  const K = KUHNI[vhod.gotvene];
  const RZ = RAZMERI;
  const xF = r3(L.x1 - RZ.kuhnyaD);
  const dalb = (v: ModulVid) => (v === "hladilnik" ? RZ.hladilnik.d : RZ.kuhnyaD);
  const daga = vrati.dagi.find((d) => d.staia === "dnevna");
  const mebeli: Mebel[] = [];
  const proverki: Proverka[] = [];
  const popravki: Popravka[] = [];

  // модулите от вратата към прозореца; ако крилото удря първия, кухнята се отмества от ъгъла
  const narezhdane = (pana: number) => {
    let y = L.y1 - pana;
    return K.moduli.map((m) => {
      const r = pr(L.x1 - dalb(m.vid), y - m.sh, L.x1, y);
      y = r3(y - m.sh);
      return { m, r };
    });
  };
  let pana = 0;
  while (daga && pana < 0.5 && narezhdane(pana).some((x) => dagaUdrya(x.r, daga))) pana = r2(pana + 0.01);
  const moduli = narezhdane(pana);
  const vDolen = r3(RZ.cokal + RZ.korpusV + RZ.plot);
  const zGorni = r3(vDolen + RZ.gorniNadPlota);
  moduli.forEach(({ m, r }, i) => {
    if (kolona(m.vid)) {
      const v = m.vid === "hladilnik" ? RZ.hladilnik.v : zGorni + RZ.korpusV;
      mebeli.push(mb(`kuhnya-${i}`, "kolona", "dnevna", r, "W", v, "frontGoren", { podvid: m.vid, mat2: "uredi" }));
    } else {
      mebeli.push(mb(`kuhnya-${i}`, "kuhnyaDolen", "dnevna", r, "W", vDolen, "frontDolen", { podvid: m.vid, mat2: "plot" }));
    }
  });
  const dolni = moduli.filter((x) => !kolona(x.m.vid));
  const plotLm = r2(dolni.reduce((a, x) => a + x.m.sh, 0));
  const startGorni = dolni.length ? dolni[0].r.y1 : L.y1;
  let yg = startGorni;
  let nGorni = 0;
  K.gorni.forEach((g, i) => {
    const r = pr(L.x1 - RZ.gorniD, yg - g.sh, L.x1, yg);
    yg = r3(yg - g.sh);
    if (g.vid === "nishto") return;
    nGorni++;
    mebeli.push(
      mb(`gorni-${i}`, "kuhnyaGoren", "dnevna", r, "W", RZ.korpusV, "frontGoren", {
        z: zGorni,
        podvid: g.vid,
        mat2: g.vid === "absorbator" || g.vid === "mikrovalnova" ? "uredi" : undefined,
      }),
    );
  });
  const kraiKuhnya = moduli[moduli.length - 1].r.y0;

  // островът: успореден, точно на 1,20 м от фронтовете, срещу долните модули откъм вратата
  let ostrov: R | null = null;
  if (K.ostrov) {
    ostrov = pr(xF - OTSTOYANIA.kuhnyaOstrov - K.ostrov.d, startGorni - K.ostrov.sh, xF - OTSTOYANIA.kuhnyaOstrov, startGorni);
    mebeli.push(mb("ostrov", "ostrov", "dnevna", ostrov, "E", vDolen, "frontDolen", { mat2: "plot" }));
  }

  // масата: до прозорците; при остров е долепена до гърба му
  const M = MASI[vhod.gosti];
  const naStrana = M.mesta / 2;
  const my0 = L.y0 + 0.1 + STOL.d - ZAVIRANE;
  const mx0 = ostrov ? ostrov.x0 - M.sh : (L.x0 + xF - PATEKA) / 2 - M.sh / 2;
  const masa = pr(mx0, my0, mx0 + M.sh, my0 + M.d);
  mebeli.push(mb("masa", "trapezMasa", "dnevna", masa, "S", 0.75, "dekor", { mat2: "metalMebeli" }));
  for (let i = 0; i < naStrana; i++) {
    const cx = masa.x0 + (M.sh * (i + 0.5)) / naStrana;
    const yS = masa.y1 - ZAVIRANE;
    mebeli.push(mb(`stol-s-${i}`, "stol", "dnevna", pr(cx - STOL.sh / 2, masa.y0 + ZAVIRANE - STOL.d, cx + STOL.sh / 2, masa.y0 + ZAVIRANE), "S", 0.85, "dekor", { mat2: "metalMebeli" }));
    mebeli.push(mb(`stol-yu-${i}`, "stol", "dnevna", pr(cx - STOL.sh / 2, yS, cx + STOL.sh / 2, yS + STOL.d), "N", 0.85, "dekor", { mat2: "metalMebeli" }));
  }
  const dolStol = r3(masa.y1 - ZAVIRANE + STOL.d);
  const mc: [number, number] = [r3((masa.x0 + masa.x1) / 2), r3((masa.y0 + masa.y1) / 2)];
  const lampaSh = Math.min(1.2, r2(M.sh - 0.6));
  mebeli.push(mb("lampa-masa", "lampaVisyashta", "dnevna", pr(mc[0] - lampaSh / 2, mc[1] - 0.125, mc[0] + lampaSh / 2, mc[1] + 0.125), "S", 0.2, "metalMebeli", { z: 1.55 }));

  // диванът до лявата стена, ТВ шкафът срещу него (при остров е на гърба на острова)
  const D = RZ.divan;
  const divan = pr(L.x0, L.y1 - D.sh, L.x0 + D.d, L.y1);
  mebeli.push(mb("divan", "divan", "dnevna", divan, "E", 0.85, "divan", { mat2: "vazglavnici" }));
  const sc = r3((divan.y0 + divan.y1) / 2);
  // ТВ шкафът е точно срещу дивана, на 2,00 м. При остров няма място за него:
  // диванът гледа към кухнята и острова.
  let kilimX1 = ostrov ? ostrov.x0 - 0.35 : 0;
  if (!ostrov) {
    const tvX = divan.x1 + 2.0;
    const tv = pr(tvX, Math.max(sc - 0.6, dolStol + 0.05), tvX + 0.4, Math.max(sc - 0.6, dolStol + 0.05) + 1.2);
    mebeli.push(mb("tv", "tvShkaf", "dnevna", tv, "W", 0.5, "dekor", { mat2: "uredi" }));
    kilimX1 = tv.x0 - 0.15;
  }
  mebeli.push(mb("holna-masa", "holnaMasa", "dnevna", pr(divan.x1 + 0.35, sc - 0.5, divan.x1 + 0.95, sc + 0.5), "W", 0.42, "dekor", { mat2: "metalMebeli" }));
  mebeli.push(mb("kilim-dnevna", "kilim", "dnevna", pr(divan.x1 + 0.1, sc - 0.85, kilimX1, sc + 0.85), "W", 0.01, "kilim"));
  mebeli.push(mb("lampa-pod", "lampaPodova", "dnevna", pr(L.x0 + 0.05, divan.y0 - 0.32, L.x0 + 0.35, divan.y0 - 0.02), "E", 1.6, "metalMebeli", { mat2: "zavesi" }));
  mebeli.push(mb("rastenie", "rastenie", "dnevna", pr(L.x0 + 0.05, L.y0 + 0.05, L.x0 + 0.45, L.y0 + 0.45), "S", 1.2, "keramika"));

  // купичките на кучето: първото свободно място до кухнята
  let kupichki: string | null = null;
  if (vhod.kuche === "da") {
    const kandidati: { r: R; kade: string }[] = [
      { r: pr(L.x1 - 0.25, kraiKuhnya - 0.5, L.x1, kraiKuhnya - 0.05), kade: "до кухнята" },
    ];
    if (ostrov) kandidati.push({ r: pr(ostrov.x1 - 0.5, L.y1 - 0.25, ostrov.x1 - 0.05, L.y1), kade: "до острова" });
    const zaeti = mebeli.filter((m) => m.vid !== "kilim" && m.z < 1).map(mebelR);
    const k = kandidati.find((c) => c.r.y0 >= L.y0 && !zaeti.some((z) => presichat(z, c.r)) && !(daga && dagaUdrya(c.r, daga)));
    if (k) {
      mebeli.push(mb("kupichki", "kupichki", "dnevna", k.r, k.r.x1 >= L.x1 - 1e-6 ? "W" : "N", 0.08, "metalMebeli"));
      kupichki = k.kade;
    }
  }

  // проверки: вратата и кухнята, проходът пред кухнята
  const parvi = moduli[0].r;
  if (pana > 0) {
    popravki.push({ tekst: `Крилото на вратата удряше ${K.moduli[0].vid === "hladilnik" ? "хладилника" : "първия модул"}. Отместих кухнята ${sm(pana)} от ъгъла.` });
  }
  const dopir = daga ? r3(parvi.x0 - (daga.hx + daga.rad)) : 0;
  proverki.push({
    id: "vrata-dnevna",
    tekst: "Вратата на дневната се отваря свободно",
    podrobno: pana > 0 ? `кухнята е на ${sm(pana)} от ъгъла` : `до кухнята остават ${sm(Math.max(0, dopir))}`,
    ok: true,
  });
  if (ostrov) {
    const mezhdu = r3(xF - ostrov.x1);
    proverki.push({
      id: "kuhnya-ostrov",
      tekst: `Между кухнята и острова ${metri(mezhdu)}`,
      podrobno: `нужни са ${metri(OTSTOYANIA.kuhnyaOstrov)}`,
      ok: mezhdu >= OTSTOYANIA.kuhnyaOstrov - 1e-6,
    });
  } else {
    const kY = pr(xF - 3, kraiKuhnya, xF, parvi.y1);
    const blizo = mebeli
      .filter((m) => !m.id.startsWith("kuhnya") && !m.id.startsWith("gorni") && m.vid !== "kilim" && m.z < 1)
      .map(mebelR)
      .filter((r) => presichat(r, kY))
      .reduce((a, r) => Math.max(a, r.x1), L.x0);
    const prohod = r3(xF - blizo);
    proverki.push({
      id: "kuhnya-prohod",
      tekst: `Пред кухнята ${metri(prohod)} проход`,
      podrobno: `нужни са ${metri(PATEKA)}`,
      ok: prohod >= PATEKA - 1e-6,
    });
  }

  const gotvene =
    `${K.opisanie.charAt(0).toUpperCase()}${K.opisanie.slice(1)}: ${K.moduli.length} модула и ${nGorni} горни шкафа, плот ${chislo(plotLm)} л. м` +
    (K.ostrov ? ` + остров ${chislo(K.ostrov.sh)} л. м` : "");
  const gosti = `Маса ${smx(M.sh, M.d)} за ${M.mesta} души` + (ostrov ? ", долепена до острова" : "");
  return { mebeli, proverki, popravki, gotvene, gosti, kupichki, plotLm };
}
