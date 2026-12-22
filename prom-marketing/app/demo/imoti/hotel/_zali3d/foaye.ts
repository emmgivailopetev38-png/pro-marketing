/* Фоайето пред залата и вратата: каменен под, ламперия до 1,05 m, корниз, лунички,
   аплици, пейка с картина, растения, табелата над двукрилата врата. */

import * as THREE from "three";
import { rastenie, Relef, strug, vazglavnica, mesti } from "./forma";
import { cilindar, kutiya, slei, svetUV } from "./geom";
import type { Materiali } from "./materiali";
import { oborudvane } from "./podredbi";
import { FOAYE, STENA } from "./razmeri";
import { izpechi, sasSvetlina, svyatFoaye, uvSvetlina, type Pravo } from "./svetlina";
import type { ZalaKey } from "./tipove";

export interface Foaye {
  grupa: THREE.Group;
  krilaL: THREE.Group;
  krilaD: THREE.Group;
}

export function postroiFoaye(zala: ZalaKey, m: Materiali, senkaKvadrat: (x: number, z: number, w: number, d: number) => THREE.Mesh): Foaye {
  const o = oborudvane(zala);
  const { d, sh, cx } = o;
  const g = new THREE.Group();
  const fw = Math.min(sh, 7);
  const x0 = cx - fw / 2;
  const x1 = cx + fw / 2;
  const z0 = d + STENA;
  const z1 = z0 + FOAYE;
  const fh = 3.0;
  const vx0 = o.vrata.x0;
  const vx1 = o.vrata.x1;
  const vh = o.vrata.h;

  const lampi: { x: number; z: number }[] = [];
  for (let z = z0 + 0.75; z < z1 - 0.3; z += 1.55) for (const s of [-1, 1]) lampi.push({ x: cx + s * fw * 0.27, z });
  const aplici: [number, number, number][] = [[vx0 - 0.62, 1.95, z0 + 0.12], [vx1 + 0.62, 1.95, z0 + 0.12]];
  const sv = svyatFoaye(zala, x0, fw, fh, lampi, aplici);

  // четирите стени: ламперия долу, мазилка горе
  const steni: { M: THREE.Matrix4; L: number; otvor?: [number, number] }[] = [
    { M: new THREE.Matrix4().setPosition(x0, 0, z0), L: fw, otvor: [vx0 - x0 - 0.1, vx1 - x0 + 0.1] },
    { M: new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(x0, 0, z1), L: FOAYE },
    { M: new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(x1, 0, z0), L: FOAYE },
    { M: new THREE.Matrix4().makeRotationY(Math.PI).setPosition(x1, 0, z1), L: fw },
  ];
  for (const s of steni) {
    const t = (v: THREE.Vector3) => v.applyMatrix4(s.M);
    const oo = t(new THREE.Vector3());
    const u = t(new THREE.Vector3(s.L, 0, 0)).sub(oo);
    const n = t(new THREE.Vector3(0, 0, 1)).sub(oo);
    const pravo: Pravo = { o: [oo.x, 0, oo.z], u: [u.x, 0, u.z], v: [0, fh, 0], n: [n.x, 0, n.z] };
    const lm = izpechi(pravo, sv, 0.08);
    const slozhi = (r: Relef, mt: THREE.MeshStandardMaterial) => {
      if (r.prazno) return;
      const x = new THREE.Mesh(uvSvetlina(r.gotovo(s.M), pravo), sasSvetlina(mt, lm));
      g.add(x);
    };
    const chasti: [number, number][] = s.otvor ? [[0, s.otvor[0]], [s.otvor[1], s.L]] : [[0, s.L]];
    const zid = new Relef();
    const lam = new Relef();
    const leg = new Relef();
    for (const [a, b] of chasti) {
      zid.plocha(a, b, 1.05, fh, -0.02, 0, {});
      lam.dano(a, b, 0.09, 1.02, 0.003, 0.25);
      const nn = Math.max(1, Math.round((b - a) / 0.72));
      const w = (b - a) / nn;
      for (let i = 0; i < nn; i++) lam.plocha(a + i * w + 0.006, a + (i + 1) * w - 0.006, 0.09, 1.02, 0.003, 0.026, { fas: 0.004, ou: i * 1.37, oy: i * 0.61, k: 0.95 + ((i * 5) % 3) * 0.05 });
      leg.plocha(a, b, 0, 0.09, 0, 0.04, { leg: true, fas: 0.004 }).plocha(a, b, 1.02, 1.06, 0, 0.044, { leg: true, fas: 0.006 });
    }
    if (s.otvor) zid.plocha(s.otvor[0], s.otvor[1], vh + 0.1, fh, -0.02, 0, {});
    slozhi(zid, m.fStena);
    slozhi(lam, m.lamperiaTamna);
    slozhi(leg, m.kasa);
    slozhi(new Relef().plocha(0, s.L, fh - 0.09, fh, 0, 0.07, { fas: 0.022 }), m.gips);
  }

  // подът и таванът
  const pod: Pravo = { o: [x0, 0, z0], u: [fw, 0, 0], v: [0, 0, FOAYE], n: [0, 1, 0] };
  const pg = new THREE.PlaneGeometry(fw, FOAYE);
  pg.rotateX(-Math.PI / 2);
  pg.translate(cx, 0, (z0 + z1) / 2);
  g.add(new THREE.Mesh(uvSvetlina(svetUV(pg), pod), sasSvetlina(m.fPod, izpechi(pod, sv, 0.12))));
  const tav: Pravo = { ...pod, o: [x0, fh, z0], n: [0, -1, 0] };
  const tg = new THREE.PlaneGeometry(fw, FOAYE);
  tg.rotateX(Math.PI / 2);
  tg.translate(cx, fh, (z0 + z1) / 2);
  g.add(new THREE.Mesh(uvSvetlina(svetUV(tg), tav), sasSvetlina(m.tavan, izpechi(tav, sv, 0.2))));
  // прагът: инокс в дебелината на стената
  g.add(new THREE.Mesh(kutiya(vx1 - vx0, 0.012, STENA + 0.02, cx, 0.0, d + STENA / 2), m.stomana));

  const pr: THREE.BufferGeometry[] = [];
  const ok: THREE.BufferGeometry[] = [];
  for (const l of lampi) {
    pr.push(strug([[0.05, -0.001], [0.056, -0.011], [0.07, -0.011], [0.075, 0]], 18).translate(l.x, fh, l.z));
    const c = new THREE.CircleGeometry(0.052, 16);
    c.rotateX(Math.PI / 2);
    c.translate(l.x, fh - 0.002, l.z);
    ok.push(c);
  }
  // аплиците: месингов цилиндър, свети нагоре и надолу
  const mes: THREE.BufferGeometry[] = [];
  for (const a of aplici) {
    const c = new THREE.CylinderGeometry(0.045, 0.045, 0.26, 18, 1, true);
    c.translate(a[0], a[1], a[2]);
    mes.push(c, kutiya(0.05, 0.1, 0.09, a[0], a[1], z0 + 0.045));
    for (const y of [-1, 1]) {
      const k = new THREE.CircleGeometry(0.043, 16);
      k.rotateX((-y * Math.PI) / 2);
      k.translate(a[0], a[1] + y * 0.124, a[2]);
      ok.push(k);
    }
  }
  g.add(new THREE.Mesh(slei(pr), m.aluminii), new THREE.Mesh(slei(ok), m.led), new THREE.Mesh(slei(mes), m.zlato));

  // касата откъм фоайето и страниците в дебелината на стената
  const kasa = new Relef()
    .plocha(vx0 - x0 - 0.1, vx0 - x0, 0, vh + 0.1, 0, 0.055, { fas: 0.008 })
    .plocha(vx1 - x0, vx1 - x0 + 0.1, 0, vh + 0.1, 0, 0.055, { fas: 0.008 })
    .plocha(vx0 - x0, vx1 - x0, vh, vh + 0.1, 0, 0.055, { fas: 0.008, leg: true });
  g.add(new THREE.Mesh(kasa.gotovo(steni[0].M), m.kasa));
  const str = [kutiya(0.02, vh, STENA + 0.04, vx0 - 0.008, vh / 2, d + STENA / 2), kutiya(0.02, vh, STENA + 0.04, vx1 + 0.008, vh / 2, d + STENA / 2), kutiya(vx1 - vx0, 0.02, STENA + 0.04, cx, vh + 0.008, d + STENA / 2)];
  g.add(new THREE.Mesh(slei(str), m.vrata));

  // табелата
  const tw = 1.3;
  const th = tw / (1024 / 300);
  const tb = new THREE.Mesh(new THREE.PlaneGeometry(tw, th), m.tabela);
  tb.position.set(cx, vh + 0.36, z0 + 0.036);
  g.add(tb, new THREE.Mesh(kutiya(tw + 0.03, th + 0.03, 0.03, cx, vh + 0.36, z0 + 0.018), m.zlato));

  // саксии с растения от двете страни
  const sak: THREE.BufferGeometry[] = [];
  const lista: THREE.BufferGeometry[] = [];
  const prast: THREE.BufferGeometry[] = [];
  [vx0 - 0.62, vx1 + 0.62].forEach((x, i) => {
    const z = z0 + 0.36;
    sak.push(strug([[0, 0], [0.15, 0], [0.155, 0.01], [0.21, 0.48], [0.21, 0.5], [0.19, 0.5], [0.185, 0.45]], 22).translate(x, 0, z));
    prast.push(strug([[0.188, 0.452], [0, 0.462]].reverse() as [number, number][], 14).translate(x, 0, z));
    lista.push(...rastenie(x, 0.44, z, 1.0, 34, 3 + i));
    g.add(senkaKvadrat(x, z, 0.72, 0.72));
  });
  const lm = new THREE.Mesh(slei(lista), m.lista);
  lm.castShadow = false;
  g.add(new THREE.Mesh(slei(sak), m.saksiya), new THREE.Mesh(slei(prast), m.prast), lm);

  // пейка и картина на лявата стена
  const bz = z0 + 3.2;
  const bx = x0 + 0.34;
  const sed = mesti(vazglavnica(0.46, 0.1, 1.7, 0.035, { nx: 4, ny: 1, nz: 8, izd: 0.012 }), bx, 0.42, bz);
  g.add(new THREE.Mesh(sed, m.stolTap));
  g.add(new THREE.Mesh(slei([kutiya(0.44, 0.03, 1.66, bx, 0.355, bz), ...[-1, 1].flatMap((s) => [kutiya(0.025, 0.34, 0.025, bx - 0.19, 0.17, bz + s * 0.74), kutiya(0.025, 0.34, 0.025, bx + 0.19, 0.17, bz + s * 0.74)])]), m.stolMet));
  g.add(senkaKvadrat(bx, bz, 0.8, 2.05));
  const kart = new THREE.PlaneGeometry(1.5, 0.95);
  kart.rotateY(Math.PI / 2);
  kart.translate(x0 + 0.032, 1.72, bz);
  g.add(new THREE.Mesh(kart, m.kartina), new THREE.Mesh(kutiya(0.03, 1.01, 1.56, x0 + 0.015, 1.72, bz), m.stolMet));

  // двукрилата врата: табли, пълна дължина дръжки, панти
  const krilo = (strana: -1 | 1) => {
    const k = new THREE.Group();
    k.position.set(strana < 0 ? vx0 : vx1, 0, z0 - 0.03);
    const w = (vx1 - vx0) / 2 - 0.004;
    const s = -strana;
    const h = vh - 0.012;
    k.add(new THREE.Mesh(svetUV(kutiya(w, h, 0.044, (s * w) / 2, h / 2 + 0.006, 0)), m.vrata));
    // релефните табли от двете страни
    for (const lice of [1, -1]) {
      const r = new Relef();
      const a = 0.1;
      const M = lice > 0 ? new THREE.Matrix4().setPosition((s * w) / 2 - w / 2, 0, 0.022) : new THREE.Matrix4().makeRotationY(Math.PI).setPosition((s * w) / 2 + w / 2, 0, -0.022);
      r.plocha(a, w - a, 0.22, 0.98, -0.001, 0.011, { fas: 0.008, ou: 0.3, k: 1.05 });
      r.plocha(a, w - a, 1.12, h - 0.14, -0.001, 0.011, { fas: 0.008, ou: 0.9, k: 1.05 });
      k.add(new THREE.Mesh(r.gotovo(M), m.tabla));
    }
    const px = s * (w - 0.075);
    const dr: THREE.BufferGeometry[] = [];
    for (const z of [0.065, -0.065]) dr.push(cilindar(0.012, 0.6, px, 1.08, z, 12), ...[0.84, 1.32].map((y) => kutiya(0.014, 0.014, 0.045, px, y, z * 0.66)));
    for (const y of [0.25, 1.15, 2.05]) dr.push(cilindar(0.012, 0.1, 0, y, 0.026, 8));
    k.add(new THREE.Mesh(slei(dr), m.stomana));
    g.add(k);
    return k;
  };
  return { grupa: g, krilaL: krilo(-1), krilaD: krilo(1) };
}
