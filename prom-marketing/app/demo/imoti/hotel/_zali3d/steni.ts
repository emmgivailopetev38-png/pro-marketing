/* Стените: дъбова ламперия на широки табла и набраздени полета, стъклената преграда към
   коридора, прозорците с истинска дълбочина и завесите. Всяка стена е отделна група,
   за да се маха, когато макетът се гледа отвън; отгоре има тъмна шапка на разреза. */

import * as THREE from "three";
import { draperia, Relef } from "./forma";
import { kutiya, slei, svetUV } from "./geom";
import type { Materiali } from "./materiali";
import { oborudvane, VISOCHINA as H } from "./podredbi";
import { KORIDOR, PROZOREC, prozorci, STAKLO_H, STENA } from "./razmeri";
import { izpechi, sasSvetlina, uvSvetlina, type Pravo, type Svyat } from "./svetlina";
import type { ZalaKey } from "./tipove";

export type Strana = "pred" | "lyava" | "dyasna" | "zad";

export interface Stena {
  strana: Strana;
  /** цялата стена с всичко по нея */
  grupa: THREE.Group;
  /** ниският отпечатък, който остава, когато стената е махната */
  nisko: THREE.Group;
}

const PERVAZ = 0.09;
const KORNIZ = 0.075;

interface Rabota {
  L: number;
  M: THREE.Matrix4;
  pravo: Pravo;
  g: THREE.Group;
  mat: (m: THREE.MeshStandardMaterial) => THREE.MeshStandardMaterial;
  /** слага релеф с материал и изпечена светлина */
  relef: (r: Relef, m: THREE.MeshStandardMaterial) => void;
  /** слага обикновена геометрия в местни координати, без изпечена светлина */
  tyalo: (g: THREE.BufferGeometry[], m: THREE.Material, senka?: boolean) => THREE.Mesh;
}

function ravnina(strana: Strana, sh: number, d: number) {
  const M = new THREE.Matrix4();
  const L = strana === "pred" || strana === "zad" ? sh : d;
  if (strana === "zad") M.makeRotationY(Math.PI).setPosition(sh, 0, d);
  if (strana === "lyava") M.makeRotationY(Math.PI / 2).setPosition(0, 0, d);
  if (strana === "dyasna") M.makeRotationY(-Math.PI / 2).setPosition(sh, 0, 0);
  const o = new THREE.Vector3(0, 0, 0).applyMatrix4(M);
  const u = new THREE.Vector3(L, 0, 0).applyMatrix4(M).sub(o);
  const n = new THREE.Vector3(0, 0, 1).applyMatrix4(M).sub(o);
  const pravo: Pravo = { o: [o.x, 0, o.z], u: [u.x, 0, u.z], v: [0, H, 0], n: [n.x, 0, n.z] };
  return { M, L, pravo };
}

function rabota(strana: Strana, sh: number, d: number, sv: Svyat): Rabota {
  const { M, L, pravo } = ravnina(strana, sh, d);
  const lm = izpechi(pravo, sv, 0.07);
  const g = new THREE.Group();
  const kesh = new Map<THREE.Material, THREE.MeshStandardMaterial>();
  const mat = (m: THREE.MeshStandardMaterial) => {
    let c = kesh.get(m);
    if (!c) {
      c = sasSvetlina(m, lm);
      kesh.set(m, c);
    }
    return c;
  };
  return {
    L,
    M,
    pravo,
    g,
    mat,
    relef: (r, m) => {
      if (r.prazno) return;
      const x = new THREE.Mesh(uvSvetlina(r.gotovo(M), pravo), mat(m));
      x.receiveShadow = true;
      x.castShadow = strana === "lyava";
      g.add(x);
    },
    tyalo: (ch, m, senka = false) => {
      const x = new THREE.Mesh(slei(ch).applyMatrix4(M), m);
      x.castShadow = senka;
      x.receiveShadow = true;
      g.add(x);
      return x;
    },
  };
}

