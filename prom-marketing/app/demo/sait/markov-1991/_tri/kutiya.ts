/* Кутията-подарък: твърд картон в лилаво, златен кант, логото с топъл печат на капака, хартиена
   стърготина и истинските предмети от пакета вътре, всеки в своето гнездо с табелка. */

import * as THREE from "three";
import { grama, IMG, P } from "../danni";
import { PK, type Sastav } from "../sklad";
import { vlachene, zarediSnimka } from "../tri";
import { Dvigatel, osvobodiObekt, sreda } from "./dvigatel";
import { mesti, oblo } from "./formi";
import { karton, Materiali } from "./materiali";
import { rng } from "./karti";
import { etiket, kato, platno, shriftove } from "./nadpisi";
import { produkt } from "./produkti";

const W = 2.3;
const D = 1.62;
const H = 0.52;
const T = 0.036;
const OTVOREN = 1.86;
const lilavo: [number, number, number] = [0.235, 0.105, 0.32];

/** Вътрешната страна на капака: кремава хартия, златна рамка и логото. */
function kapakLice(logo: HTMLImageElement | null, vatre: boolean) {
  const { c, g } = platno(1024, 720);
  g.fillStyle = vatre ? "#eee3cd" : "#3b1b51";
  g.fillRect(0, 0, 1024, 720);
  g.strokeStyle = "#c69a4e";
  g.lineWidth = 7;
  g.strokeRect(44, 44, 936, 632);
  g.lineWidth = 2;
  g.strokeRect(58, 58, 908, 604);
  if (logo) {
    const w = 560;
    const h = (logo.height / logo.width) * w;
    g.drawImage(logo, (1024 - w) / 2, (720 - h) / 2, w, h);
  }
  return kato(c);
}

/** Табелката в гнездото: името и количеството. */
function tabelka(ime: string, kol: string, sem: string) {
  const { c, g } = platno(384, 150);
  g.fillStyle = "#f6ecd6";
  g.fillRect(0, 0, 384, 150);
  g.strokeStyle = "#c69a4e";
  g.lineWidth = 4;
  g.strokeRect(8, 8, 368, 134);
  g.textAlign = "center";
  g.fillStyle = "#2a171b";
  let px = 50;
  do g.font = `600 ${px}px ${sem}`;
  while (g.measureText(ime).width > 344 && (px -= 2) > 20);
  g.fillText(ime, 192, 68);
  g.fillStyle = "#5b2f74";
  g.font = `600 46px ${sem}`;
  g.fillText(kol, 192, 122);
  return kato(c);
}

const kolichestvo = (x: Sastav) => {
  const p = P[x.id];
  if (p.ed === "kg") return grama(x.kol);
  if (p.ed === "tarelka") return `${x.kol} ${x.kol === 1 ? "тарелка" : "тарелки"}`;
  return `${x.kol} бр.`;
};

