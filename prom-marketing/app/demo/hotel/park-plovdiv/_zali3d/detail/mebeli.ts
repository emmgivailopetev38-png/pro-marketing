/* Столове, маси и дребното по масите с InstancedMesh: една рисувачка на част, независимо от броя.
   Появяване/изчезване — мащаб от 0 за ~250 ms. Всяко място е с няколко мм и градуса разлика. */

import * as THREE from "three";
import { oborudvane, podredi, vidimiMesta, type Masa } from "../podredbi";
import { rng } from "../teksturi";
import { ZALI, type PodredbaKey, type ZalaKey } from "../tipove";
import type { Kach } from "./forma";
import type { MatD } from "./mat";
import { naMqsto } from "./predmeti";
import { masa, stol } from "./stolove";

const TRAENE = 0.25;

interface Slot {
  x: number;
  z: number;
  ugal: number;
  cel: number;
  p: number;
}

interface Komplekt {
  chasti: THREE.InstancedMesh[];
  sloti: Slot[];
}

const o3 = new THREE.Object3D();

export class Mebeli {
  readonly grupa = new THREE.Group();
  private stolove: Komplekt;
  private neshta: Komplekt;
  private masi: Komplekt[] = [];
  private podredba: PodredbaKey | null = null;
  private razpolozhenieMasi: Masa[] = [];
  private golyama: boolean;

  constructor(
    private zala: ZalaKey,
    private m: MatD,
    private k: Kach,
    private bezAnimacia: boolean,
  ) {
    this.golyama = oborudvane(zala).golyama;
    const kap = Math.max(...Object.values(ZALI[zala].kapacitet));
    const g = stol(this.golyama, k);
    this.stolove = this.komplekt([g.plat, g.met], [m.stolPlat, m.chernMetal], kap);
    const n = naMqsto(this.golyama, k);
    this.neshta = this.komplekt([n.papka, n.himikal, n.etiket, n.kapachka, n.butilka, n.chasha], [m.papka, m.himikal, m.etiket, m.kapachka, m.butilka, m.chasha], kap);
    // тонът на всеки стол е с ±4 % различен
    const r = rng(77);
    const c = new THREE.Color();
    for (let i = 0; i < kap; i++) this.stolove.chasti[0].setColorAt(i, c.setScalar(0.95 + r() * 0.09));
  }

  private komplekt(geo: THREE.BufferGeometry[], mat: THREE.Material[], n: number): Komplekt {
    const chasti = geo.map((g, i) => new THREE.InstancedMesh(g, mat[i], n));
    for (const x of chasti) {
      x.count = 0;
      x.frustumCulled = false;
      x.castShadow = x.receiveShadow = true;
      if ((x.material as THREE.Material).transparent) x.renderOrder = 3;
      this.grupa.add(x);
    }
    return { chasti, sloti: [] };
  }

  /** Задава подредбата и броя гости. */
  postavi(podredba: PodredbaKey, gosti: number) {
    const r = podredi(this.zala, podredba);
    if (podredba !== this.podredba) {
      this.podredba = podredba;
      const sl = rng(podredba.length * 131 + r.mesta.length);
      const t = (k: number) => (sl() - 0.5) * 2 * k;
      this.stolove.sloti = r.mesta.map((s) => ({ x: s.x + t(0.012), z: s.z + t(0.014), ugal: s.ugal + t(0.045), cel: 0, p: 0 }));
      // пред всеки на маса: 0,44 m напред от центъра на стола
      this.neshta.sloti = r.masi.length ? r.mesta.map((s) => ({ x: s.x - Math.sin(s.ugal) * 0.445 + t(0.012), z: s.z - Math.cos(s.ugal) * 0.445 + t(0.008), ugal: s.ugal + t(0.05), cel: 0, p: 0 })) : [];
      for (const kom of [this.stolove, this.neshta]) for (const c of kom.chasti) c.count = kom.sloti.length;
      this.postroiMasi(r.masi, podredba === "p");
    }
    const n = vidimiMesta(this.zala, podredba, gosti);
    for (const kom of [this.stolove, this.neshta]) kom.sloti.forEach((s, i) => (s.cel = i < n ? 1 : 0));
    const masiSloti = this.masi.flatMap((k) => k.sloti);
    this.razpolozhenieMasi.forEach((ms, i) => (masiSloti[i].cel = ms.vinagi || ms.mesta.some((j) => j < n) ? 1 : 0));
    if (this.bezAnimacia) for (const s of [...this.stolove.sloti, ...this.neshta.sloti, ...masiSloti]) s.p = s.cel;
    this.obnovi(0);
  }

  private mahni(kom: Komplekt) {
    for (const x of kom.chasti) {
      this.grupa.remove(x);
      x.geometry.dispose();
      x.dispose();
    }
  }

  private postroiMasi(masi: Masa[], sreda: boolean) {
    for (const k of this.masi) this.mahni(k);
    this.masi = [];
    this.razpolozhenieMasi = [];
    const { cx } = oborudvane(this.zala);
    const grupi = new Map<string, { L: number; D: number; masi: Masa[] }>();
    for (const ms of masi) {
      const L = Math.max(ms.sh, ms.d);
      const D = Math.min(ms.sh, ms.d);
      const kl = `${L.toFixed(3)}x${D.toFixed(3)}`;
      if (!grupi.has(kl)) grupi.set(kl, { L, D, masi: [] });
      grupi.get(kl)!.masi.push(ms);
    }
    for (const gr of grupi.values()) {
      const g = masa(gr.L, gr.D, this.golyama, sreda);
      const k = this.komplekt([g.plot, g.osnova], [this.m.plot, this.golyama ? this.m.korpusPrav : this.m.chernMetal], gr.masi.length);
      k.sloti = gr.masi.map((ms) => ({ x: ms.x, z: ms.z, ugal: ms.sh < ms.d ? (ms.x < cx ? -Math.PI / 2 : Math.PI / 2) : 0, cel: 0, p: 0 }));
      for (const x of k.chasti) x.count = gr.masi.length;
      this.masi.push(k);
      this.razpolozhenieMasi.push(...gr.masi);
    }
  }

  /** Стъпка на анимацията; true — още се движи. */
  obnovi(dt: number): boolean {
    let oshte = false;
    const k = dt / TRAENE;
    for (const kom of [this.stolove, this.neshta, ...this.masi]) {
      kom.sloti.forEach((s, i) => {
        if (s.p !== s.cel) {
          s.p = s.cel > s.p ? Math.min(s.cel, s.p + k) : Math.max(s.cel, s.p - k);
          if (s.p !== s.cel) oshte = true;
        }
        o3.position.set(s.x, 0, s.z);
        o3.rotation.set(0, s.ugal, 0);
        o3.scale.setScalar(Math.max(s.p <= 0 ? 0 : 1 - (1 - s.p) ** 3, 1e-4));
        o3.updateMatrix();
        for (const c of kom.chasti) c.setMatrixAt(i, o3.matrix);
      });
      for (const c of kom.chasti) c.instanceMatrix.needsUpdate = true;
    }
    return oshte;
  }

  osvobodi() {
    for (const kom of [this.stolove, this.neshta, ...this.masi]) this.mahni(kom);
    this.grupa.clear();
  }
}