/** Ламперията: табло 58 cm, табло 58 cm, набраздено поле. Последният модул се нагажда, за да няма парче 5 cm. */
export function lamperia(u0: number, u1: number, y0: number, y1: number, seme: number) {
  const r = new Relef();
  const L = u1 - u0;
  if (L < 0.05) return r;
  let s = seme * 9973 + 17;
  const sl = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  r.dano(u0, u1, y0, y1, 0.004, 0.22);
  const polya: { w: number; naraz: boolean }[] = [];
  let w = 0;
  let i = Math.floor(sl() * 3);
  while (w < L - 0.02) {
    const naraz = i % 3 === 2;
    const x = naraz ? 0.54 : 0.58;
    polya.push({ w: x, naraz });
    w += x;
    i++;
  }
  const k = L / w;
  let u = u0;
  for (const p of polya) {
    const b = p.w * k;
    if (p.naraz) {
      const n = Math.max(2, Math.round(b / 0.06));
      const st = b / n;
      for (let j = 0; j < n; j++) r.plocha(u + j * st + st * 0.19, u + (j + 1) * st - st * 0.19, y0, y1, 0.004, 0.04, { ou: sl() * 3, oy: sl() * 3, k: 0.95 + sl() * 0.1 });
    } else r.plocha(u + 0.004, u + b - 0.004, y0, y1, 0.004, 0.034, { ou: sl() * 3, oy: sl() * 3, fas: 0.003, k: 0.93 + sl() * 0.13 });
    u += b;
  }
  return r;
}

/** Первазът долу и корнизът горе по цялата дължина. */
function obshivki(b: Rabota, m: Materiali, u0: number, u1: number) {
  b.relef(new Relef().plocha(u0, u1, 0, PERVAZ, 0, 0.046, { leg: true, fas: 0.004 }), m.pervaz);
  b.relef(new Relef().plocha(0, b.L, H - KORNIZ, H, 0, 0.075, { fas: 0.02 }).plocha(0, b.L, H - KORNIZ - 0.028, H - KORNIZ, 0, 0.05, {}), m.gips);
}

/** Панелите от антрацитен релеф, наредени на тухла (дясната стена в слънчевата зала). */
function sivi(L: number, y0: number, y1: number) {
  const r = new Relef();
  const n = 6;
  const h = (y1 - y0) / n;
  r.dano(0, L, y0, y1, 0.004, 0.3);
  for (let j = 0; j < n; j++) {
    const w = 1.32;
    for (let u = j % 2 ? -w / 2 : 0; u < L; u += w) {
      const a = Math.max(0, u) + 0.006;
      const b = Math.min(L, u + w) - 0.006;
      if (b - a < 0.05) continue;
      r.plocha(a, b, y0 + j * h + 0.006, y0 + (j + 1) * h - 0.006, 0.004, 0.045, { fas: 0.014, ou: j * 0.7 + u, k: 0.94 + ((j * 7 + Math.round(u * 3)) % 5) * 0.025 });
    }
  }
  return r;
}

