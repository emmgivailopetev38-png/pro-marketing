/* Картата: дървен макет на пътя Видин – София. Пътят е златна лента, реката е смола,
   нашите места са с миниатюрна сграда или каравана и червена карфица. */

import * as THREE from "three";
import { PAT } from "../karta-tochki";
import { vlachene } from "../tri";
import { Dvigatel, sreda } from "./dvigatel";
import { Kup, mesti, oblo } from "./formi";
import { rng } from "./karti";
import { buk, Materiali } from "./materiali";
import { bor, karavana, karfitsa, kashta } from "./miniaturi";
import { shriftove, tabela } from "./nadpisi";
import { DALG, doLiniya, lenta, PATYAT, poz, REKA, relef, SHIR, SLOI, sloeve } from "./teren";

const VALNI = 3;
const VALNA = 1.8; // секунди

export function napraviKarta(el: HTMLElement, greshka: () => void) {
  let ugal = 0.42;
  let celUgal = 0.0;
  let mina = 0;
  const grupa = new THREE.Group();
  const pulsove: THREE.Mesh[] = [];
  const tabeli: ReturnType<typeof tabela>[] = [];

  const d = new Dvigatel(el, {
    greshka,
    fov: 26,
    ekspozicia: 1.8,
    radiusAO: 0.22,
    kadar: (dt) => {
      const varti = Math.abs(celUgal - ugal) > 0.0008;
      ugal = varti ? ugal + (celUgal - ugal) * (1 - Math.exp(-dt * 5)) : celUgal;
      grupa.rotation.y = ugal;
      // три вълни около нашите места, после картата застива и рисуването спира
      const pulsira = mina < VALNI * VALNA;
      mina += dt;
      const f = pulsira ? (mina / VALNA) % 1 : 0.35;
      for (const p of pulsove) {
        p.scale.setScalar(1 + f * 1.9);
        (p.material as THREE.MeshBasicMaterial).opacity = pulsira ? 0.85 * (1 - f) : 0.5;
      }
      if (varti) d.senki();
      return varti || pulsira;
    },
    razmer: (w, h, telefon) => {
      const raz = Math.max(20.2, 18.2 / (w / h));
      d.kam.position.set(0, raz * 0.79, raz * 0.61);
      d.kam.lookAt(0, 0, 0.62);
      // надписите пазят размера си в пиксели и на телефон
      const naPx = (2 * Math.tan((13 * Math.PI) / 180) * raz) / h;
      for (const q of tabeli) {
        const v = naPx * (q.nash ? (telefon ? 23 : 31) : telefon ? 15.5 : 21);
        q.s.scale.set(v * q.a, v, 1);
      }
    },
  });
  const { scena, telefon } = d;
  const m = new Materiali(telefon);
  scena.background = new THREE.Color("#241722");
  scena.environment = sreda(
    d.r,
    [
      { x: -5, y: 6, z: -3, w: 6, h: 3, sila: 6, cvyat: "#fff0da" },
      { x: 6, y: 4, z: 3, w: 2, h: 6, sila: 2, cvyat: "#e6ddff" },
    ],
    "#3a2c33",
  );
  scena.environmentIntensity = 0.55;
  scena.add(new THREE.HemisphereLight("#fff2e0", "#3a2a30", 0.4));
  // ниска странична светлина: всеки слой хвърля сянка върху долния
  d.slance("#ffe9cc", 4.4, [-7, 7.2, -4], [0, 0, 0], 13, 11, telefon ? [1024, 1024] : [2048, 2048]);
  scena.add(grupa);

  const vis = relef();
  const dno = (x: number, z: number) => Math.max(0, Math.min(11, Math.floor(vis(x, z)))) * SLOI;
  /** Най-високото под кръг с радиус r: за да не потъва нищо в съседното стъпало. */
  const varhu = (x: number, z: number, r: number) => {
    let y = dno(x, z);
    for (let i = 0; i < 8; i++) y = Math.max(y, dno(x + Math.cos((i * Math.PI) / 4) * r, z + Math.sin((i * Math.PI) / 4) * r));
    return y;
  };
  plocha();
  patat();
  mesta(shriftove(el).etiket);
  gora();

  function dobavi(g: THREE.BufferGeometry, mat: THREE.Material, hvarlya = true) {
    const x = new THREE.Mesh(g, mat);
    x.castShadow = hvarlya;
    x.receiveShadow = true;
    grupa.add(x);
  }

  function plocha() {
    const s = sloeve(vis, telefon ? 15 : 22);
    const dar = new THREE.MeshStandardMaterial({ ...buk(telefon ? 256 : 512, 5, [0.8, 0.63, 0.44]), roughness: 1, vertexColors: true });
    dobavi(s.gore, dar);
    // лазерният срез на ръба е по-тъмен
    dobavi(s.bord, new THREE.MeshStandardMaterial({ color: "#8a5a35", roughness: 0.75, side: THREE.DoubleSide }));
    const osn = oblo(SHIR, 0.1, DALG, 0.01, "z");
    osn.setAttribute("color", new THREE.BufferAttribute(new Float32Array(osn.attributes.position.count * 3).fill(0.74), 3));
    dobavi(mesti(osn, 0, -0.05, 0), dar);
    dobavi(mesti(oblo(SHIR + 0.36, 0.2, DALG + 0.36, 0.04, "z"), 0, -0.17, 0), m.vzemi("daska"));
    const k = new Kup();
    for (const [w, dd, x, z] of [[SHIR + 0.06, 0.03, 0, DALG / 2 + 0.015], [SHIR + 0.06, 0.03, 0, -DALG / 2 - 0.015], [0.03, DALG, SHIR / 2 + 0.015, 0], [0.03, DALG, -SHIR / 2 - 0.015, 0]]) k.dobavi("zlato", mesti(oblo(w, 0.05, dd, 0.006), x, -0.05, z));
    grupa.add(k.grupa(m));
    // реката: тъмна смола, малко под първия слой
    const kr = new THREE.CatmullRomCurve3(REKA.map((p) => new THREE.Vector3(p.x, 0.012, p.y)), false, "centripetal");
    dobavi(lenta(kr.getSpacedPoints(160), 0.11, 0), new THREE.MeshPhysicalMaterial({ color: "#23485c", roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05, side: THREE.DoubleSide }), false);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: "#2a1c2e", roughness: 0.95 }));
    pl.rotation.x = -Math.PI / 2;
    pl.position.y = -0.27;
    pl.receiveShadow = true;
    scena.add(pl);
  }

  function patat() {
    const t = new THREE.CatmullRomCurve3(PATYAT.map((p) => new THREE.Vector3(p.x, 0, p.y)), false, "centripetal").getSpacedPoints(260);
    const min = t.map((p) => varhu(p.x, p.z, 0.07));
    // пътят се изкачва плавно, но никога не влиза под дървото
    let y = min.slice();
    for (let k = 0; k < 14; k++) y = y.map((q, i) => Math.max(min[i], ((y[i - 1] ?? q) + q * 2 + (y[i + 1] ?? q)) / 4));
    t.forEach((p, i) => (p.y = y[i]));
    dobavi(lenta(t, 0.062, 0.03), new THREE.MeshStandardMaterial({ color: "#e0a92f", metalness: 0.65, roughness: 0.38, side: THREE.DoubleSide }));
  }

  function mesta(sem: string) {
    const k = new Kup();
    for (const p of PAT) {
      const q = poz(p.lat, p.lng);
      const y = varhu(q.x, q.y, 0.12) + 0.02;
      const t = tabela(p.ime, !!p.nash, sem);
      tabeli.push(t);
      grupa.add(t.s);
      if (!p.nash) {
        k.dobavi("cherna", mesti(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 20), q.x, y + 0.03, q.y));
        k.dobavi("penka", mesti(new THREE.CylinderGeometry(0.045, 0.045, 0.056, 18), q.x, y + 0.03, q.y));
        // Берковица е отляво, за да не застъпва Благово
        const na = p.ime === "Берковица" ? -1 : 1;
        t.s.center.set(na < 0 ? 1.08 : -0.08, 0.5);
        t.s.position.set(q.x + na * 0.09, y + 0.1, q.y);
        continue;
      }
      // двете съседни места гледат в различни посоки, за да не се закриват
      const na = p.nash === "magazin" ? -1 : 1;
      const px = q.x + na * 0.46;
      const pz = q.y + (p.nash === "blagovo" ? 0.16 : 0);
      const py = varhu(px, pz, 0.27);
      const pod = Math.max(0, dno(px, pz) - SLOI * 3);
      karfitsa(k, q.x, y, q.y);
      k.dobavi("buk", mesti(new THREE.CylinderGeometry(0.28, 0.28, py - pod + 0.02, 32), px, (py + pod) / 2 + 0.01, pz));
      (p.nash === "magazin" ? kashta : karavana)(k, px, py + 0.02, pz);
      const pr = new THREE.Mesh(new THREE.RingGeometry(0.13, 0.17, 48), new THREE.MeshBasicMaterial({ color: "#c4242b", transparent: true, side: THREE.DoubleSide, depthWrite: false }));
      pr.rotation.x = -Math.PI / 2;
      pr.position.set(q.x, y + 0.035, q.y);
      pr.userData.bezAO = true;
      pulsove.push(pr);
      grupa.add(pr);
      t.s.center.set(na < 0 ? 1 : 0, 0.5);
      t.s.position.set(px + na * 0.34, py + 0.16, pz);
    }
    grupa.add(k.grupa(m));
  }

  /** Борове по склоновете: само на равното на слоя, настрани от пътя и от надписите. */
  function gora() {
    const r = rng(8);
    const m4: THREE.Matrix4[] = [];
    const o = new THREE.Object3D();
    for (let i = 0; i < 9000 && m4.length < (telefon ? 420 : 760); i++) {
      const x = (r() - 0.5) * (SHIR - 0.3);
      const z = (r() - 0.5) * (DALG - 0.3);
      const f = vis(x, z);
      if (f < 3.2 || f > 8.4 || r() > 0.5 + Math.sin(x * 3) * Math.cos(z * 2.6) * 0.5) continue;
      const y = dno(x, z);
      if (varhu(x, z, 0.06) !== y || dno(x + 0.06, z) !== y || dno(x, z + 0.06) !== y) continue;
      if (doLiniya(x, z, PATYAT) < 0.24 || PATYAT.some((p) => Math.abs(p.y - z) < 0.3 && x - p.x > -0.75 && x - p.x < 1.15)) continue;
      o.position.set(x, y, z);
      o.rotation.y = r() * 6;
      o.scale.setScalar(0.75 + r() * 0.75);
      o.updateMatrix();
      m4.push(o.matrix.clone());
    }
    const im = new THREE.InstancedMesh(bor(), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.9 }), m4.length);
    const c = new THREE.Color();
    m4.forEach((q, i) => {
      im.setMatrixAt(i, q);
      im.setColorAt(i, c.setRGB(0.055 + r() * 0.03, 0.12 + r() * 0.05, 0.06 + r() * 0.02));
    });
    im.castShadow = im.receiveShadow = true;
    grupa.add(im);
  }

  const spri = vlachene(
    d.r.domElement,
    (dx) => {
      celUgal = THREE.MathUtils.clamp(celUgal + dx * 0.006, -1.1, 1.1);
      d.pusni();
    },
    () => {},
  );
  d.start();
  return {
    osvobodi: () => {
      spri();
      d.osvobodi();
    },
  };
}
