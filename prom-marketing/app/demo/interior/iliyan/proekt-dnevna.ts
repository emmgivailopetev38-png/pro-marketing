// Дневната по чертежа: Г-образна кухня (източната стена с мивката под прозореца
// и северната с хладилника), остров, маса до верандата, ъглов диван горе вляво
// и камина в долния ляв ъгъл.

import { KAMINA, KUHNI, MASA_CENTAR, MASI, OSTROV_Y, OTSTOYANIA, RAZMERI, type ModulVid } from "./danni";
import { chislo, metri, sm } from "./format";
import { lica, mb, mebelR, pr, presichat, r2, r3, type R } from "./proekt-osnova";
import { dagaUdrya, type Vrati } from "./proekt-prostor";
import { smx } from "./proekt-banya";
import type { Mebel, Popravka, ProektStaia, Proverka, Stena, Vhod } from "./tipove";

export type DnevnaRezultat = {
  mebeli: Mebel[];
  proverki: Proverka[];
  popravki: Popravka[];
  gotvene: string;
  gosti: string;
  kupichki: string | null; // къде са купичките
};

const ZAVIRANE = 0.1; // столът влиза под масата
const STOL = RAZMERI.stol;
const kolona = (v: ModulVid) => v === "hladilnik" || v === "kolonaFurna";