/** Стъклената преграда: панели по 1,25 m с матирана лента, планки от инокс, борд с решетките на климатиците. */
function stakla(b: Rabota, m: Materiali) {
  const n = Math.round(b.L / 1.25);
  const w = b.L / n;
  const chisto: THREE.BufferGeometry[] = [];
  const mat: THREE.BufferGeometry[] = [];
  const inoks: THREE.BufferGeometry[] = [];
  const M0 = 0.12;
  const M1 = 1.92;
  for (let i = 0; i < n; i++) {
    const c = (i + 0.5) * w;
    chisto.push(kutiya(w - 0.008, STAKLO_H - 0.03, 0.012, c, STAKLO_H / 2, -0.06));
    const f = new THREE.PlaneGeometry(w - 0.008, M1 - M0);
    f.translate(c, (M0 + M1) / 2, -0.05);
    mat.push(f);
    for (const s of [-1, 1]) for (const y of [0.075, STAKLO_H - 0.06]) inoks.push(kutiya(0.13, 0.055, 0.034, c + s * (w / 2 - 0.075), y, -0.06));
  }
  inoks.push(kutiya(b.L, 0.03, 0.05, b.L / 2, 0.015, -0.06), kutiya(b.L, 0.025, 0.06, b.L / 2, STAKLO_H - 0.012, -0.06));
  // вратата в стъклото: две дълги дръжки
  const v = Math.floor(n * 0.6) * w;
  for (const s of [-1, 1]) for (const z of [0.0, -0.12]) inoks.push(kutiya(0.026, 0.95, 0.026, v + s * 0.075, 1.08, z));
  b.tyalo(inoks, m.stomana);
  for (const [g, mt, ro] of [[mat, m.matirano, 4], [chisto, m.staklo, 5]] as const) {
    const x = b.tyalo(g.map((q) => svetUV(q)), mt);
    x.renderOrder = ro;
    x.receiveShadow = false;
    x.userData.bezAO = true;
  }
  // бордът над стъклото и решетките
  b.relef(new Relef().plocha(0, b.L, STAKLO_H, H, -0.12, 0.05, {}), m.gips);
  const res = new Relef();
  for (let u = 1.4; u < b.L - 1; u += 2.6) {
    res.dano(u, u + 1.5, STAKLO_H + 0.13, STAKLO_H + 0.31, 0.052, 0.1);
    for (let j = 0; j < 7; j++) res.plocha(u, u + 1.5, STAKLO_H + 0.136 + j * 0.0255, STAKLO_H + 0.148 + j * 0.0255, 0.05, 0.062, { k: 0.9 });
    for (const [a0, a1, y0, y1] of [[-0.02, 1.52, 0.11, 0.13], [-0.02, 1.52, 0.31, 0.33], [-0.02, 0, 0.13, 0.31], [1.5, 1.52, 0.13, 0.31]]) res.plocha(u + a0, u + a1, STAKLO_H + y0, STAKLO_H + y1, 0.05, 0.066, {});
  }
  b.relef(res, m.reshetka);
  // коридорът отзад
  const g = new THREE.Group();
  const ms = (q: THREE.BufferGeometry, mt: THREE.Material) => g.add(new THREE.Mesh(q.applyMatrix4(b.M), mt));
  // коридорът продължава и извън залата, за да не се вижда краят му накриво
  const L = b.L + 9;
  const zid = new THREE.PlaneGeometry(L, H);
  zid.translate(b.L / 2, H / 2, -KORIDOR);
  ms(zid, m.koridor);
  const pod = new THREE.PlaneGeometry(L, KORIDOR - 0.07);
  pod.rotateX(-Math.PI / 2);
  pod.translate(b.L / 2, -0.004, -(KORIDOR + 0.07) / 2);
  ms(pod, m.koridorPod);
  const tav = new THREE.PlaneGeometry(L, KORIDOR - 0.07);
  tav.rotateX(Math.PI / 2);
  tav.translate(b.L / 2, STAKLO_H + 0.05, -(KORIDOR + 0.07) / 2);
  ms(tav, m.koridorTavan);
  return g;
}

