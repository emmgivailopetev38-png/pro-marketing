/* Сградата: залата (стени, под, таван, лампи, екран, трибуна), фоайето с табелата
   и двукрилата врата. Всичко нискополигонално, с матови материали. */

import * as THREE from "three";
import { cilindar, kutiya, slei, svetUV } from "./geom";
import type { Materiali } from "./materiali";
import { oborudvane, VISOCHINA as H } from "./podredbi";
import type { ZalaKey } from "./tipove";
import * as T from "./teksturi";

export interface Sgrada {
  grupa: THREE.Group;
  tavan: THREE.Group;
  krilaL: THREE.Group;
  krilaD: THREE.Group;
  ekran: THREE.Mesh;
  /** рамката/светлото поле, където пада проекторът */
  ekranRazmer: { sh: number; h: number; dolu: number };
}

const STENA = 0.2;
const FOAYE = 7;

function ms(g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], ro = 0) {
  const x = new THREE.Mesh(g, m);
  x.renderOrder = ro;
  return x;
}

/** Равнина с нормала n (единичен вектор по ос), център c, размер w × h, UV в метри. */
function ploskost(w: number, h: number, c: [number, number, number], n: "x+" | "x-" | "z+" | "z-" | "y+" | "y-") {
  const g = new THREE.PlaneGeometry(w, h);
  if (n === "x+") g.rotateY(Math.PI / 2);
  if (n === "x-") g.rotateY(-Math.PI / 2);
  if (n === "z-") g.rotateY(Math.PI);
  if (n === "y+") g.rotateX(-Math.PI / 2);
  if (n === "y-") g.rotateX(Math.PI / 2);
  g.translate(...c);
  return svetUV(g);
}

/** Мека сянка (квадрат с радиален преход) на пода. */
export function senkaKvadrat(m: Materiali, x: number, z: number, w: number, d: number, y = 0.014) {
  const g = new THREE.PlaneGeometry(w, d);
  g.rotateX(-Math.PI / 2);
  g.translate(x, y, z);
  return ms(g, m.senka, 1);
}

