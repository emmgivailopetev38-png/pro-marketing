/* Столовете и масите с InstancedMesh: една рисувачка на част, независимо от броя.
   Появяване/изчезване — мащаб от 0 за ~250 ms. */

import * as THREE from "three";
import { masa, stol } from "./geom";
import type { Materiali } from "./materiali";
import { oborudvane, podredi, vidimiMesta, type Masa } from "./podredbi";
import { ZALI, type PodredbaKey, type ZalaKey } from "./tipove";

const TRAENE = 0.25;

interface Slot {
  x: number;
  z: number;
  ugal: number;
  w: number;
  d: number;
  cel: number;
  p: number;
}

interface Komplekt {
  chasti: THREE.InstancedMesh[];
  senka: THREE.InstancedMesh;
  sloti: Slot[];
  geo: THREE.BufferGeometry[];
}

const o3 = new THREE.Object3D();

export class Mebeli {
  readonly grupa = new THREE.Group();
  private stolove: Komplekt;
  private masi: Komplekt[] = [];
  private senkaGeo: THREE.PlaneGeometry;
  private podredba: PodredbaKey | null = null;
  private razpolozhenieMasi: Masa[] = [];

  constructor(
    private zala: ZalaKey,
    private m: Materiali,
    private bezAnimacia: boolean,
  ) {
    this.senkaGeo = new THREE.PlaneGeometry(1, 1);
    this.senkaGeo.rotateX(-Math.PI / 2);
    const kap = Math.max(...Object.values(ZALI[zala].kapacitet));
    const g = stol(zala === "balkan");
    this.stolove = this.komplekt([g.tap, g.met], [m.stolTap, m.stolMet], kap);
  }

  private komplekt(geo: THREE.BufferGeometry[], mat: THREE.Material[], n: number): Komplekt {
    const chasti = geo.map((g, i) => new THREE.InstancedMesh(g, mat[i], n));
    const senka = new THREE.InstancedMesh(this.senkaGeo, this.m.senka, n);
    senka.renderOrder = 1;
    for (const x of [...chasti, senka]) {
      x.count = 0;
      x.frustumCulled = false;
      this.grupa.add(x);
    }
    return { chasti, senka, sloti: [], geo };
  }

  /** Задава подредбата и броя гости. Връща true, ако има какво да се анимира. */
  postavi(podredba: PodredbaKey, gosti: number): boolean {
    const r = podredi(this.zala, podredba);
    const nova = podredba !== this.podredba;
    if (nova) {
      this.podredba = podredba;
      this.stolove.sloti = r.mesta.map((s) => ({ x: s.x, z: s.z, ugal: s.ugal, w: 0.62, d: 0.62, cel: 0, p: 0 }));
      for (const k of this.stolove.chasti) k.count = r.mesta.length;
      this.stolove.senka.count = r.mesta.length;
      this.postroiMasi(r.masi);
    }
    const n = vidimiMesta(this.zala, podredba, gosti);
    this.stolove.sloti.forEach((s, i) => (s.cel = i < n ? 1 : 0));
    const masiSloti = this.masi.flatMap((k) => k.sloti);
    this.razpolozhenieMasi.forEach((ms, i) => (masiSloti[i].cel = ms.vinagi || ms.mesta.some((j) => j < n) ? 1 : 0));
    if (this.bezAnimacia) {
      for (const s of [...this.stolove.sloti, ...masiSloti]) s.p = s.cel;
    }
    this.obnovi(0);
    return true;
  }

  private postroiMasi(masi: Masa[]) {
    for (const k of this.masi) {
      for (const x of [...k.chasti, k.senka]) {
        this.grupa.remove(x);
        x.dispose();
      }
      for (const g of k.geo) g.dispose();
    }
    this.masi = [];
    const { cx } = oborudvane(this.zala);
    const grupi = new Map<string, { L: number; D: number; masi: Masa[] }>();
    const red: Masa[] = [];
    for (const ms of masi) {
      const L = Math.max(ms.sh, ms.d);
      const D = Math.min(ms.sh, ms.d);
      const kluch = `${L.toFixed(3)}x${D.toFixed(3)}`;
      if (!grupi.has(kluch)) grupi.set(kluch, { L, D, masi: [] });
      grupi.get(kluch)!.masi.push(ms);
    }
    for (const gr of grupi.values()) {
      const g = masa(gr.L, gr.D, true);
      const k = this.komplekt([g.plot, g.ramka], [this.m.plot, this.m.ramkaMasa], gr.masi.length);
      k.sloti = gr.masi.map((ms) => ({
        x: ms.x,
        z: ms.z,
        ugal: ms.sh < ms.d ? (ms.x < cx ? -Math.PI / 2 : Math.PI / 2) : 0,
        w: gr.L + 0.25,
        d: gr.D + 0.25,
        cel: 0,
        p: 0,
      }));
      for (const x of [...k.chasti, k.senka]) x.count = gr.masi.length;
      this.masi.push(k);
      red.push(...gr.masi);
    }
    this.razpolozhenieMasi = red;
  }

  /** Стъпка на анимацията; true — още се движи. */
  obnovi(dt: number): boolean {
    let oshte = false;
    const k = dt / TRAENE;
    for (const kom of [this.stolove, ...this.masi]) {
      kom.sloti.forEach((s, i) => {
        if (s.p !== s.cel) {
          s.p = s.cel > s.p ? Math.min(s.cel, s.p + k) : Math.max(s.cel, s.p - k);
          if (s.p !== s.cel) oshte = true;
        }
        const e = s.p <= 0 ? 0 : 1 - (1 - s.p) ** 3;
        const sc = Math.max(e, 1e-4);
        o3.position.set(s.x, 0, s.z);
        o3.rotation.set(0, s.ugal, 0);
        o3.scale.set(sc, sc, sc);
        o3.updateMatrix();
        for (const c of kom.chasti) c.setMatrixAt(i, o3.matrix);
        o3.position.y = 0.013;
        o3.scale.set(s.w * sc, 1, s.d * sc);
        o3.updateMatrix();
        kom.senka.setMatrixAt(i, o3.matrix);
      });
      for (const c of [...kom.chasti, kom.senka]) c.instanceMatrix.needsUpdate = true;
    }
    return oshte;
  }

  osvobodi() {
    for (const kom of [this.stolove, ...this.masi]) {
      for (const x of [...kom.chasti, kom.senka]) x.dispose();
      for (const g of kom.geo) g.dispose();
    }
    this.senkaGeo.dispose();
    this.grupa.clear();
  }
}