/** Стената с прозорците: колони с ламперия, дълбоки ниши, рамки, тънко перде и плътни завеси. */
function prozorechna(b: Rabota, m: Materiali, centrove: number[]) {
  const P = PROZOREC;
  const w = P.sh / 2;
  const cs = centrove.map((z) => b.L - z).sort((x, y) => x - y);
  let u = 0;
  cs.forEach((c, i) => {
    b.relef(lamperia(u, c - w, PERVAZ, P.gore, 40 + i), m.lamperia);
    u = c + w;
  });
  b.relef(lamperia(u, b.L, PERVAZ, P.gore, 49), m.lamperia);
  b.relef(new Relef().plocha(0, b.L, P.gore, H, 0, 0.036, {}), m.gips);
  const niska = new Relef();
  const nisha = new Relef();
  const ram: THREE.BufferGeometry[] = [];
  const stk: THREE.BufferGeometry[] = [];
  for (const c of cs) {
    niska.plocha(c - w, c + w, 0, P.dolu, -0.01, 0.0, {});
    // страниците на нишата гледат навътре към светлината
    nisha.plocha(c - w - 0.02, c - w, 0.1, P.gore + 0.02, -P.duno, 0.03, { k: 1.55 });
    nisha.plocha(c + w, c + w + 0.02, 0.1, P.gore + 0.02, -P.duno, 0.03, { k: 1.55 });
    nisha.plocha(c - w, c + w, P.gore, P.gore + 0.02, -P.duno, 0.03, { k: 1.9 });
    ram.push(kutiya(P.sh + 0.1, 0.03, P.duno + 0.1, c, P.dolu + 0.005, -P.duno / 2 + 0.05));
    const z = -P.duno + 0.05;
    const h = P.gore - P.dolu;
    const y = (P.gore + P.dolu) / 2;
    for (const s of [-1, 0, 1]) ram.push(kutiya(s ? 0.065 : 0.09, h, 0.06, c + s * (w - 0.032), y, z));
    for (const yy of [P.dolu + 0.045, P.gore - 0.032, 2.2]) ram.push(kutiya(P.sh, 0.062, 0.055, c, yy, z));
    ram.push(kutiya(0.014, 0.12, 0.03, c + 0.02, 1.15, z + 0.045));
    stk.push(kutiya(P.sh - 0.06, h - 0.06, 0.008, c, y, z - 0.01));
  }
  b.relef(niska, m.gips);
  b.relef(nisha, m.gips);
  b.tyalo(ram, m.ramkaProzorec, true);
  const st = b.tyalo(stk, m.staklo);
  st.userData.bezAO = true;
  st.renderOrder = 2;
  // релсата и завесите
  b.tyalo([kutiya(b.L - 0.1, 0.035, 0.09, b.L / 2, H - KORNIZ - 0.05, 0.16)], m.byalo);
  const gore = H - KORNIZ - 0.07;
  const plat: THREE.BufferGeometry[] = [];
  const tyul: THREE.BufferGeometry[] = [];
  cs.forEach((c, i) => {
    plat.push(draperia(c - w - 0.3, c - w + 0.1, 0.015, gore, 0.2, { vulna: 0.105, dalb: 0.052, faza: i }), draperia(c + w - 0.1, c + w + 0.3, 0.015, gore, 0.2, { vulna: 0.105, dalb: 0.052, faza: i + 2 }));
    tyul.push(draperia(c - w - 0.02, c + w + 0.02, 0.02, gore, 0.115, { vulna: 0.13, dalb: 0.026, faza: i * 2 }));
  });
  const zav = b.tyalo(plat, m.zavesa, true);
  zav.receiveShadow = false;
  const ty = b.tyalo(tyul, m.tyul);
  ty.renderOrder = 3;
  ty.receiveShadow = false;
  ty.userData.bezAO = true;
  // гледката навън
  const g = new THREE.Group();
  const navan = new THREE.PlaneGeometry(b.L + 14, 9);
  navan.translate(b.L / 2, 2.4, -4.5);
  g.add(new THREE.Mesh(navan.applyMatrix4(b.M), m.gledka));
  return g;
}

/** Тъмната шапка на разреза и ниският отпечатък на стената. */
function shapka(b: Rabota, m: Materiali, otseci: [number, number, "z" | "s"][]) {
  const nisko = new THREE.Group();
  const E = 0.0;
  const pl = (u0: number, u1: number, y: number, z0 = -STENA, z1 = 0.03) => {
    const g = new THREE.PlaneGeometry(u1 - u0, z1 - z0);
    g.rotateX(-Math.PI / 2);
    g.translate((u0 + u1) / 2, y, (z0 + z1) / 2);
    return g;
  };
  const zid = otseci.filter((o) => o[2] === "z").map((o) => pl(o[0] - E, o[1] + E, H + 0.004));
  if (zid.length) b.tyalo(zid, m.razrez).userData.bezAO = true;
  const st = otseci.filter((o) => o[2] === "s").flatMap((o) => [pl(o[0], o[1], H + 0.003), pl(o[0], o[1], H + 0.006, -0.085, -0.055)]);
  if (st.length) {
    b.tyalo([st[0], ...st.filter((_, i) => i % 2 === 0 && i > 0)], m.razrezSvetal).userData.bezAO = true;
    b.tyalo(st.filter((_, i) => i % 2 === 1), m.razrez).userData.bezAO = true;
  }
  for (const o of otseci) {
    const x = new THREE.Mesh(kutiya(o[1] - o[0], 0.1, STENA, (o[0] + o[1]) / 2, 0.05, -STENA / 2).applyMatrix4(b.M), o[2] === "z" ? m.razrez : m.razrezSvetal);
    nisko.add(x);
  }
  nisko.visible = false;
  return nisko;
}

export interface Steni {
  steni: Stena[];
  /** вижда се само отвътре: коридорът зад стъклото или гледката през прозорците */
  zad: THREE.Group;
}

