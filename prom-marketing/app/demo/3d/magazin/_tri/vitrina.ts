/* Хладилната витрина: инокс, дървени дъски, стъкло, топла LED лента и колбасите на релсата. */

import * as THREE from "three";
import { evro, type Produkt } from "../danni";
import { vlachene } from "../tri";
import { Dvigatel, sreda } from "./dvigatel";
import { cherva, kanap, Kup, mesti, oblo, uvMetri } from "./formi";
import { rng } from "./karti";
import { Materiali } from "./materiali";
import { cenorazpis, etiket, shriftove } from "./nadpisi";
import { magdanoz, produkt, TAVI } from "./produkti";

export const STAPKA = 1.06;
const PREDEN = { y: 0.34, z: 0.22 };
const ZADEN = { y: 0.92, z: -0.52 };
const STENA = -0.9;
const RELSA = 1.98;

type Myasto = { g: THREE.Group; id: string; baza: THREE.Vector3; cel: number; tek: number };

export function napraviVitrina(el: HTMLElement, izbor: Produkt[], izberi: (id: string) => void, greshka: () => void, gotovo?: () => void) {
  const naRed = Math.ceil(izbor.length / 2);
  // на широк екран продуктите се разреждат, за да е пълен целият рафт
  const stapka = THREE.MathUtils.clamp(((2.03 * el.clientWidth) / Math.max(1, el.clientHeight) - 1) / Math.max(1, naRed - 1), STAPKA, 1.4);
  const L = naRed * stapka + 0.3;
  const LK = L + 5; // тялото продължава извън кадъра и в двата края
  const mesta: Myasto[] = [];
  let min = 0;
  let max = 0;
  let celX = 0;
  let x = 0;
  let parvo = true;
  const kam = { y: 1.78, z: 4.7, gleda: 0.93, fov: 27.5 };

  const d = new Dvigatel(el, {
    greshka,
    fov: kam.fov,
    ekspozicia: 1.42,
    radiusAO: 0.16,
    kadar: (dt) => {
      const k = 1 - Math.exp(-dt * 7);
      let oshte = Math.abs(celX - x) > 0.0015;
      x = oshte ? x + (celX - x) * k : celX;
      let syanka = false;
      for (const m of mesta) {
        if (Math.abs(m.cel - m.tek) < 0.003) {
          if (m.tek === m.cel) continue;
          m.tek = m.cel;
        } else m.tek += (m.cel - m.tek) * Math.min(1, k * 1.4);
        oshte = syanka = true;
        m.g.position.set(m.baza.x, m.baza.y + m.tek * 0.16, m.baza.z + m.tek * 0.34);
        m.g.rotation.x = m.tek * 0.16;
        m.g.scale.setScalar(1 + m.tek * 0.12);
      }
      if (syanka) d.senki();
      d.kam.position.set(x, kam.y, kam.z);
      d.kam.lookAt(x, kam.gleda, -0.2);
      if (gotovo) requestAnimationFrame(gotovo);
      gotovo = undefined;
      return oshte;
    },
    razmer: (w, h) => {
      const c = d.kam;
      // цялата витрина се събира по височина: от канта долу до релсата горе
      const pol = Math.tan((c.fov * Math.PI) / 360) * kam.z * (w / h);
      max = Math.max(0, L / 2 - pol * 0.94);
      min = -max;
      if (parvo) x = celX = min;
      else celX = THREE.MathUtils.clamp(celX, min, max);
      parvo = false;
    },
  });
  const { scena, telefon } = d;
  const m = new Materiali(telefon);
  scena.background = new THREE.Color("#1a1110");
  scena.environment = sreda(d.r, [
    { x: 0, y: 4.6, z: 1, w: 12, h: 1.2, sila: 9, cvyat: "#ffe2b8" },
    { x: -6, y: 1.5, z: 3, w: 3, h: 5, sila: 3, cvyat: "#fff3e2" },
    { x: 6, y: 2, z: 4, w: 1.4, h: 5, sila: 2.2, cvyat: "#dfe8ff" },
    { x: 0, y: 0.6, z: 6, w: 12, h: 1.6, sila: 0.9, cvyat: "#ffe9cf" },
  ], "#4a3a33");
  scena.environmentIntensity = 0.62;
  scena.add(new THREE.HemisphereLight("#fff0dc", "#4a3226", 0.3));
  d.slance("#ffe6c4", 4.2, [-0.9, 5.2, 3], [0, 0.6, -0.2], LK, 5.2, telefon ? [1024, 512] : [4096, 1024]);

  tyalo();
  zakacheni();
  const f = shriftove(el);
  m.vzemi("etiket").map = etiket(f.etiket);
  const NAKLON = 0.24; // плоските тави са повдигнати отзад, да се вижда какво има в тях
  const kart = new THREE.BoxGeometry(0.9, 0.31, 0.008);
  const karton = new THREE.MeshStandardMaterial({ color: "#efe3c8", roughness: 0.8 });
  izbor.forEach((p, i) => {
    const red = i < naRed ? 0 : 1;
    const q = red ? ZADEN : PREDEN;
    const g = new THREE.Group();
    const stoka = produkt(p.id).grupa(m);
    if (TAVI.has(p.id)) {
      stoka.rotation.x = NAKLON;
      stoka.position.y = 0.055;
    }
    g.add(stoka);
    const cena = p.ed === "kg" ? `${evro(p.cena)}/кг` : evro(p.cena);
    const lice = new THREE.MeshStandardMaterial({ map: cenorazpis(p.ime, cena, f), roughness: 0.6 });
    const c = new THREE.Mesh(kart, [karton, karton, karton, karton, lice, karton]);
    c.position.set(0, -0.185, 0.35);
    c.rotation.x = -0.2;
    c.castShadow = c.receiveShadow = true;
    g.add(c);
    const baza = new THREE.Vector3(((red ? i - naRed : i) - (naRed - 1) / 2) * stapka, q.y, q.z);
    g.position.copy(baza);
    scena.add(g);
    mesta.push({ g, id: p.id, baza, cel: 0, tek: 0 });
  });

  function tyalo() {
    const k = new Kup();
    const kut = (w: number, h: number, dd: number, y: number, z: number, r = 0.012) => mesti(oblo(w, h, dd, r), 0, y, z);
    // двете стъпала с прегънат преден ръб
    k.dobavi("inoks", kut(LK, 0.03, 0.62, PREDEN.y - 0.015, 0.22), kut(LK, 0.03, 0.66, ZADEN.y - 0.015, -0.55));
    k.dobavi("inoks", kut(LK, 0.34, 0.02, PREDEN.y - 0.18, 0.53), kut(LK, 0.58, 0.02, ZADEN.y - 0.3, -0.21));
    // релсите за ценоразписите
    k.dobavi("zlato", kut(LK, 0.016, 0.05, 0.012, 0.6, 0.006), kut(LK, 0.016, 0.05, ZADEN.y - 0.345, -0.15, 0.006));
    k.dobavi("inoks", kut(LK, 0.05, 0.12, -0.03, 0.66, 0.02));
    k.dobavi("cherna", kut(LK, 0.6, 0.1, -0.36, 0.62));
    // горният профил, в който лежи лентата
    const stena = new THREE.PlaneGeometry(LK, 2.2);
    uvMetri(stena);
    const u = stena.attributes.uv;
    for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i), u.getX(i));
    k.dobavi("metro", mesti(stena, 0, 1.6, STENA));
    const rel = new THREE.CylinderGeometry(0.018, 0.018, LK, 12);
    rel.rotateZ(Math.PI / 2);
    k.dobavi("inoks", mesti(rel, 0, RELSA, -0.66));
    for (let i = -8; i <= 8; i++) {
      const s = new THREE.CylinderGeometry(0.011, 0.011, 0.25, 8);
      s.rotateX(Math.PI / 2);
      k.dobavi("inoks", mesti(s, i * 1.5 + 0.4, RELSA, -0.78), mesti(new THREE.CylinderGeometry(0.035, 0.035, 0.012, 16), i * 1.5 + 0.4, RELSA, STENA + 0.008, Math.PI / 2));
    }
    // зелени стръкове между дъските
    const r = rng(17);
    for (let i = 0; i <= naRed; i++) {
      const px = (i - naRed / 2) * stapka;
      magdanoz(k, px, PREDEN.y, 0.34, r, telefon ? 16 : 26, 1.05);
      if (i % 2) magdanoz(k, px, ZADEN.y, -0.36, r, 16, 0.95);
    }
    scena.add(k.grupa(m, ["cherna", "metro"]));
    const profilG = new THREE.Mesh(oblo(LK, 0.09, 0.3, 0.02), m.vzemi("inoks"));
    profilG.position.set(0, 2.3, 0.2);
    scena.add(profilG);

    const led = new THREE.Mesh(new THREE.BoxGeometry(LK, 0.012, 0.05), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.9, 2.5) }));
    led.position.set(0, 2.25, 0.2);
    led.userData.bezAO = true;
    scena.add(led);

    // предното стъкло: огънат лист, вижда се само по отблясъка и зеления ръб
    const profil: THREE.Vector2[] = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      profil.push(new THREE.Vector2(0.7 - Math.pow(t, 2.4) * 0.42, 0.02 + t * 2.24));
    }
    const pos: number[] = [];
    const idx: number[] = [];
    profil.forEach((p, i) => {
      pos.push(-LK / 2, p.y, p.x, LK / 2, p.y, p.x);
      if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const staklo = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: "#0a0f0d", roughness: 0.03, ior: 1.52, transparent: true, opacity: 0.045, envMapIntensity: 1.6, depthWrite: false, side: THREE.DoubleSide }));
    staklo.userData.bezAO = true;
    staklo.renderOrder = 5;
    scena.add(staklo);
    const rab = new THREE.MeshStandardMaterial({ color: "#7fae9a", roughness: 0.15, transparent: true, opacity: 0.5 });
    const shevove: THREE.BufferGeometry[] = [];
    for (let i = -3; i <= 3; i++) shevove.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(profil.map((p) => new THREE.Vector3((i * 3 + (naRed % 2) / 2) * stapka, p.y, p.x))), 20, 0.005, 5));
    for (const s of shevove) {
      const x = new THREE.Mesh(s, rab);
      x.userData.bezAO = true;
      scena.add(x);
    }
  }

  /** Релсата отзад: суджуци и луканки на канап, всеки с малко различен наклон. */
  function zakacheni() {
    const r = rng(29);
    const podk = new Kup();
    podk.dobavi("o:plesen", cherva([[-0.1, 0, 0], [-0.115, -0.2, 0.01], [-0.075, -0.4, 0.02], [0, -0.47, 0.02], [0.075, -0.4, 0.02], [0.115, -0.2, 0.01], [0.1, 0, 0]], 0.05, { seg: 36, str: 12, nerav: 0.07, kraj: [0.06, 0.06] }));
    podk.dobavi("kanap", kanap([[-0.1, 0, 0], [-0.03, 0.12, 0], [0, 0.17, -0.02], [0.03, 0.12, 0], [0.1, 0, 0]]));
    const prava = new Kup();
    prava.dobavi("o:lukanka", cherva([[0, 0, 0], [0.012, -0.24, 0], [-0.005, -0.52, 0.01]], 0.058, { seg: 26, str: 12, nerav: 0.06, seme: 4, kraj: [0.1, 0.1] }));
    prava.dobavi("kanap", kanap([[0, -0.02, 0], [0.012, 0.08, 0], [0, 0.17, -0.02], [-0.012, 0.08, 0], [0, -0.02, 0]]));
    const n = Math.round(LK / 0.29);
    const o = new THREE.Object3D();
    [podk, prava].forEach((k, vid) => {
      const mesta2: THREE.Matrix4[] = [];
      const r2 = rng(40 + vid);
      for (let i = 0; i < n; i++) {
        if ((Math.floor(i / 5) % 2 === 1 ? 1 : 0) !== vid) continue;
        o.position.set(-LK / 2 + i * 0.29 + (r2() - 0.5) * 0.05, RELSA - 0.17, -0.64 + (r2() - 0.5) * 0.03);
        o.rotation.set((r2() - 0.5) * 0.06, (vid ? 0 : 0.9) + (r2() - 0.5) * 0.7, (r2() - 0.5) * 0.07);
        o.scale.setScalar(0.92 + r2() * 0.16);
        o.updateMatrix();
        mesta2.push(o.matrix.clone());
      }
      const g = k.grupa(m);
      for (const c of [...g.children] as THREE.Mesh[]) {
        const im = new THREE.InstancedMesh(c.geometry, c.material, mesta2.length);
        mesta2.forEach((q, i) => im.setMatrixAt(i, q));
        im.castShadow = im.receiveShadow = true;
        im.frustumCulled = false;
        scena.add(im);
      }
    });
    void r;
  }

  const ray = new THREE.Raycaster();
  let chasovnik = 0;
  const spri = vlachene(
    d.r.domElement,
    (dx) => {
      // пръстът държи витрината: колкото се мести той, толкова и рафтът
      const naPx = (2 * Math.tan((d.kam.fov * Math.PI) / 360) * kam.z) / el.clientHeight;
      celX = THREE.MathUtils.clamp(celX - dx * naPx * 1.15, min, max);
      d.pusni();
    },
    (nx, ny) => {
      ray.setFromCamera(new THREE.Vector2(nx, ny), d.kam);
      const hit = ray.intersectObjects(mesta.map((k) => k.g), true)[0];
      const kade = hit && mesta.find((k) => k.g === hit.object.parent || k.g === hit.object.parent?.parent);
      if (!kade) return;
      for (const k of mesta) k.cel = k === kade ? 1 : 0;
      celX = THREE.MathUtils.clamp(kade.baza.x, min, max);
      d.pusni();
      window.clearTimeout(chasovnik);
      chasovnik = window.setTimeout(() => {
        izberi(kade.id);
        for (const k of mesta) k.cel = 0;
        d.pusni();
      }, 520);
    },
  );
  d.start();
  return {
    mesti: (q: number) => {
      celX = THREE.MathUtils.clamp(celX + q, min, max);
      d.pusni();
    },
    osvobodi: () => {
      window.clearTimeout(chasovnik);
      spri();
      d.osvobodi();
    },
  };
}
