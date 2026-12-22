// Кубична снимка на стаята от средата ѝ → отраженията в под, плочки, огледало.

import * as THREE from "three";
import type { ArhUniformi } from "./shejdar";
import type { Pravo } from "./tipove";

export class Otrazheniya {
  private kub: THREE.WebGLCubeRenderTarget | null = null;
  private kam: THREE.CubeCamera | null = null;
  private posledno: THREE.WebGLRenderTarget | null = null;

  constructor(
    private r: THREE.WebGLRenderer,
    private scena: THREE.Scene,
    private telefon: boolean,
    private pmrem: THREE.PMREMGenerator,
    private studio: THREE.Texture,
    private u: ArhUniformi,
  ) {}

  snimai(chasti: Pravo[], H: number, L: number, kupol: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>) {
    const { r, scena, u } = this;
    const c = chasti.reduce((q, b) => ((q.x1 - q.x0) * (q.y1 - q.y0) >= (b.x1 - b.x0) * (b.y1 - b.y0) ? q : b));
    if (!this.kub || !this.kam) {
      this.kub = new THREE.WebGLCubeRenderTarget(this.telefon ? 128 : 256, { type: THREE.HalfFloatType });
      this.kam = new THREE.CubeCamera(0.05, 60, this.kub);
      scena.add(this.kam);
    }
    const t = new THREE.Vector3((c.x0 + c.x1) / 2, 1.45, (c.y0 + c.y1) / 2);
    this.kam.position.copy(t);
    scena.environment = this.studio;
    scena.environmentIntensity = 0.12;
    u.uOtr.value = 0;
    const nd = u.uNdVan.value;
    u.uNdVan.value = 0.5;
    kupol.material.color.setScalar(Math.max(1, L * 1.6));
    kupol.position.copy(t);
    this.kam.update(r, scena);
    u.uNdVan.value = nd;
    const nova = this.pmrem.fromCubemap(this.kub.texture);
    this.posledno?.dispose();
    this.posledno = nova;
    scena.environment = nova.texture;
    scena.environmentIntensity = 1;
    u.uOtr.value = 1;
    u.uKutMn.value.set(c.x0, 0, c.y0);
    u.uKutMx.value.set(c.x1, H, c.y1);
    u.uKutC.value.copy(t);
  }

  osvobodi() {
    this.kub?.dispose();
    this.posledno?.dispose();
  }
}
