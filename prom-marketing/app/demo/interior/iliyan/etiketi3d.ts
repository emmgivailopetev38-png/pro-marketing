// „📏 Размери“: котите (тънки линии с чертички на краищата и надпис) и
// етикетите. Надписите са спрайтове от <canvas> с постоянен размер на екрана
// (sizeAttenuation: false), без тест за дълбочина, затова влизат и в снимките.

import * as THREE from "three";
import type { Etiket, Kota } from "./tipove";
import { etiketTekstura } from "./teksturi";

type Sprait = { s: THREE.Sprite; aspekt: number; px: number };

export class Razmeri {
  grupa = new THREE.Group();
  private spraitove: Sprait[] = [];
  private linii: THREE.LineSegments | null = null;
  private kluch = "";
  private posledno = "";

  constructor() {
    this.grupa.visible = false;
    this.grupa.renderOrder = 20;
  }

  postroi(koti: Kota[], etiketi: Etiket[], telefon: boolean) {
    const kluch = JSON.stringify([koti, etiketi]);
    if (kluch === this.kluch) return false;
    this.kluch = kluch;
    this.izchisti();
    const t: number[] = [];
    for (const k of koti) {
      const [ax, ay] = k.a;
      const [bx, by] = k.b;
      const dx = bx - ax;
      const dy = by - ay;
      const l = Math.hypot(dx, dy) || 1;
      const nx = (-dy / l) * 0.07;
      const ny = (dx / l) * 0.07;
      t.push(ax, k.z, ay, bx, k.z, by);
      for (const [px, py] of [k.a, k.b]) {
        t.push(px - nx, k.z, py - ny, px + nx, k.z, py + ny);
        t.push(px, k.z - 0.05, py, px, k.z + 0.05, py);
      }
      this.dobavi(k.tekst, (ax + bx) / 2, k.z, (ay + by) / 2, telefon ? 22 : 24, false);
    }
    if (t.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(t, 3));
      const m = new THREE.LineBasicMaterial({ color: "#1f2124", transparent: true, opacity: 0.88, depthTest: false, depthWrite: false, toneMapped: false });
      this.linii = new THREE.LineSegments(g, m);
      this.linii.renderOrder = 19;
      this.grupa.add(this.linii);
    }
    for (const e of etiketi) this.dobavi(e.tekst, e.poz[0], e.poz[2], e.poz[1], telefon ? 20 : 21, true);
    this.posledno = "";
    return true;
  }

  private dobavi(tekst: string, x: number, y: number, z: number, px: number, malak: boolean) {
    const { tex, aspekt } = etiketTekstura(tekst, malak);
    const m = new THREE.SpriteMaterial({ map: tex, depthTest: false, depthWrite: false, transparent: true, sizeAttenuation: false, toneMapped: false });
    const s = new THREE.Sprite(m);
    s.position.set(x, y, z);
    s.renderOrder = 21;
    this.grupa.add(s);
    this.spraitove.push({ s, aspekt, px });
  }

  // Мащаб, така че надписът да е px CSS пиксела висок при всяко разстояние.
  mashtab(visochinaPx: number, fovGradusi: number) {
    const kluch = `${visochinaPx}|${fovGradusi}`;
    if (kluch === this.posledno) return;
    this.posledno = kluch;
    const k = (2 * Math.tan((fovGradusi * Math.PI) / 360)) / Math.max(1, visochinaPx);
    for (const { s, aspekt, px } of this.spraitove) s.scale.set(px * k * aspekt, px * k, 1);
  }

  private izchisti() {
    for (const { s } of this.spraitove) {
      s.material.map?.dispose();
      s.material.dispose();
      this.grupa.remove(s);
    }
    this.spraitove = [];
    if (this.linii) {
      this.linii.geometry.dispose();
      (this.linii.material as THREE.Material).dispose();
      this.grupa.remove(this.linii);
      this.linii = null;
    }
  }

  osvobodi() {
    this.izchisti();
  }
}
