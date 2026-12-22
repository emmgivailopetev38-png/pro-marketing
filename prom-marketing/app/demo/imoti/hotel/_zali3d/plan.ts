/* Чертежът върху плана: размерни линии в метри, име и площ на залата, мащабна линийка.
   Размерите са от данните на залата (tipove.ts); вижда се само отгоре. */

import * as THREE from "three";
import { kutiya, slei } from "./geom";
import { oborudvane, VISOCHINA } from "./podredbi";
import { STENA } from "./razmeri";
import { ZALI, type ZalaKey } from "./tipove";

const Y = VISOCHINA + 0.02;
const CVYAT = "#4a4038";

function tekst(s: string, vis: number, debel = 600) {
  const c = document.createElement("canvas");
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("няма 2D контекст");
  const px = 84;
  const f = `${debel} ${px}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
  ctx.font = f;
  const w = Math.ceil(ctx.measureText(s).width) + 24;
  c.width = w;
  c.height = 112;
  ctx.font = f;
  ctx.fillStyle = CVYAT;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(s, w / 2, 58);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const g = new THREE.PlaneGeometry((vis * w) / 112, vis);
  g.rotateX(-Math.PI / 2);
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }));
}

const metri = (v: number) => `${v.toLocaleString("bg-BG", { maximumFractionDigits: 2 })} м`;

export function postroiPlan(zala: ZalaKey) {
  const { sh, d, cx, golyama } = oborudvane(zala);
  const g = new THREE.Group();
  const k = golyama ? 1 : 0.68;
  const l: THREE.BufferGeometry[] = [];
  const deb = 0.022 * k;
  const o = STENA + 0.42 * k;
  const lin = (x0: number, z0: number, x1: number, z1: number, t = deb) => l.push(kutiya(Math.abs(x1 - x0) + t, 0.002, Math.abs(z1 - z0) + t, (x0 + x1) / 2, Y, (z0 + z1) / 2));
  const cherta = (x: number, z: number) => l.push(kutiya(0.26 * k, 0.002, deb * 1.7, x, Y, z, Math.PI / 4));
  // ширината (под залата) и дължината (вляво)
  const zz = d + o;
  lin(0, zz, sh, zz);
  const xx = -o;
  lin(xx, 0, xx, d);
  for (const x of [0, sh]) {
    lin(x, d + STENA + 0.08, x, zz + 0.14 * k, deb * 0.6);
    cherta(x, zz);
  }
  for (const z of [0, d]) {
    lin(-STENA - 0.08, z, xx - 0.14 * k, z, deb * 0.6);
    cherta(xx, z);
  }
  // мащабна линийка 0–2 м
  const mz = -o;
  const mx = sh - 2;
  lin(mx, mz, sh, mz);
  for (const x of [0, 1, 2]) lin(mx + x, mz - 0.09 * k, mx + x, mz + 0.09 * k, deb * 0.8);
  l.push(kutiya(1, 0.002, 0.09 * k, mx + 0.5, Y, mz));
  g.add(new THREE.Mesh(slei(l), new THREE.MeshBasicMaterial({ color: CVYAT, toneMapped: false })));

  const v = 0.42 * k;
  const a = tekst(metri(sh), v);
  a.position.set(cx, Y, zz + 0.3 * k);
  const b = tekst(metri(d), v);
  b.rotation.y = Math.PI / 2;
  b.position.set(xx - 0.3 * k, Y, d / 2);
  const m = tekst("2 м", v * 0.85);
  m.position.set(mx - 0.42 * k, Y, mz);
  const i = tekst(`${ZALI[zala].ime} · ${ZALI[zala].plosht} м²`, v * 1.15, 700);
  i.geometry.computeBoundingBox();
  i.position.set(i.geometry.boundingBox!.max.x - 0.05, Y, mz);
  g.add(a, b, m, i);
  g.traverse((x) => (x.userData.bezAO = true));
  g.visible = false;
  return g;
}
