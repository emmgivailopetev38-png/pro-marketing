/* Събира геометриите по материал и ги слива — цялата зала става няколко рисувачки.
   Може да строи „в стената“: x надясно по стената, y нагоре, z навън към залата. */

import * as THREE from "three";
import { slei } from "./forma";
import type { MatD } from "./mat";

type MatKl = { [K in keyof MatD]: MatD[K] extends THREE.Material ? K : never }[keyof MatD];

export type StranaStena = "chelo" | "lyavo" | "dyasno" | "gryb";

export class Kup {
  private sab = new Map<string, THREE.BufferGeometry[]>();
  private tr: THREE.Matrix4 | null = null;

  constructor(private m: MatD) {}

  /** Без сянка: стени, тавани, стъкло, светлина. */
  bez(k: MatKl, ...g: THREE.BufferGeometry[]) {
    return this.dob(k, false, g);
  }

  /** Хвърля сянка. */
  d(k: MatKl, ...g: THREE.BufferGeometry[]) {
    return this.dob(k, true, g);
  }

  private dob(k: MatKl, s: boolean, g: THREE.BufferGeometry[]) {
    const kl = `${String(k)}|${s ? 1 : 0}`;
    if (!this.sab.has(kl)) this.sab.set(kl, []);
    for (const x of g) {
      if (this.tr) x.applyMatrix4(this.tr);
      this.sab.get(kl)!.push(x);
    }
    return this;
  }

  /** Всичко в fn се строи в местната система на стената. */
  stena(s: StranaStena, sh: number, d: number, fn: () => void) {
    const [x, z, ry] = s === "chelo" ? [0, 0, 0] : s === "lyavo" ? [0, d, Math.PI / 2] : s === "dyasno" ? [sh, 0, -Math.PI / 2] : [sh, d, Math.PI];
    this.na(x, 0, z, ry, fn);
  }

  na(x: number, y: number, z: number, ry: number, fn: () => void) {
    const pr = this.tr;
    const t = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
    this.tr = pr ? pr.clone().multiply(t) : t;
    fn();
    this.tr = pr;
  }

  /** Слива и закача към групата. */
  gotovo(gr: THREE.Object3D) {
    for (const [kl, g] of this.sab) {
      const [k, s] = kl.split("|");
      const mt = this.m[k as MatKl] as THREE.Material;
      const x = new THREE.Mesh(slei(g), mt);
      x.castShadow = s === "1";
      x.receiveShadow = !(mt instanceof THREE.MeshBasicMaterial);
      // тъмнината в ъглите и светлината по стените — след стените, преди стъклото
      if (mt.transparent) x.renderOrder = mt instanceof THREE.MeshBasicMaterial ? 1 : 2;
      gr.add(x);
    }
    this.sab.clear();
  }
}
