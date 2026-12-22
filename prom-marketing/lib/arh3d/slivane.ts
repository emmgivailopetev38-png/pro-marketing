// Всички мебели с еднакъв материал → един обект за рисуване. Оригиналите остават
// скрити: от тях се строи наново само каквото се е сменило.

import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export function sleyPoMaterial(izvor: THREE.Group, cel: THREE.Group) {
  cel.traverse((o) => {
    if (o instanceof THREE.Mesh && !o.userData.chuzhda) o.geometry.dispose();
  });
  cel.clear();
  const po = new Map<string, THREE.Mesh[]>();
  izvor.updateMatrixWorld(true);
  izvor.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const g = o.geometry as THREE.BufferGeometry;
    const k = [(o.material as THREE.Material).uuid, Object.keys(g.attributes).sort().join(), !!g.index, o.castShadow].join("|");
    const l = po.get(k) ?? [];
    l.push(o);
    po.set(k, l);
  });
  for (const l of po.values()) {
    const p = l[0];
    const g = l.length > 1 ? mergeGeometries(l.map((m) => m.geometry), false) : null;
    for (const [geo, m] of g ? [[g, p] as const] : l.map((q) => [q.geometry as THREE.BufferGeometry, q] as const)) {
      const n = new THREE.Mesh(geo, m.material);
      n.castShadow = m.castShadow;
      n.receiveShadow = m.receiveShadow;
      n.renderOrder = m.renderOrder;
      n.userData.mat = m.userData.mat;
      n.userData.chuzhda = !g;
      cel.add(n);
    }
  }
  izvor.visible = false;
}
