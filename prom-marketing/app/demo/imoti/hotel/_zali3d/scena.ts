/* Сградата: сглобява пода с огледалото, подиума, стените, тавана, екрана, трибуната
   и фоайето. Светлината по големите повърхности е изпечена (svetlina.ts). */

import * as THREE from "three";
import { Relef } from "./forma";
import { postroiFoaye } from "./foaye";
import { kutiya, slei, svetUV } from "./geom";
import type { Materiali } from "./materiali";
import { Ogledalo } from "./otrazhenie";
import { oborudvane, VISOCHINA as H } from "./podredbi";
import { podium, prozorci, STENA } from "./razmeri";
import { postroiSteni, type Stena } from "./steni";
import { izpechi, sasSvetlina, svyatZala, uvSvetlina, type Pravo } from "./svetlina";
import { postroiTavan } from "./tavan";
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
  steni: Stena[];
  foaye: THREE.Group;
  /** коридорът зад стъклото или гледката през прозорците */
  zad: THREE.Group;
  /** плочата под залата и сянката ѝ, за макета отвън */
  osnova: THREE.Group;
}

function ms(g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], ro = 0) {
  const x = new THREE.Mesh(g, m);
  x.renderOrder = ro;
  x.receiveShadow = true;
  return x;
}

/** Мека сянка (квадрат с радиален преход) на пода. */
export function senkaKvadrat(m: Materiali, x: number, z: number, w: number, d: number, y = 0.009) {
  const g = new THREE.PlaneGeometry(w, d);
  g.rotateX(-Math.PI / 2);
  g.translate(x, y, z);
  const s = new THREE.Mesh(g, m.senka);
  s.renderOrder = 1;
  s.userData.bezAO = true;
  return s;
}

function podParche(x0: number, x1: number, z0: number, z1: number, y = 0) {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
  g.rotateX(-Math.PI / 2);
  g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
  return svetUV(g);
}

