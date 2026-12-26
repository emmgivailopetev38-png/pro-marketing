/* Преди всеки кадър: какво се вижда от това място и къде сочи пръстът по пода. */

import * as THREE from "three";
import type { Kamera } from "../kamera";
import type { Markeri } from "./markeri";
import type { Zalata } from "./zalata";

export function podgotviKadar(z: Zalata, kam: Kamera, mark: Markeri) {
  z.sg.krilaL.rotation.y = -kam.vrata;
  z.sg.krilaD.rotation.y = kam.vrata;
  z.sg.tavan.visible = z.ex.proektorTelo.visible = kam.tavanVidim;
  for (const x of z.navan) x.visible = kam.tavanVidim;
  z.sg.etiket.visible = kam.gledka === "otgore" && !kam.tavanVidim;
  // отпред, между екрана и проектора, лъчът само пречи
  z.ex.lach.visible = kam.poza.p.z > z.ex.pz;
  mark.mesh.visible = kam.dolu && !kam.vlizame;
  if (mark.mesh.visible) mark.naredi(kam.poza.p);
  kam.aplicirai();
}

const lach = new THREE.Raycaster();

/** Точката от пода под (x, y) на екрана (−1…1); null — сочи към стена или таван. */
export function naPoda(cam: THREE.Camera, x: number, y: number) {
  lach.setFromCamera(new THREE.Vector2(x, y), cam);
  const { origin: o, direction: d } = lach.ray;
  if (d.y > -0.02) return null;
  const t = -o.y / d.y;
  return { x: o.x + d.x * t, z: o.z + d.z * t };
}
