/* Геометрия с фаска: ръбът хваща светлина и детайлът не изглежда като кутия. */
import * as THREE from "three";

/** Кутия с фаска b. 44 триъгълника; нормалите по фаската са плавни. UV в метри. */
export function faska(w: number, h: number, d: number, b: number): THREE.BufferGeometry {
  const H = [w / 2, h / 2, d / 2];
  const f = Math.min(b, H[0] * 0.49, H[1] * 0.49, H[2] * 0.49);
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  const glavna = w >= h && w >= d ? 0 : h >= d ? 1 : 2; // шарката върви по дългата страна
  const id = (s: number[], os: number) => ((s[0] > 0 ? 1 : 0) + (s[1] > 0 ? 2 : 0) + (s[2] > 0 ? 4 : 0)) * 3 + os;
  for (let i = 0; i < 8; i++) {
    const s = [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1];
    for (let os = 0; os < 3; os++) {
      const p = [0, 1, 2].map((k) => s[k] * (k === os ? H[k] : H[k] - f));
      pos.push(p[0], p[1], p[2]);
      nor.push(os === 0 ? s[0] : 0, os === 1 ? s[1] : 0, os === 2 ? s[2] : 0);
      const dr = [0, 1, 2].filter((k) => k !== os);
      const u = dr.includes(glavna) ? glavna : dr[0];
      const v = dr.find((k) => k !== u)!;
      uv.push(p[u], p[v]);
    }
  }
  const tri = (a: number, bb: number, c: number) => {
    const P = (n: number) => new THREE.Vector3(pos[n * 3], pos[n * 3 + 1], pos[n * 3 + 2]);
    const A = P(a), B = P(bb), C = P(c);
    const n = B.clone().sub(A).cross(C.clone().sub(A));
    if (n.dot(A.add(B).add(C)) < 0) idx.push(a, c, bb);
    else idx.push(a, bb, c);
  };
  const zn = [-1, 1];
  for (let os = 0; os < 3; os++) {
    const [p, q] = [0, 1, 2].filter((k) => k !== os);
    for (const s of zn) {
      const v = (a: number, c: number) => { const t = [0, 0, 0]; t[os] = s; t[p] = a; t[q] = c; return id(t, os); };
      tri(v(-1, -1), v(1, -1), v(1, 1));
      tri(v(-1, -1), v(1, 1), v(-1, 1));
    }
    for (const a of zn) for (const c of zn) {
      const v = (s: number, o: number) => { const t = [0, 0, 0]; t[os] = s; t[p] = a; t[q] = c; return id(t, o); };
      tri(v(-1, p), v(1, p), v(1, q));
      tri(v(-1, p), v(1, q), v(-1, q));
    }
  }
  for (let i = 0; i < 8; i++) tri(i * 3, i * 3 + 1, i * 3 + 2);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/** Еднакви атрибути, за да се слее: position, normal, uv, color + индекс. */
export function podgotvi(g: THREE.BufferGeometry, cvyat: THREE.Color, m: THREE.Matrix4, uvK?: [number, number]) {
  for (const a of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(a)) g.deleteAttribute(a);
  const n = g.attributes.position.count;
  if (uvK) {
    const u = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < n; i++) u.setXY(i, u.getX(i) * uvK[0], u.getY(i) * uvK[1]);
  }
  const c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { c[i * 3] = cvyat.r; c[i * 3 + 1] = cvyat.g; c[i * 3 + 2] = cvyat.b; }
  g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i));
  g.morphAttributes = {};
  g.clearGroups();
  g.applyMatrix4(m);
  return g;
}
