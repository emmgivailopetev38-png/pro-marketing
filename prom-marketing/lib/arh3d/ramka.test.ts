import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { ramkirai } from "./ramka";

const T: THREE.Vector3[] = [];
for (const x of [-2, 13]) for (const z of [-3, 11]) for (const y of [-0.5, 2.7]) T.push(new THREE.Vector3(x, y, z));

describe("моделът отгоре се побира цял", () => {
  for (const [w, h] of [[390, 844], [360, 740], [350, 576], [326, 408], [1044, 652]]) {
    it(`${w}×${h}: всяка точка е в кадъра и полето е спазено`, () => {
      const { cel, r } = ramkirai(T, -0.36, 0.78, 38, w / h, 0.06);
      const k = new THREE.PerspectiveCamera(38, w / h, 0.1, 500);
      k.position.set(cel.x + r * Math.sin(0.78) * Math.sin(-0.36), cel.y + r * Math.cos(0.78), cel.z + r * Math.sin(0.78) * Math.cos(-0.36));
      k.lookAt(cel);
      k.updateMatrixWorld();
      const q = T.map((p) => p.clone().project(k));
      const nai = Math.max(...q.map((p) => Math.max(Math.abs(p.x), Math.abs(p.y))));
      expect(nai).toBeLessThanOrEqual(0.881);
      expect(nai).toBeGreaterThan(0.87); // и не е по-далеч, отколкото трябва
    });
  }
});