export function napraviKutiya(el: HTMLElement, nachalen: string, greshka: () => void) {
  let cel = { kapak: 0, vatre: 0 };
  const tek = { kapak: 0, vatre: 0 };
  let ugal = -0.62;
  let celUgal = -0.4;
  let chaka: string | null = null;
  const grupa = new THREE.Group();
  const panta = new THREE.Group();
  let gnezda: { g: THREE.Group; y: number; z: number }[] = [];

  const kym = (a: number, b: number, k: number, prag: number) => (Math.abs(b - a) < prag ? b : a + (b - a) * k);
  const d = new Dvigatel(el, {
    greshka,
    fov: 27,
    ekspozicia: 1.35,
    radiusAO: 0.2,
    kadar: (dt) => {
      const pr = [tek.kapak, tek.vatre, ugal].join();
      tek.kapak = kym(tek.kapak, cel.kapak, 1 - Math.exp(-dt * 4.2), 0.002);
      tek.vatre = kym(tek.vatre, cel.vatre, 1 - Math.exp(-dt * 3.4), 0.002);
      ugal = kym(ugal, celUgal, 1 - Math.exp(-dt * 6), 0.001);
      panta.rotation.x = -tek.kapak * OTVOREN;
      gnezda.forEach((n) => {
        const p = THREE.MathUtils.clamp((tek.vatre - n.z) / (1 - n.z), 0, 1);
        n.g.position.y = n.y - 0.16 * (1 - p) * (1 - p);
      });
      grupa.rotation.y = ugal;
      if (chaka && tek.kapak < 0.02) {
        napalni(chaka);
        chaka = null;
        cel = { kapak: 1, vatre: 1 };
      }
      const mesti2 = pr !== [tek.kapak, tek.vatre, ugal].join() || !!chaka;
      if (mesti2) d.senki();
      return mesti2;
    },
    razmer: (w, h) => {
      // кутията с отворен капак винаги се събира цяла, с въздух около нея
      const a = w / h;
      const raz = Math.max(7.3, 8.6 / a);
      d.kam.position.set(0, raz * 0.66, raz * 0.76);
      d.kam.lookAt(0, 0.94, -0.2);
    },
  });
  const { scena, telefon } = d;
  const m = new Materiali(telefon);
  scena.background = new THREE.Color("#2a1a30");
  scena.environment = sreda(
    d.r,
    [
      { x: -4, y: 5, z: 2, w: 5, h: 3, sila: 6, cvyat: "#ffeed6" },
      { x: 5, y: 2.5, z: -1, w: 2, h: 5, sila: 3.5, cvyat: "#e8d9ff" },
      { x: 0, y: 1, z: 6, w: 8, h: 2, sila: 0.8, cvyat: "#ffe6cc" },
    ],
    "#3a2a34",
  );
  scena.environmentIntensity = 0.6;
  scena.add(new THREE.HemisphereLight("#ffeedd", "#3a2140", 0.35));
  d.slance("#ffe8cb", 4, [-2.6, 5, 3.2], [0.5, 0.2, -0.4], 7, 7, telefon ? [1024, 1024] : [2048, 2048]);

  // студиен фон: плот и стена без ръб между тях
  const profil: THREE.Vector2[] = [];
  for (let i = 0; i <= 20; i++) {
    const a = (i / 20) * (Math.PI / 2);
    profil.push(new THREE.Vector2(3 + Math.sin(a) * 2.2, 2.2 - Math.cos(a) * 2.2));
  }
  const tochki = [new THREE.Vector2(-5, 0), ...profil, new THREE.Vector2(5.2, 9)];
  const pos: number[] = [];
  const idx: number[] = [];
  tochki.forEach((p, i) => {
    pos.push(-14, p.y, -p.x, 14, p.y, -p.x);
    if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
  });
  const fg = new THREE.BufferGeometry();
  fg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  fg.setIndex(idx);
  fg.computeVertexNormals();
  // кръг светлина под кутията, към краищата студиото потъмнява
  const uv: number[] = [];
  for (let i = 0; i < pos.length; i += 3) uv.push(pos[i] / 9 + 0.5, (pos[i + 1] - pos[i + 2]) / 9 + 0.46);
  fg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  const { c: fc, g: f2 } = platno(256, 256);
  const gr = f2.createRadialGradient(128, 128, 20, 128, 128, 128);
  gr.addColorStop(0, "#5c4261");
  gr.addColorStop(0.45, "#3f2a46");
  gr.addColorStop(1, "#170e1a");
  f2.fillStyle = gr;
  f2.fillRect(0, 0, 256, 256);
  const fon = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: kato(fc), roughness: 0.92 }));
  fon.receiveShadow = true;
  scena.add(fon, grupa);

  const kart = new THREE.MeshStandardMaterial({ ...karton(telefon ? 192 : 256, lilavo), roughness: 1 });
  const vatr = new THREE.MeshStandardMaterial({ color: "#e9dcc2", roughness: 0.9 });
  const lice = new THREE.MeshStandardMaterial({ map: kapakLice(null, false), roughness: 0.55 });
  const vlice = new THREE.MeshStandardMaterial({ map: kapakLice(null, true), roughness: 0.7 });
  const zlato = m.vzemi("zlato");
  const sloji = (g: THREE.BufferGeometry, mm: THREE.Material, kade: THREE.Group = grupa) => {
    const x = new THREE.Mesh(g, mm);
    x.castShadow = x.receiveShadow = true;
    kade.add(x);
    return x;
  };
  tyalo();
  zarediSnimka(`${IMG}/logo.webp`)
    .then((l) => {
      for (const [mm, v] of [[lice, false], [vlice, true]] as const) {
        mm.map?.dispose();
        mm.map = kapakLice(l, v);
      }
      const e = m.vzemi("etiket");
      e.map?.dispose();
      e.map = etiket(l);
      e.needsUpdate = true;
      d.obnovi();
    })
    .catch(() => {});
  m.vzemi("etiket").map = etiket(null);

  function tyalo() {
    const kut = (w: number, h: number, dd: number, x: number, y: number, z: number) => mesti(oblo(w, h, dd, 0.011), x, y, z);
    for (const g of [kut(W, T, D, 0, T / 2, 0), kut(W, H, T, 0, H / 2, D / 2 - T / 2), kut(W, H, T, 0, H / 2, -D / 2 + T / 2), kut(T, H, D, W / 2 - T / 2, H / 2, 0), kut(T, H, D, -W / 2 + T / 2, H / 2, 0)]) sloji(g, kart);
    // вътрешната облицовка е кремава хартия, малко под ръба
    const o = T + 0.004;
    for (const g of [kut(W - o * 2, H - 0.03, 0.008, 0, H / 2, D / 2 - o), kut(W - o * 2, H - 0.03, 0.008, 0, H / 2, -D / 2 + o), kut(0.008, H - 0.03, D - o * 2, W / 2 - o, H / 2, 0), kut(0.008, H - 0.03, D - o * 2, -W / 2 + o, H / 2, 0)]) sloji(g, vatr);
    // златно фолио по долния ръб отвън
    for (const g of [kut(W + 0.004, 0.016, 0.006, 0, 0.09, D / 2), kut(0.006, 0.016, D + 0.004, W / 2, 0.09, 0), kut(0.006, 0.016, D + 0.004, -W / 2, 0.09, 0)]) sloji(g, zlato);

    panta.position.set(0, H + 0.002, -D / 2);
    grupa.add(panta);
    const KW = W + 0.07;
    const KD = D + 0.07;
    const zk = D / 2;
    sloji(kut(KW, T, KD, 0, 0.03 + T / 2, zk), kart, panta);
    const bh = 0.13;
    for (const g of [kut(KW, bh, T * 0.8, 0, 0.03 + T - bh / 2, zk + KD / 2 - T * 0.4), kut(T * 0.8, bh, KD, KW / 2 - T * 0.4, 0.03 + T - bh / 2, zk), kut(T * 0.8, bh, KD, -KW / 2 + T * 0.4, 0.03 + T - bh / 2, zk)]) sloji(g, kart, panta);
    const gore = new THREE.PlaneGeometry(KW - 0.03, KD - 0.03);
    sloji(mesti(gore, 0, 0.0315 + T, zk, -Math.PI / 2), lice, panta).castShadow = false;
    const dolu = new THREE.PlaneGeometry(KW - 0.09, KD - 0.09);
    // като се отвори, логото отвътре стои изправено към човека
    sloji(mesti(dolu, 0, 0.0285, zk, Math.PI / 2, 0, 0), vlice, panta).castShadow = false;

    // хартиената стърготина: тънки нагънати лентички
    const r = rng(77);
    const lenta = new THREE.PlaneGeometry(0.2, 0.017, 7, 1);
    const p = lenta.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / 0.2) * 9) * 0.018);
    lenta.computeVertexNormals();
    const n = telefon ? 900 : 1700;
    const im = new THREE.InstancedMesh(lenta, new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.95, side: THREE.DoubleSide }), n);
    const o3 = new THREE.Object3D();
    const cv = new THREE.Color();
    for (let i = 0; i < n; i++) {
      o3.position.set((r() - 0.5) * (W - 0.26), 0.245 + r() * 0.06, (r() - 0.5) * (D - 0.26));
      o3.rotation.set(-Math.PI / 2 + (r() - 0.5) * 1.5, (r() - 0.5) * 1.1, r() * Math.PI);
      o3.scale.setScalar(0.7 + r() * 0.7);
      o3.updateMatrix();
      im.setMatrixAt(i, o3.matrix);
      im.setColorAt(i, cv.setRGB(0.66, 0.5, 0.32).multiplyScalar(0.75 + r() * 0.5));
    }
    im.castShadow = im.receiveShadow = true;
    grupa.add(im);
    sloji(kut(W - 0.1, 0.02, D - 0.1, 0, 0.25, 0), vatr);
  }

  const sem = shriftove(el).etiket;
  function napalni(id: string) {
    for (const n of gnezda) {
      grupa.remove(n.g);
      const t = n.g.userData.tabela as THREE.Mesh;
      const tm = t.material as THREE.MeshStandardMaterial;
      n.g.remove(t);
      t.geometry.dispose();
      tm.map?.dispose();
      tm.dispose();
      n.g.traverse((x) => (x as THREE.Mesh).geometry?.dispose());
    }
    const s = PK[id].sastav;
    const red = s.length > 4 ? 3 : s.length > 3 ? 2 : s.length;
    const redove = Math.ceil(s.length / red);
    const sh = (W - 0.16) / red;
    const dl = (D - 0.14) / redove;
    const mas = Math.min((sh - 0.05) / 0.94, (dl - 0.19) / 0.5, 1);
    gnezda = s.map((x, i) => {
      const rr = Math.floor(i / red);
      const naTozi = Math.min(red, s.length - rr * red);
      const g = new THREE.Group();
      const stoka = produkt(x.id, P[x.id].ed === "br" ? x.kol : 3).grupa(m);
      stoka.scale.setScalar(mas);
      stoka.position.z = -0.07;
      stoka.rotation.x = 0.12;
      g.add(stoka);
      const t = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.2, 0.006), new THREE.MeshStandardMaterial({ map: tabelka(P[x.id].ime.replace(/ \(.*\)/, ""), kolichestvo(x), sem), roughness: 0.75 }));
      t.position.set(0, 0.085, 0.25 * mas + 0.02);
      t.rotation.x = -0.6;
      t.castShadow = t.receiveShadow = true;
      g.add(t);
      g.userData.tabela = t;
      const y = 0.345;
      g.position.set(((i % red) - (naTozi - 1) / 2) * sh, y, (rr - (redove - 1) / 2) * dl - 0.05);
      grupa.add(g);
      return { g, y, z: i * 0.07 };
    });
  }
  napalni(nachalen);

  const spri = vlachene(
    d.r.domElement,
    (dx) => {
      celUgal = THREE.MathUtils.clamp(celUgal + dx * 0.008, -1.1, 1.1);
      d.pusni();
    },
    () => {},
  );
  d.start();
  const otvori = window.setTimeout(() => {
    cel = { kapak: 1, vatre: 1 };
    d.pusni();
  }, 350);
  return {
    smeni: (id: string) => {
      chaka = id;
      cel = { kapak: 0, vatre: 0 };
      d.pusni();
    },
    osvobodi: () => {
      window.clearTimeout(otvori);
      spri();
      osvobodiObekt(grupa);
      d.osvobodi();
    },
  };
}
