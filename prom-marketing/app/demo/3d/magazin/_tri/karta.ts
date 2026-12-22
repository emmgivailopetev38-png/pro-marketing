/* Картата: макет на примерен град. Златната лента е маршрутът на доставката, бусът го минава
   веднъж и спира пред магазина, после картината застива. */

import * as THREE from "three";
import { OBEKTI } from "../danni";
import { vlachene } from "../tri";
import { Dvigatel, osvobodiObekt, sreda } from "./dvigatel";
import { Kup, mesti, oblo } from "./formi";
import { kvartali, MARSHRUT, most, MOSTOVE, POL, R, rekaZ, susha, TLO } from "./grad";
import { rng } from "./karti";
import { Materiali } from "./materiali";
import { bus, darvo, karfitsa, SGRADI } from "./miniaturi";
import { kato, platno, shriftove, tabela } from "./nadpisi";

const PAT = 7.5; // секунди за целия маршрут
const VALNA = 1.7;
const VALNI = 4;

export function napraviKarta(el: HTMLElement, greshka: () => void) {
  let ugal = 0.5;
  let celUgal = 0.2;
  let mina = 0;
  const grupa = new THREE.Group();
  const kola = new THREE.Group();
  const pulsove: THREE.Mesh[] = [];
  const tabeli: ReturnType<typeof tabela>[] = [];
  const patat = krivaNaPatya();
  const doto = new THREE.Vector3();

  const d = new Dvigatel(el, {
    greshka,
    fov: 26,
    ekspozicia: 1.7,
    radiusAO: 0.16,
    kadar: (dt) => {
      const varti = Math.abs(celUgal - ugal) > 0.0008;
      ugal = varti ? ugal + (celUgal - ugal) * (1 - Math.exp(-dt * 5)) : celUgal;
      grupa.rotation.y = ugal;
      const karam = mina < PAT;
      mina += dt;
      if (karam) {
        const t = THREE.MathUtils.smoothstep(Math.min(1, mina / PAT), 0, 1) * 0.965;
        patat.getPointAt(t, kola.position);
        patat.getPointAt(Math.min(1, t + 0.012), doto);
        kola.rotation.y = Math.atan2(doto.x - kola.position.x, doto.z - kola.position.z);
        kola.position.y = 0.03;
      }
      const pulsira = mina < VALNI * VALNA;
      const f = pulsira ? (mina / VALNA) % 1 : 0.4;
      for (const p of pulsove) {
        p.scale.setScalar(1 + f * 1.8);
        (p.material as THREE.MeshBasicMaterial).opacity = pulsira ? 0.9 * (1 - f) : 0.55;
      }
      if (varti || karam) d.senki();
      return varti || karam || pulsira;
    },
    razmer: (w, h, telefon) => {
      const raz = Math.max(23.4, 24 / (w / h));
      d.kam.position.set(0, raz * 0.83, raz * 0.56);
      d.kam.lookAt(0, 0, 0.9);
      const naPx = (2 * Math.tan((13 * Math.PI) / 180) * raz) / h;
      for (const q of tabeli) {
        const v = naPx * (telefon ? 21 : 28);
        q.s.scale.set(v * q.a, v, 1);
      }
    },
  });
  const { scena, telefon } = d;
  const m = new Materiali(telefon);
  scena.background = new THREE.Color("#24161c");
  scena.environment = sreda(
    d.r,
    [
      { x: -5, y: 6, z: -3, w: 6, h: 3, sila: 6, cvyat: "#fff0da" },
      { x: 6, y: 4, z: 3, w: 2, h: 6, sila: 2, cvyat: "#ffe4d6" },
    ],
    "#3a2b2e",
  );
  scena.environmentIntensity = 0.55;
  scena.add(new THREE.HemisphereLight("#fff2e0", "#3a2a2c", 0.4));
  d.slance("#ffe9cc", 4.4, [-6.5, 7, -3], [0, 0, 0], 12.5, 11.5, telefon ? [1024, 1024] : [2048, 2048]);
  scena.add(grupa);

  osnova();
  const sem = shriftove(el).etiket;
  obekti();
  plocha();

  function osnova() {
    const k = new Kup();
    // дървен диск с месингов обръч
    const disk = (r1: number, h: number, y: number) => mesti(new THREE.CylinderGeometry(r1, r1, h, 128), 0, y, 0);
    k.dobavi("daska", disk(R + 0.2, 0.24, -TLO - 0.17));
    const obr = new THREE.TorusGeometry(R + 0.035, 0.045, 10, 160);
    obr.rotateX(Math.PI / 2);
    k.dobavi("zlato", mesti(obr, 0, -0.045, 0));
    k.dobavi("ulitsa", ...susha());
    for (const x of MOSTOVE) most(k, x);
    // местата на обектите са отстрани на улицата, лицето им е към нея
    const zaeto: [number, number, number][] = OBEKTI.map((o) => [o.x + STRANA[o.id][0], o.z + STRANA[o.id][1], 0.33]);
    const darveta = kvartali(k, zaeto);
    for (const o of OBEKTI) {
      const [dx, dz] = STRANA[o.id];
      k.dobavi("svetlo", mesti(oblo(0.72, 0.022, 0.52, 0.004), o.x + dx, 0.011, o.z + dz));
      SGRADI[o.id](k, o.x + dx, 0.022, o.z + dz);
    }
    grupa.add(k.grupa(m, ["ulitsa"]));

    // вода: тъмна смола във вкопаното корито
    const voda = new THREE.Mesh(new THREE.CircleGeometry(R - 0.01, 96), new THREE.MeshPhysicalMaterial({ color: "#1f4a5e", roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.06 }));
    voda.rotation.x = -Math.PI / 2;
    voda.position.y = -0.045;
    voda.receiveShadow = true;
    grupa.add(voda);

    const im = new THREE.InstancedMesh(darvo(), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.92 }), darveta.length);
    const o3 = new THREE.Object3D();
    const c = new THREE.Color();
    const r = rng(5);
    darveta.forEach(([x, y, z, s], i) => {
      o3.position.set(x, y, z);
      o3.rotation.y = r() * 6;
      o3.scale.setScalar(s);
      o3.updateMatrix();
      im.setMatrixAt(i, o3.matrix);
      im.setColorAt(i, c.setRGB(0.13 + r() * 0.1, 0.17 + r() * 0.06, 0.06 + r() * 0.03));
    });
    im.castShadow = im.receiveShadow = true;
    grupa.add(im);

    const tseva = patat.getSpacedPoints(300);
    const lenta = lentaPo(tseva, 0.066);
    const l = new THREE.Mesh(lenta, new THREE.MeshStandardMaterial({ color: "#f0b321", metalness: 0.45, roughness: 0.4, side: THREE.DoubleSide }));
    l.receiveShadow = true;
    grupa.add(l);

    const kb = new Kup();
    bus(kb);
    kola.add(kb.grupa(m));
    kola.scale.setScalar(1.35);
    grupa.add(kola);
  }

  function obekti() {
    const k = new Kup();
    for (const o of OBEKTI) {
      karfitsa(k, o.x, 0.02, o.z);
      const t = tabela(o.ime, true, sem);
      t.s.position.set(o.x, 1.16, o.z);
      tabeli.push(t);
      const pr = new THREE.Mesh(new THREE.RingGeometry(0.14, 0.185, 48), new THREE.MeshBasicMaterial({ color: "#d3262d", transparent: true, side: THREE.DoubleSide, depthWrite: false }));
      pr.rotation.x = -Math.PI / 2;
      pr.position.set(o.x, 0.045, o.z);
      pr.userData.bezAO = true;
      pulsove.push(pr);
      grupa.add(t.s, pr);
    }
    grupa.add(k.grupa(m));
  }

  /** Масата и месинговата табелка пред макета; тя не се върти с града. */
  function plocha() {
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: "#3a232a", roughness: 0.95 }));
    pl.rotation.x = -Math.PI / 2;
    pl.position.y = -TLO - 0.29;
    pl.receiveShadow = true;
    scena.add(pl);
    const { c, g } = platno(640, 128);
    g.fillStyle = "#d8b26c";
    g.fillRect(0, 0, 640, 128);
    g.strokeStyle = "#6d4c1f";
    g.lineWidth = 3;
    g.strokeRect(12, 12, 616, 104);
    g.fillStyle = "#3d280f";
    g.font = `700 66px ${sem}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("Примерен град", 320, 67);
    const mes = m.vzemi("zlato");
    const t = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.54, 0.05), [mes, mes, mes, mes, new THREE.MeshStandardMaterial({ map: kato(c), metalness: 0.35, roughness: 0.45 }), mes]);
    t.position.set(0, -0.16, R + 0.62);
    t.rotation.x = -0.95;
    t.castShadow = t.receiveShadow = true;
    scena.add(t);
  }

  const spri = vlachene(
    d.r.domElement,
    (dx) => {
      celUgal = THREE.MathUtils.clamp(celUgal + dx * 0.008, -1.2, 1.2);
      d.pusni();
    },
    () => {},
  );
  d.start();
  return {
    osvobodi: () => {
      spri();
      osvobodiObekt(grupa);
      d.osvobodi();
    },
  };
}

/** Накъде от улицата стои сградата на обекта. */
const STRANA: Record<string, [number, number]> = { o1: [-0.55, -0.02], o2: [0, -0.42], o3: [0.56, 0.05] };

/** Маршрутът по улиците със заоблени завои. */
function krivaNaPatya() {
  const p = new THREE.CurvePath<THREE.Vector3>();
  const t = MARSHRUT.map(([x, z]) => new THREE.Vector3(x, 0, z));
  const r = 0.16;
  let ot = t[0];
  for (let i = 1; i < t.length; i++) {
    if (i === t.length - 1) {
      p.add(new THREE.LineCurve3(ot, t[i]));
      break;
    }
    const a = t[i].clone().add(t[i - 1].clone().sub(t[i]).setLength(r));
    const b = t[i].clone().add(t[i + 1].clone().sub(t[i]).setLength(r));
    p.add(new THREE.LineCurve3(ot, a));
    p.add(new THREE.QuadraticBezierCurve3(a, t[i], b));
    ot = b;
  }
  return p;
}

function lentaPo(t: THREE.Vector3[], pol: number) {
  const pos: number[] = [];
  const idx: number[] = [];
  t.forEach((p, i) => {
    const a = t[Math.max(0, i - 1)];
    const b = t[Math.min(t.length - 1, i + 1)];
    const l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    const nx = (-(b.z - a.z) / l) * pol;
    const nz = ((b.x - a.x) / l) * pol;
    // над моста лентата се качва върху плота
    const y = 0.012 + 0.014 * (1 - THREE.MathUtils.smoothstep(Math.abs(p.z - rekaZ(p.x)), POL + 0.1, POL + 0.2));
    pos.push(p.x - nx, y, p.z - nz, p.x + nx, y, p.z + nz);
    if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