export function postroiSteni(zala: ZalaKey, m: Materiali, sv: Svyat): Steni {
  const o = oborudvane(zala);
  const { d, sh, golyama } = o;
  const steni: Stena[] = [];
  const G = H - KORNIZ - 0.03;
  let zad = new THREE.Group();

  const pred = rabota("pred", sh, d, sv);
  pred.relef(lamperia(0, sh, PERVAZ, G, 3), m.lamperia);
  obshivki(pred, m, 0, sh);
  steni.push({ strana: "pred", grupa: pred.g, nisko: shapka(pred, m, [[-STENA, sh + STENA, "z"]]) });

  const lyava = rabota("lyava", sh, d, sv);
  if (golyama) {
    lyava.relef(lamperia(0, d, PERVAZ, G, 11), m.lamperia);
    steni.push({ strana: "lyava", grupa: lyava.g, nisko: shapka(lyava, m, [[0, d, "z"]]) });
    obshivki(lyava, m, 0, d);
  } else {
    zad = prozorechna(lyava, m, prozorci(zala));
    const cs = prozorci(zala).map((z) => d - z).sort((a, b) => a - b);
    const ot: [number, number, "z" | "s"][] = [];
    let u = 0;
    for (const c of cs) {
      ot.push([u, c - PROZOREC.sh / 2, "z"], [c - PROZOREC.sh / 2, c + PROZOREC.sh / 2, "s"]);
      lyava.relef(new Relef().plocha(u, c - PROZOREC.sh / 2, 0, PERVAZ, 0, 0.046, { leg: true }), m.pervaz);
      u = c + PROZOREC.sh / 2;
    }
    ot.push([u, d, "z"]);
    lyava.relef(new Relef().plocha(u, d, 0, PERVAZ, 0, 0.046, { leg: true }).plocha(0, d, H - KORNIZ, H, 0, 0.075, { fas: 0.02 }), m.pervaz);
    steni.push({ strana: "lyava", grupa: lyava.g, nisko: shapka(lyava, m, ot) });
  }

  const dyasna = rabota("dyasna", sh, d, sv);
  if (golyama) {
    zad = stakla(dyasna, m);
    steni.push({ strana: "dyasna", grupa: dyasna.g, nisko: shapka(dyasna, m, [[0, d, "s"]]) });
  } else {
    dyasna.relef(sivi(d, PERVAZ, G), m.sivPanel);
    obshivki(dyasna, m, 0, d);
    steni.push({ strana: "dyasna", grupa: dyasna.g, nisko: shapka(dyasna, m, [[0, d, "z"]]) });
  }

  const zadna = rabota("zad", sh, d, sv);
  const a = sh - o.vrata.x1;
  const b = sh - o.vrata.x0;
  zadna.relef(lamperia(0, a - 0.1, PERVAZ, G, 21), m.lamperia);
  zadna.relef(lamperia(b + 0.1, sh, PERVAZ, G, 23), m.lamperia);
  zadna.relef(lamperia(a - 0.1, b + 0.1, o.vrata.h + 0.1, G, 22), m.lamperia);
  zadna.relef(new Relef().plocha(0, a - 0.1, 0, PERVAZ, 0, 0.046, { leg: true }).plocha(b + 0.1, sh, 0, PERVAZ, 0, 0.046, { leg: true }), m.pervaz);
  zadna.relef(new Relef().plocha(0, sh, H - KORNIZ, H, 0, 0.075, { fas: 0.02 }), m.gips);
  // касата на вратата отвътре
  zadna.relef(
    new Relef()
      .plocha(a - 0.1, a, 0, o.vrata.h + 0.1, -0.02, 0.055, { fas: 0.008 })
      .plocha(b, b + 0.1, 0, o.vrata.h + 0.1, -0.02, 0.055, { fas: 0.008 })
      .plocha(a, b, o.vrata.h, o.vrata.h + 0.1, -0.02, 0.055, { fas: 0.008, leg: true }),
    m.kasa,
  );
  steni.push({ strana: "zad", grupa: zadna.g, nisko: shapka(zadna, m, [[-STENA, a, "z"], [b, sh + STENA, "z"]]) });
  return { steni, zad };
}