export function postroiSgrada(zala: ZalaKey, m: Materiali): Sgrada {
  const o = oborudvane(zala);
  const { d, sh, cx, golyama } = o;
  const grupa = new THREE.Group();
  const dobavi = <X extends THREE.Object3D>(x: X) => {
    grupa.add(x);
    return x;
  };
  const sv = svyatZala(zala);
  const telefon = typeof window !== "undefined" && Math.min(window.screen.width, window.screen.height) < 700;

  // ── подът: полиран, с огледало ──
  const ogl = new Ogledalo(0, telefon ? 0.4 : 0.5, H - 0.1);
  dobavi(ogl.spusak);
  const pravo: Pravo = { o: [0, 0, 0], u: [sh, 0, 0], v: [0, 0, d], n: [0, 1, 0] };
  const lm = izpechi(pravo, sv, 0.12);
  const pod = (g: THREE.BufferGeometry, mt: THREE.MeshStandardMaterial, sila: number, mat: number) => {
    const s = sasSvetlina(mt, lm);
    const x = dobavi(ms(uvSvetlina(g, pravo), sila ? ogl.polirai(s, sila, mat) : s));
    if (sila) ogl.pod.push(x);
  };
  const vx0 = o.vrata.x0;
  const vx1 = o.vrata.x1;
  if (golyama) {
    // тъмен камък, с широко светло поле в средата
    const kr = 1.2;
    const f0 = 1.8;
    const f1 = d - 1.2;
    pod(slei([podParche(0, sh, 0, f0), podParche(0, sh, f1, d), podParche(0, kr, f0, f1), podParche(sh - kr, sh, f0, f1)]), m.pod, 1.15, 2.6);
    pod(podParche(kr, sh - kr, f0, f1), m.podSvetal, 1.0, 2.9);
    const lin: THREE.BufferGeometry[] = [];
    for (const x of [kr, sh - kr]) lin.push(podParche(x - 0.012, x + 0.012, f0, f1, 0.0012));
    for (const z of [f0, f1]) lin.push(podParche(kr, sh - kr, z - 0.012, z + 0.012, 0.0012));
    dobavi(ms(slei(lin), m.mesing));
  } else {
    // паркет „рибена кост“ и мокет под местата
    const kr = 0.62;
    const f0 = 1.45;
    const f1 = d - 1.0;
    pod(slei([podParche(0, sh, 0, f0), podParche(0, sh, f1, d), podParche(0, kr, f0, f1), podParche(sh - kr, sh, f0, f1)]), m.pod, 0.95, 3.4);
    pod(podParche(kr, sh - kr, f0, f1), m.kilim, 0, 0);
    const lin: THREE.BufferGeometry[] = [];
    for (const x of [kr, sh - kr]) lin.push(podParche(x - 0.014, x + 0.014, f0, f1, 0.0012));
    for (const z of [f0, f1]) lin.push(podParche(kr, sh - kr, z - 0.014, z + 0.014, 0.0012));
    dobavi(ms(slei(lin), m.mesing));
  }
  dobavi(ms(podParche(vx0, vx1, d, d + STENA), m.fPod));

  // ── подиумът ──
  const p = podium(zala);
  if (p) {
    const vr: Pravo = { ...pravo, o: [0, p.h, 0] };
    dobavi(ms(uvSvetlina(podParche(p.x0, p.x1, 0, p.d, p.h), vr), sasSvetlina(m.podium, lm)));
    dobavi(ms(new Relef().plocha(p.x0, p.x1, 0, p.h - 0.03, 0, p.d - 0.02, { leg: true, k: 0.8 }).gotovo(), m.pervaz));
    dobavi(ms(kutiya(p.x1 - p.x0, 0.03, 0.035, cx, p.h - 0.0145, p.d - 0.0125), m.aluminii));
    dobavi(ms(kutiya(p.x1 - p.x0 - 0.1, 0.008, 0.006, cx, p.h - 0.04, p.d - 0.014), m.led));
    const s = new THREE.PlaneGeometry(sh, 0.3);
    s.rotateX(-Math.PI / 2);
    s.translate(cx, 0.008, p.d + 0.14);
    const uv = s.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
    const sm = ms(s, m.ao, 1);
    sm.userData.bezAO = true;
    dobavi(sm);
  }

  // ── стените и таванът ──
  const { steni, zad } = postroiSteni(zala, m, sv);
  for (const s of steni) grupa.add(s.grupa, s.nisko);
  grupa.add(zad);
  const tavan = postroiTavan(zala, m, sv);
  grupa.add(tavan);

  // ── екранът: рамка, платно, касета на щората; плюс светла лента зад него ──
  const e = o.ekran;
  const ey = e.dolu + e.h / 2;
  const pred = steni[0].grupa;
  const r = 0.05;
  const z0 = 0.05;
  if (!golyama) pred.add(ms(new Relef().plocha(cx - 1.6, cx + 1.6, 0.62, 2.62, 0.02, 0.055, { fas: 0.006 }).gotovo(), m.tabloPanel));
  pred.add(
    ms(
      slei([
        kutiya(e.sh + 2 * r, r, 0.045, cx, e.dolu - r / 2, z0 + 0.02),
        kutiya(e.sh + 2 * r, r, 0.045, cx, e.dolu + e.h + r / 2, z0 + 0.02),
        kutiya(r, e.h, 0.045, cx - e.sh / 2 - r / 2, ey, z0 + 0.02),
        kutiya(r, e.h, 0.045, cx + e.sh / 2 + r / 2, ey, z0 + 0.02),
      ]),
      m.ramkaEkran,
    ),
  );
  if (!golyama) pred.add(ms(slei([kutiya(e.sh + 0.26, 0.1, 0.1, cx, e.dolu + e.h + 0.09, z0 + 0.06), kutiya(e.sh + 0.1, 0.022, 0.03, cx, e.dolu - 0.03, z0 + 0.05)]), m.byalo));
  const eg = new THREE.PlaneGeometry(e.sh, e.h);
  eg.translate(cx, ey, z0 + 0.024);
  const ekran = ms(eg, m.ekran);
  pred.add(ekran);
  const nd = T.nadpis("Екран");
  const nh = golyama ? 0.13 : 0.1;
  const etiket = ms(new THREE.PlaneGeometry(nh * nd.aspekt, nh), new THREE.MeshBasicMaterial({ map: nd.t, transparent: true, depthWrite: false }), 2);
  etiket.position.set(cx + e.sh / 2 - (nh * nd.aspekt) / 2, e.dolu - r - nh * 0.75, 0.085);
  etiket.userData.bezAO = true;
  pred.add(etiket);

  // ── трибуната: цокъл, корпус с пиластри, наклонен плот с борд, знак отпред ──
  const t = o.tribuna;
  const y = p ? p.h : 0;
  const tr = new THREE.Group();
  tr.position.set(t.x, y, t.z);
  tr.add(ms(slei([kutiya(t.sh + 0.03, 0.07, t.d + 0.02, 0, 0.035, 0), kutiya(t.sh - 0.05, 0.98, t.d - 0.06, 0, 0.56, 0), kutiya(0.05, 0.98, t.d, -t.sh / 2 + 0.025, 0.56, 0), kutiya(0.05, 0.98, t.d, t.sh / 2 - 0.025, 0.56, 0), kutiya(t.sh + 0.06, 0.035, t.d + 0.08, 0, 1.085, -0.005, 0, -0.16), kutiya(t.sh + 0.06, 0.05, 0.022, 0, 1.075, -t.d / 2 - 0.035, 0, -0.16)].map((g) => svetUV(g))), m.tribuna));
  const lice = new THREE.PlaneGeometry(t.sh - 0.1, 0.94);
  lice.translate(0, 0.56, t.d / 2 - 0.028);
  tr.add(ms(lice, m.tribunaLice), ms(kutiya(t.sh + 0.034, 0.012, t.d + 0.024, 0, 0.076, 0), m.mesing));
  tr.traverse((x) => (x.castShadow = true));
  grupa.add(tr, senkaKvadrat(m, t.x, t.z, t.sh + 0.4, t.d + 0.4, y + 0.004));

  // ── фоайето ──
  const f = postroiFoaye(zala, m, (x, z, w, l) => senkaKvadrat(m, x, z, w, l));
  grupa.add(f.grupa);
  // на телефон фоайето не се рисува втори път в отражението
  if (telefon) ogl.pod.push(f.grupa);

  // ── плочата за макета отвън ──
  const osnova = new THREE.Group();
  osnova.add(ms(kutiya(sh + 2 * STENA, 0.22, d + 2 * STENA, cx, -0.115, d / 2), m.razrez));
  const sg = new THREE.PlaneGeometry(sh + 5, d + 5);
  sg.rotateX(-Math.PI / 2);
  sg.translate(cx + 0.5, -0.235, d / 2 + 0.5);
  osnova.add(new THREE.Mesh(sg, m.senkaMaket));
  osnova.visible = false;
  grupa.add(osnova);

  return { grupa, tavan, krilaL: f.krilaL, krilaD: f.krilaD, ekran, ekranRazmer: e, steni, foaye: f.grupa, zad, osnova };
}

