/* Точките по пода „ела тук“: един InstancedMesh, скрит отгоре и по време на влизането. */

import * as THREE from "three";
import type { XZ } from "./pat";
import { tochka } from "./znaci";

const o3 = new THREE.Object3D();

export class Markeri {
  readonly mesh: THREE.InstancedMesh;
  private t: XZ[] = [];
  private izbran = -1;
  private mat: THREE.MeshBasicMaterial;

  constructor() {
    this.mat = new THREE.MeshBasicMaterial({ map: tochka(), transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false });
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), this.mat, 24);
    this.mesh.renderOrder = 4;
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
  }

  zadai(t: XZ[]) {
    this.t = t.slice(0, 24);
    this.izbran = -1;
  }

  get broi() {
    return this.t.length;
  }

  /** Нарежда точките; тази под краката се скрива. */
  naredi(kam: THREE.Vector3) {
    this.mesh.count = this.t.length;
    this.t.forEach((p, i) => {
      const blizo = Math.hypot(p.x - kam.x, p.z - kam.z) < 0.75;
      o3.position.set(p.x, 0.012, p.z);
      o3.scale.setScalar(blizo ? 1e-4 : i === this.izbran ? 0.46 : 0.36);
      o3.updateMatrix();
      this.mesh.setMatrixAt(i, o3.matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  /** Най-близката точка до място от пода. */
  do(p: XZ, r = 0.55): number {
    let n = -1;
    let d = r;
    this.t.forEach((q, i) => {
      const k = Math.hypot(q.x - p.x, q.z - p.z);
      if (k < d) {
        d = k;
        n = i;
      }
    });
    return n;
  }

  tochka(i: number): XZ | undefined {
    return this.t[i];
  }

  /** Осветява точка; true — има промяна. */
  oznachi(i: number) {
    if (i === this.izbran) return false;
    this.izbran = i;
    return true;
  }

  osvobodi() {
    this.mat.map?.dispose();
    this.mat.dispose();
    this.mesh.geometry.dispose();
    this.mesh.dispose();
  }
}
