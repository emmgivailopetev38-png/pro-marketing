/* Столовете, масите и подредбата върху тях с InstancedMesh: една рисувачка на част,
   независимо от броя. Появяване/изчезване: мащаб от 0 за ~250 ms. Контактните сенки са
   един общ лист върху пода (senki.ts). */

import * as THREE from "three";
import type { Materiali } from "./materiali";
import { ListSenki, pechatMasa, pechatStol } from "./senki";
import { masa, postavka, stol } from "./stolove";
import { oborudvane, podredi, vidimiMesta, type Masa } from "./podredbi";
import { ZALI, type PodredbaKey, type ZalaKey } from "./tipove";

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
  pechat: ReturnType<typeof pechatStol> | null;
  sloti: Slot[];
  geo: THREE.BufferGeometry[];
}

const o3 = new THREE.Object3D();

export class Mebeli {
  readonly grupa = new THREE.Group();
  private stolove: Komplekt;
  private masi: Komplekt[] = [];
  private postavki: Komplekt;
  private list: ListSenki;
  private golyama: boolean;
  private podredba: PodredbaKey | null = null;
  private razpolozhenieMasi: Masa[] = [];

  constructor(
    private zala: ZalaKey,
    private m: Materiali,
    private bezAnimacia: boolean,
  ) {
    const { sh, d, golyama } = oborudvane(zala);
    this.golyama = golyama;
    this.list = new ListSenki(sh, d, 0.006);
    this.grupa.add(this.list.mrezha);
    const kap = Math.max(...Object.values(ZALI[zala].kapacitet));
    const g = stol(!golyama);
    this.stolove = this.komplekt([g.tap, g.met], [m.stolTap, m.stolMet], kap, pechatStol(!golyama));
    const p = postavka();
    this.postavki = this.komplekt([p.papka, p.list, p.sin, p.prozr], [m.papka, m.list, m.sinyo, m.voda], kap, null);
    const voda = this.postavki.chasti[3];
    voda.renderOrder = 2;
    voda.castShadow = false;
    voda.userData.bezAO = true;
  }

  private komplekt(geo: THREE.BufferGeometry[], mat: THREE.Material[], n: number, pechat: Komplekt["pechat"]): Komplekt {
    const chasti = geo.map((g, i) => new THREE.InstancedMesh(g, mat[i], n));
    for (const x of chasti) {
      x.count = 0;
      x.frustumCulled = false;
      x.castShadow = true;
      x.receiveShadow = true;
      this.grupa.add(x);
    }
    return { chasti, pechat, sloti: [], geo };
  }

  /** Задава подредбата и броя гости. Връща true, ако има какво да се анимира. */
  postavi(podredba: PodredbaKey, gosti: number): boolean {
    const r = podredi(this.zala, podredba);
    const nova = podredba !== this.podredba;
    if (nova) {
      this.podredba = podredba;
      this.stolove.sloti = r.mesta.map((s) => ({ x: s.x, z: s.z, ugal: s.ugal, cel: 0, p: 0 }));
      for (const k of this.stolove.chasti) k.count = r.mesta.length;
      // в киносалон няма маси, значи няма и какво да се подреди пред госта
      this.postavki.sloti = r.masi.length ? this.stolove.sloti.map((s) => ({ ...s })) : [];
      for (const k of this.postavki.chasti) k.count = this.postavki.sloti.length;
      this.postroiMasi(r.masi);
    }
    const n = vidimiMesta(this.zala, podredba, gosti);
    this.stolove.sloti.forEach((s, i) => (s.cel = i < n ? 1 : 0));
    this.postavki.sloti.forEach((s, i) => (s.cel = i < n ? 1 : 0));
    const masiSloti = this.masi.flatMap((k) => k.sloti);
    this.razpolozhenieMasi.forEach((ms, i) => (masiSloti[i].cel = ms.vinagi || ms.mesta.some((j) => j < n) ? 1 : 0));
    if (this.bezAnimacia) {
      for (const s of [...this.stolove.sloti, ...this.postavki.sloti, ...masiSloti]) s.p = s.cel;
    }
    this.obnovi(0);
    return true;
  }

  private postroiMasi(masi: Masa[]) {
    for (const k of this.masi) {
      for (const x of k.chasti) {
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
      const g = masa(gr.L, gr.D, this.golyama);
      const k = this.komplekt([g.plot, g.ramka], [this.m.plot, this.m.ramkaMasa], gr.masi.length, pechatMasa(gr.L, gr.D, this.golyama));
      k.sloti = gr.masi.map((ms) => ({
        x: ms.x,
        z: ms.z,
        ugal: ms.sh < ms.d ? (ms.x < cx ? -Math.PI / 2 : Math.PI / 2) : 0,
        cel: 0,
        p: 0,
      }));
      for (const x of k.chasti) x.count = gr.masi.length;
      this.masi.push(k);
      red.push(...gr.masi);
    }
    this.razpolozhenieMasi = red;
  }

  /** Стъпка на анимацията; true — още се движи. */
  obnovi(dt: number): boolean {
    let oshte = false;
    const k = dt / TRAENE;
    this.list.izchisti();
    for (const kom of [this.stolove, this.postavki, ...this.masi]) {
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
        if (kom.pechat) this.list.slozhi(kom.pechat, s.x, s.z, s.ugal, e);
      });
      for (const c of kom.chasti) c.instanceMatrix.needsUpdate = true;
    }
    this.list.gotovo();
    return oshte;
  }

  osvobodi() {
    for (const kom of [this.stolove, this.postavki, ...this.masi]) {
      for (const x of kom.chasti) x.dispose();
      for (const g of kom.geo) g.dispose();
    }
    this.list.osvobodi();
    this.grupa.clear();
  }
}