/** Светлините за мебелите. Стените и подът са изпечени; тези дават форма и сенки на
    столовете. sasSenki — двигателят рисува карта на сенките (слънцето влиза само тогава). */
export function svetlini(zala: ZalaKey, sasSenki = false, leko = false) {
  const karta = leko ? 1024 : 2048;
  const slance = prozorci(zala).length > 0;
  const o = oborudvane(zala);
  const g = new THREE.Group();
  const senka = (l: THREE.DirectionalLight, razm: number) => {
    if (!sasSenki) return;
    l.castShadow = true;
    l.shadow.mapSize.set(karta, karta);
    const c = l.shadow.camera;
    const R = Math.hypot(o.sh, o.d) / 2 + 0.6;
    c.left = c.bottom = -R;
    c.right = c.top = R;
    c.near = 0.5;
    c.far = 30;
    l.shadow.bias = -0.0004;
    l.shadow.normalBias = 0.018;
    l.shadow.radius = razm;
  };
  g.add(new THREE.HemisphereLight("#fff4e6", "#7d6552", sasSenki ? 0.28 : 0.75));
  const gl = new THREE.DirectionalLight("#ffe9cf", o.golyama ? 1.15 : 0.8);
  gl.position.set(o.cx + 2.6, 10, o.d / 2 + 2.2);
  gl.target.position.set(o.cx, 0, o.d / 2);
  // на телефон само една светлина хвърля сянка: слънцето, ако залата има прозорци
  if (!(leko && slance)) senka(gl, 7);
  g.add(gl, gl.target);
  if (slance) {
    const den = new THREE.DirectionalLight("#fff1dc", sasSenki ? 3.4 : 0.55);
    den.position.set(-8, 7.2, o.d / 2 + 4.6);
    den.target.position.set(o.sh * 0.42, 0, o.d / 2);
    senka(den, 2.5);
    g.add(den, den.target);
    // над стената слънцето не влиза: невидим борд, който само хвърля сянка
    const bord = new THREE.Mesh(new THREE.PlaneGeometry(o.d + 12, 12), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }));
    bord.rotation.y = Math.PI / 2;
    bord.position.set(-0.1, H + 6, o.d / 2);
    bord.castShadow = true;
    bord.userData.bezAO = true;
    g.add(bord);
    for (const z of [-3.1, o.d + 3.1]) {
      const k = bord.clone();
      k.geometry = new THREE.PlaneGeometry(6.1, 8);
      k.position.set(-0.1, 2, z);
      g.add(k);
    }
  }
  return g;
}