export function sglobiDnevna(vhod: Vhod, dnevna: ProektStaia, steni: Stena[], vrati: Vrati): DnevnaRezultat {
  const L = lica(dnevna.chasti[0], steni); // долната част, по цялата ширина
  const G = lica(dnevna.chasti[1], steni); // горната част вляво
  const K = KUHNI[vhod.gotvene];
  const RZ = RAZMERI;
  const dalb = (v: ModulVid) => (v === "hladilnik" ? RZ.hladilnik.d : RZ.kuhnyaD);
  const mebeli: Mebel[] = [];
  const proverki: Proverka[] = [];
  const popravki: Popravka[] = [];
  const vDolen = r3(RZ.cokal + RZ.korpusV + RZ.plot);
  const zGorni = r3(vDolen + RZ.gorniNadPlota);

  const slozhi = (id: string, m: { vid: ModulVid }, r: R, lice: "W" | "S") => {
    if (kolona(m.vid)) {
      const v = m.vid === "hladilnik" ? RZ.hladilnik.v : zGorni + RZ.korpusV;
      mebeli.push(mb(id, "kolona", "dnevna", r, lice, v, "frontGoren", { podvid: m.vid, mat2: "uredi" }));
    } else {
      mebeli.push(mb(id, "kuhnyaDolen", "dnevna", r, lice, vDolen, "frontDolen", { podvid: m.vid, mat2: "plot" }));
    }
  };

  // източната стена: от южния ъгъл на север
  let y = L.y1;
  K.iztok.forEach((m, i) => {
    const r = pr(L.x1 - dalb(m.vid), y - m.sh, L.x1, y);
    y = r3(y - m.sh);
    slozhi(`kuhnya-${i}`, m, r, "W");
  });
  const xF = r3(L.x1 - RZ.kuhnyaD); // лицето на източния ред
  // северната стена: от ъгъла на запад
  let x = xF;
  K.sever.forEach((m, i) => {
    const r = pr(x - m.sh, L.y0, x, L.y0 + dalb(m.vid));
    x = r3(x - m.sh);
    slozhi(`kuhnya-s-${i}`, m, r, "S");
  });
  const kraiSever = x;
  // горните шкафове: над южния край на източната стена, прозорецът остава чист
  let yg = L.y1;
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
  const dalzhina = r2([...K.iztok, ...K.sever].reduce((a, m) => a + m.sh, 0));

  // островът: успореден на източния ред, точно на 1,05 м от фронтовете, по средата на реда
  let ostrov: R | null = null;
  if (K.ostrov) {
    const yc = OSTROV_Y;
    ostrov = pr(xF - OTSTOYANIA.kuhnyaOstrov - K.ostrov.d, yc - K.ostrov.sh / 2, xF - OTSTOYANIA.kuhnyaOstrov, yc + K.ostrov.sh / 2);
    mebeli.push(mb("ostrov", "ostrov", "dnevna", ostrov, "W", vDolen, "frontDolen", { mat2: "plot" }));
    // два бар стола откъм масата
    const n = K.ostrov.sh >= 1.5 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const cy = ostrov.y0 + (K.ostrov.sh * (i + 0.5)) / n;
      mebeli.push(mb(`bar-stol-${i}`, "stol", "dnevna", pr(ostrov.x0 - STOL.d + 0.12, cy - STOL.sh / 2, ostrov.x0 + 0.12, cy + STOL.sh / 2), "E", 1.0, "dekor", { mat2: "metalMebeli" }));
    }
  }

  // масата: на мястото от чертежа, между камината и острова
  const M = MASI[vhod.gosti];
  const [mcx, mcy] = MASA_CENTAR;
  const masa = pr(mcx - M.sh / 2, mcy - M.d / 2, mcx + M.sh / 2, mcy + M.d / 2);
  mebeli.push(mb("masa", "trapezMasa", "dnevna", masa, "S", 0.75, "dekor", { mat2: "metalMebeli" }));
  const naStrana = M.mesta / 2;
  for (let i = 0; i < naStrana; i++) {
    const cx = masa.x0 + (M.sh * (i + 0.5)) / naStrana;
    mebeli.push(mb(`stol-s-${i}`, "stol", "dnevna", pr(cx - STOL.sh / 2, masa.y0 + ZAVIRANE - STOL.d, cx + STOL.sh / 2, masa.y0 + ZAVIRANE), "S", 0.85, "dekor", { mat2: "metalMebeli" }));
    mebeli.push(mb(`stol-yu-${i}`, "stol", "dnevna", pr(cx - STOL.sh / 2, masa.y1 - ZAVIRANE, cx + STOL.sh / 2, masa.y1 - ZAVIRANE + STOL.d), "N", 0.85, "dekor", { mat2: "metalMebeli" }));
  }
  const lampaSh = Math.min(1.2, r2(M.sh - 0.6));
  mebeli.push(mb("lampa-masa", "lampaVisyashta", "dnevna", pr(mcx - lampaSh / 2, mcy - 0.125, mcx + lampaSh / 2, mcy + 0.125), "S", 0.2, "metalMebeli", { z: 1.55 }));

  // ъгловият диван горе вляво: по западната стена и по северната на горната част
  const DD = RZ.divan.d;
  const divanZ = pr(G.x0, G.y0 + 0.1, G.x0 + DD, G.y0 + 2.4);
  const divanS = pr(G.x0 + DD, G.y0 + 0.1, G.x0 + DD + 1.8, G.y0 + 0.1 + DD);
  mebeli.push(mb("divan", "divan", "dnevna", divanZ, "E", 0.85, "divan", { mat2: "vazglavnici" }));
  mebeli.push(mb("divan-2", "divan", "dnevna", divanS, "S", 0.85, "divan", { mat2: "vazglavnici" }));
  const hm = pr(divanZ.x1 + 0.4, divanS.y1 + 0.2, divanZ.x1 + 1.0, divanS.y1 + 0.8);
  mebeli.push(mb("holna-masa", "holnaMasa", "dnevna", hm, "W", 0.42, "dekor", { mat2: "metalMebeli" }));
  mebeli.push(mb("kilim-dnevna", "kilim", "dnevna", pr(divanZ.x1 + 0.1, divanS.y1 + 0.05, divanZ.x1 + 1.3, divanZ.y1), "W", 0.01, "kilim"));

  // камината в долния ляв ъгъл (по чертежа)
  const kamina = pr(L.x0, L.y1 - KAMINA, L.x0 + KAMINA, L.y1);
  mebeli.push(mb("kamina", "kamina", "dnevna", kamina, "N", 1.1, "keramika"));
  mebeli.push(mb("rastenie", "rastenie", "dnevna", pr(L.x0 + 1.0, divanZ.y1 + 0.02, L.x0 + 1.3, divanZ.y1 + 0.32), "S", 1.2, "keramika"));

  // купичките на кучето: до хладилника или до края на кухнята
  let kupichki: string | null = null;
  if (vhod.kuche === "da") {
    const kandidati: { r: R; kade: string }[] = [
      { r: pr(kraiSever - 0.5, L.y0, kraiSever - 0.05, L.y0 + 0.25), kade: "до края на кухнята" },
      { r: pr(L.x1 - 0.25, y - 0.5, L.x1, y - 0.05), kade: "до кухнята" },
    ];
    const zaeti = mebeli.filter((m) => m.vid !== "kilim" && m.z < 1).map(mebelR);
    const dagi = vrati.dagi.filter((d) => d.staia === "dnevna");
    const k = kandidati.find((c) => c.r.y0 >= L.y0 - 1e-6 && !zaeti.some((z) => presichat(z, c.r)) && !dagi.some((d) => dagaUdrya(c.r, d)));
    if (k) {
      mebeli.push(mb("kupichki", "kupichki", "dnevna", k.r, "S", 0.08, "metalMebeli"));
      kupichki = k.kade;
    }
  }

  // проверки
  const daga = vrati.dagi.find((d) => d.staia === "dnevna");
  const udrya = daga ? mebeli.filter((m) => m.z < 1 && m.vid !== "kilim").some((m) => dagaUdrya(mebelR(m), daga)) : false;
  proverki.push({
    id: "vrata-dnevna",
    tekst: "Вратата от коридора се отваря свободно",
    podrobno: udrya ? "крилото удря мебел" : "крилото 90 см не удря мебел",
    ok: !udrya,
  });
  if (ostrov) {
    const mezhdu = r3(xF - ostrov.x1);
    proverki.push({
      id: "kuhnya-ostrov",
      tekst: `Между кухнята и острова ${metri(mezhdu)}`,
      podrobno: `нужни са ${metri(OTSTOYANIA.kuhnyaOstrov)}`,
      ok: mezhdu >= OTSTOYANIA.kuhnyaOstrov - 1e-6,
    });
    const stolove = mebeli.filter((m) => m.id.startsWith("bar-stol")).map(mebelR);
    const doMasata = r3(Math.min(...stolove.map((r) => r.x0)) - masa.x1);
    proverki.push({
      id: "masa-ostrov",
      tekst: `Между масата и бар столовете ${metri(doMasata)}`,
      podrobno: `нужни са ${metri(OTSTOYANIA.pateka)} за минаване`,
      ok: doMasata >= OTSTOYANIA.pateka - 1e-6,
    });
  } else {
    const prohod = r3(xF - masa.x1);
    proverki.push({
      id: "kuhnya-prohod",
      tekst: `Пред кухнята ${metri(prohod)} проход`,
      podrobno: `нужни са ${metri(OTSTOYANIA.pateka)}`,
      ok: prohod >= OTSTOYANIA.pateka - 1e-6,
    });
  }
  const doKaminata = r3(masa.x0 - kamina.x1);
  proverki.push({
    id: "kamina",
    tekst: "Камината в ъгъла, по чертежа",
    podrobno: `до масата остават ${sm(doKaminata)}`,
    ok: doKaminata >= OTSTOYANIA.pateka - 1e-6,
  });

  const nKoloni = [...K.iztok, ...K.sever].filter((m) => kolona(m.vid)).length;
  const gotvene =
    `${K.opisanie.charAt(0).toUpperCase()}${K.opisanie.slice(1)}: ${K.iztok.length + K.sever.length - nKoloni} долни модула` +
    `${nKoloni ? `, ${nKoloni === 1 ? "1 колона" : `${nKoloni} колони`}` : ""}, ${nGorni} горни шкафа, ${chislo(dalzhina)} л. м по стените` +
    (K.ostrov ? ` + остров ${smx(K.ostrov.sh, K.ostrov.d)}` : "");
  const gosti = `Маса ${smx(M.sh, M.d)} за ${M.mesta} души, на мястото от чертежа`;
  return { mebeli, proverki, popravki, gotvene, gosti, kupichki };
}