export function postroiSgrada(zala: ZalaKey, m: Materiali): Sgrada {
  const o = oborudvane(zala);
  const { d, sh, cx } = o;
  const evropa = o.golyama;
  const grupa = new THREE.Group();
  const tavan = new THREE.Group();
  const dobavi = (x: THREE.Object3D) => grupa.add(x);

  // ── подът, килимът, таванът ──
  dobavi(ms(ploskost(sh, d, [sh / 2, 0, d / 2], "y+"), m.pod));
  if (evropa) dobavi(ms(ploskost(sh - 1.2, d - 3.2, [sh / 2, 0.006, (d - 3.2) / 2 + 1.7], "y+"), m.kilim));
  tavan.add(ms(ploskost(sh, d, [sh / 2, H, d / 2], "y-"), m.tavan));

  // ── стените ──
  dobavi(ms(ploskost(sh, H, [sh / 2, H / 2, 0], "z+"), m.lamperia));
  if (evropa) {
    dobavi(ms(ploskost(d, H, [0, H / 2, d / 2], "x+"), m.lamperia));
    const st = new THREE.PlaneGeometry(d, H);
    st.rotateY(-Math.PI / 2);
    st.translate(sh, H / 2, d / 2);
    m.staklo.map!.repeat.set(d / 1.25, 1);
    dobavi(ms(st, m.staklo));
    // климатиците над стъклото, като на снимките
    const kl: THREE.BufferGeometry[] = [];
    for (let z = 2; z < d - 1; z += 3.2) kl.push(kutiya(0.22, 0.28, 0.95, sh - 0.11, H - 0.3, z));
    dobavi(ms(slei(kl), m.klimatik));
  } else {
    dobavi(ms(ploskost(d, H, [0, H / 2, d / 2], "x+"), m.lamperia));
    dobavi(ms(ploskost(d, H, [sh, H / 2, d / 2], "x-"), m.sivPanel));
    // прозорците със завесите на лявата стена — слънчевата зала
    const ramki: THREE.BufferGeometry[] = [];
    const zavesi: THREE.BufferGeometry[] = [];
    for (const z of [1.7, 4.0, 6.3]) {
      dobavi(ms(ploskost(1.3, 2.5, [0.015, 1.6, z], "x+"), m.prozorec));
      ramki.push(kutiya(0.06, 2.6, 0.06, 0.03, 1.6, z - 0.68), kutiya(0.06, 2.6, 0.06, 0.03, 1.6, z + 0.68), kutiya(0.06, 0.06, 1.42, 0.03, 0.32, z), kutiya(0.06, 0.06, 1.42, 0.03, 2.88, z), kutiya(0.05, 2.5, 0.04, 0.03, 1.6, z));
      zavesi.push(kutiya(0.1, 2.95, 0.42, 0.13, 1.52, z - 0.86), kutiya(0.1, 2.95, 0.42, 0.13, 1.52, z + 0.86));
    }
    ramki.push(kutiya(0.04, 0.04, d - 0.4, 0.2, 3.04, d / 2));
    dobavi(ms(slei(ramki), m.ramkaProzorec));
    const zg = slei(zavesi);
    dobavi(ms(zg, m.zavesa));
  }

  // задната стена с отвора за вратата (вътре — ламперия, отвън — стената на фоайето)
  const vm = [m.lamperia, m.lamperia, m.lamperia, m.lamperia, m.fStena, m.lamperia];
  const vx0 = o.vrata.x0;
  const vx1 = o.vrata.x1;
  const zW = d + STENA / 2;
  for (const g of [kutiya(vx0, H, STENA, vx0 / 2, H / 2, zW), kutiya(sh - vx1, H, STENA, (sh + vx1) / 2, H / 2, zW), kutiya(vx1 - vx0, H - o.vrata.h, STENA, cx, (H + o.vrata.h) / 2, zW)]) dobavi(ms(svetUV(g), vm));

  // тъмна лента в ъгъла под/стена — вместо скъпо AO
  const aoH = 0.32;
  dobavi(ms(ploskost(sh, aoH, [sh / 2, aoH / 2, 0.01], "z+"), m.ao, 1));
  dobavi(ms(ploskost(d, aoH, [0.01, aoH / 2, d / 2], "x+"), m.ao, 1));
  dobavi(ms(ploskost(d, aoH, [sh - 0.01, aoH / 2, d / 2], "x-"), m.ao, 1));
  for (const [x0, x1] of [
    [0, vx0],
    [vx1, sh],
  ])
    dobavi(ms(ploskost(x1 - x0, aoH, [(x0 + x1) / 2, aoH / 2, d - 0.01], "z-"), m.ao, 1));

  // ── лампите ──
  const lampi: THREE.BufferGeometry[] = [];
  if (evropa) {
    for (let z = 1.6; z < d - 0.5; z += 2.3) for (const x of [sh * 0.27, sh * 0.73]) lampi.push(kutiya(3.1, 0.025, 0.07, x, H - 0.012, z));
  } else {
    for (const z of [1.8, 4.0, 6.2]) for (const x of [sh * 0.3, sh * 0.7]) lampi.push(cilindar(0.24, 0.03, x, H - 0.015, z, 20));
  }
  tavan.add(ms(slei(lampi), m.led));

  // ── екранът ──
  const e = o.ekran;
  const ey = e.dolu + e.h / 2;
  if (evropa) {
    dobavi(ms(kutiya(e.sh + 0.1, e.h + 0.1, 0.03, cx, ey, 0.015), m.ramkaEkran));
  } else {
    dobavi(ms(kutiya(3.1, 2.0, 0.03, cx, ey, 0.015), m.tablo));
    dobavi(ms(kutiya(e.sh + 0.14, 0.09, 0.09, cx, e.dolu + e.h + 0.05, 0.06), m.byalo));
  }
  const ekran = ms(ploskost(e.sh, e.h, [cx, ey, 0.034], "z+"), m.ekran);
  ekran.geometry.setAttribute("uv", new THREE.PlaneGeometry(1, 1).attributes.uv.clone());
  dobavi(ekran);
  const nd = T.nadpis("Екран");
  const nm = new THREE.MeshBasicMaterial({ map: nd.t, transparent: true, depthWrite: false });
  const nh = evropa ? 0.13 : 0.1;
  const etiket = ms(new THREE.PlaneGeometry(nh * nd.aspekt, nh), nm, 2);
  etiket.position.set(cx + e.sh / 2 - (nh * nd.aspekt) / 2, e.dolu - nh * 0.9, 0.05);
  dobavi(etiket);

  // ── трибуната (корона отпред) ──
  const t = o.tribuna;
  const tm = [m.tribuna, m.tribuna, m.tribuna, m.tribuna, m.tribunaLice, m.tribuna];
  const tt = kutiya(t.sh, 1.08, t.d, t.x, 0.54, t.z);
  dobavi(ms(tt, tm));
  dobavi(ms(kutiya(t.sh + 0.06, 0.04, t.d + 0.04, t.x, 1.11, t.z - 0.01, 0, -0.18), m.tribuna));
  dobavi(senkaKvadrat(m, t.x, t.z, t.sh + 0.35, t.d + 0.35));

  // ── фоайето ──
  const fw = Math.min(sh, 7);
  const fx0 = cx - fw / 2;
  const fz0 = d + STENA;
  const fh = 3.0;
  dobavi(ms(ploskost(fw, FOAYE, [cx, 0, fz0 + FOAYE / 2], "y+"), m.fPod));
  dobavi(ms(ploskost(fw, FOAYE, [cx, fh, fz0 + FOAYE / 2], "y-"), m.fTavan));
  dobavi(ms(ploskost(FOAYE, fh, [fx0, fh / 2, fz0 + FOAYE / 2], "x+"), m.fStena));
  dobavi(ms(ploskost(FOAYE, fh, [fx0 + fw, fh / 2, fz0 + FOAYE / 2], "x-"), m.fStena));
  dobavi(ms(ploskost(fw, fh, [cx, fh / 2, fz0 + FOAYE], "z-"), m.fStena));
  dobavi(ms(ploskost(FOAYE, aoH, [fx0 + 0.01, aoH / 2, fz0 + FOAYE / 2], "x+"), m.ao, 1));
  dobavi(ms(ploskost(FOAYE, aoH, [fx0 + fw - 0.01, aoH / 2, fz0 + FOAYE / 2], "x-"), m.ao, 1));
  const fl: THREE.BufferGeometry[] = [];
  for (const z of [fz0 + 1.4, fz0 + 3.6, fz0 + 5.8]) for (const x of [cx - 1.6, cx + 1.6]) fl.push(cilindar(0.09, 0.02, x, fh - 0.01, z, 16));
  dobavi(ms(slei(fl), m.led));
  // портал около вратата и табелата над нея
  const port: THREE.BufferGeometry[] = [];
  port.push(kutiya(0.12, o.vrata.h + 0.12, 0.05, vx0 - 0.06, (o.vrata.h + 0.12) / 2, fz0 + 0.025));
  port.push(kutiya(0.12, o.vrata.h + 0.12, 0.05, vx1 + 0.06, (o.vrata.h + 0.12) / 2, fz0 + 0.025));
  port.push(kutiya(vx1 - vx0 + 0.36, 0.12, 0.05, cx, o.vrata.h + 0.06, fz0 + 0.025));
  dobavi(ms(slei(port), m.vrata));
  const tw = 1.3;
  const tabela = ms(new THREE.PlaneGeometry(tw, tw / (1024 / 300)), m.tabela);
  tabela.position.set(cx, o.vrata.h + 0.39, fz0 + 0.03);
  dobavi(tabela);
  dobavi(ms(kutiya(tw + 0.04, tw / (1024 / 300) + 0.04, 0.02, cx, o.vrata.h + 0.39, fz0 + 0.005), m.zlato));
  // саксия с растение до вратата
  dobavi(ms(cilindar(0.2, 0.5, cx - 1.55, 0.25, fz0 + 0.45, 16, 0.24), m.saksiya));
  const lista = new THREE.IcosahedronGeometry(0.42, 1);
  lista.scale(1, 1.5, 1);
  lista.translate(cx - 1.55, 1.05, fz0 + 0.45);
  dobavi(ms(lista, m.lista));
  dobavi(senkaKvadrat(m, cx - 1.55, fz0 + 0.45, 0.8, 0.8));

  // ── двукрилата врата (отваря се навън, към фоайето) ──
  const krilo = (strana: -1 | 1) => {
    const g = new THREE.Group();
    g.position.set(strana < 0 ? vx0 : vx1, 0, fz0 - 0.03);
    const w = (vx1 - vx0) / 2 - 0.01;
    const sx = -strana;
    g.add(ms(svetUV(kutiya(w, o.vrata.h - 0.01, 0.045, (sx * w) / 2, (o.vrata.h - 0.01) / 2, 0)), m.vrata));
    g.add(ms(slei([cilindar(0.014, 0.7, sx * (w - 0.1), 1.05, 0.06, 8), cilindar(0.014, 0.7, sx * (w - 0.1), 1.05, -0.06, 8), kutiya(0.02, 0.02, 0.12, sx * (w - 0.1), 1.3, 0), kutiya(0.02, 0.02, 0.12, sx * (w - 0.1), 0.8, 0)]), m.stomana));
    dobavi(g);
    return g;
  };
  const krilaL = krilo(-1);
  const krilaD = krilo(1);

  grupa.add(tavan);
  return { grupa, tavan, krilaL, krilaD, ekran, ekranRazmer: e };
}

/** Светлините: топли като на снимките; в Балкан — и дневна светлина от прозорците. */
export function svetlini(zala: ZalaKey) {
  const o = oborudvane(zala);
  const g = new THREE.Group();
  g.add(new THREE.HemisphereLight("#fff3e2", "#8a6b4f", zala === "evropa" ? 1.25 : 1.15));
  const gl = new THREE.DirectionalLight("#ffe7c7", 1.25);
  gl.position.set(o.cx + 2, 6, o.d * 0.7);
  gl.target.position.set(o.cx, 0, o.d * 0.35);
  g.add(gl, gl.target);
  if (zala === "balkan") {
    const den = new THREE.DirectionalLight("#f4f7ff", 1.1);
    den.position.set(-4, 3.5, o.d / 2);
    den.target.position.set(o.sh, 0.5, o.d / 2);
    g.add(den, den.target);
  } else {
    const st = new THREE.DirectionalLight("#eef2f4", 0.45);
    st.position.set(o.sh + 4, 3, o.d / 2);
    st.target.position.set(0, 0.5, o.d / 2);
    g.add(st, st.target);
  }
  return g;
}
