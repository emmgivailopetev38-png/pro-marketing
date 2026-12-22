// Помощни части на двигателя: сглобяване на мрежи от части, меките сенки под
// мебелите, точките „ела тук“ по пода и какво е докоснато с пръст или мишка.

import * as THREE from "three";
import { GLEDNI_TOCHKI } from "./danni";
import type { Mebel } from "./tipove";
import { Sbor, slei, type Chast, type Sbori } from "./geometria";
import type { Materiali, MatId } from "./materiali3d";
import { otpechatak } from "./mebeli3d";

const NE_HVARLYA = new Set<MatId>(["pod", "podBanya", "staklo", "ao", "senka", "zemya", "krushka", "kilim", "siyanie", "led", "plamak", "tyul", "nebe", "treva", "tochka", "abazhur"]);
const BEZ_SENKA_POD = new Set<Mebel["vid"]>(["kilim", "lampaVisyashta", "zakachalka", "polica", "ogledalo", "boiler", "kuhnyaGoren", "toaletna", "mivkaBanya"]);
const NA_KRACHETA = new Set<Mebel["vid"]>(["stol", "trapezMasa", "holnaMasa", "biuro", "lampaPodova", "kupichki"]);
// През тези се минава и не спират докосването.
const NE_PRECHAT = new Set<Mebel["vid"]>(["kilim", "lampaVisyashta", "zakachalka", "polica", "ogledalo", "boiler", "kuhnyaGoren", "kupichki"]);

export function mrezha(geo: THREE.BufferGeometry, mat: MatId, m: Materiali): THREE.Mesh {
  const ms = new THREE.Mesh(geo, m.vzemi(mat));
  ms.userData.mat = mat;
  ms.castShadow = !NE_HVARLYA.has(mat);
  ms.receiveShadow = mat !== "ao" && mat !== "senka" && mat !== "nebe" && mat !== "siyanie";
  if (mat === "ao" || mat === "senka") ms.renderOrder = 1;
  if (mat === "siyanie" || mat === "tochka") ms.renderOrder = 2;
  if (mat === "nebe") ms.frustumCulled = false;
  return ms;
}

export function dobaviSbori(g: THREE.Group, s: Sbori, m: Materiali) {
  for (const [mat, sb] of s) if (!sb.prazen) g.add(mrezha(sb.geometria(), mat, m));
}

export function dobaviChasti(g: THREE.Group, ch: Chast[], m: Materiali) {
  for (const [mat, geo] of slei(ch)) g.add(mrezha(geo, mat, m));
}

export function izchistiGrupa(g: THREE.Group) {
  g.traverse((o) => {
    if (o instanceof THREE.Mesh) o.geometry.dispose();
  });
  g.clear();
}

// Отпечатъците, през които не се минава в разходката.
export function prechki(mebeli: Mebel[]) {
  return mebeli.filter((m) => !NE_PRECHAT.has(m.vid) && m.z < 0.9).map(otpechatak);
}

// Меки сенки под мебелите на пода (към контактните сенки от AO).
export function senkiPodMebeli(g: THREE.Group, mebeli: Mebel[], m: Materiali) {
  izchistiGrupa(g);
  const kilimi = mebeli.filter((x) => x.vid === "kilim").map(otpechatak);
  const sb = new Sbor();
  for (const x of mebeli) {
    if (x.z > 0.05 || BEZ_SENKA_POD.has(x.vid)) continue;
    const o = otpechatak(x);
    const k = NA_KRACHETA.has(x.vid) ? 0.82 : 1;
    const cx = (o.x0 + o.x1) / 2;
    const cy = (o.y0 + o.y1) / 2;
    const hw = ((o.x1 - o.x0) / 2) * k;
    const hd = ((o.y1 - o.y0) / 2) * k;
    const mg = 0.1 + 0.05 * Math.min(hw, hd);
    const naKilim = kilimi.some((q) => cx > q.x0 && cx < q.x1 && cy > q.y0 && cy < q.y1);
    const y = naKilim ? 0.0115 : 0.003;
    const u = 0.5 * (mg / (2 * hw));
    const v = 0.5 * (mg / (2 * hd));
    sb.quad([cx - hw - mg, y, cy - hd - mg], [cx + hw + mg, y, cy - hd - mg], [cx + hw + mg, y, cy + hd + mg], [cx - hw - mg, y, cy + hd + mg], [0, 1, 0], [0, 0, 0], [
      [0.25 - u, 0.25 - v],
      [0.75 + u, 0.25 - v],
      [0.75 + u, 0.75 + v],
      [0.25 - u, 0.75 + v],
    ]);
  }
  if (!sb.prazen) g.add(mrezha(sb.geometria(), "senka", m));
}

// Точките „ела тук“: по една във всяка стая + две в дневната.
// Гледната точка на прага на WC (помещението е 1,39 × 0,99 м).
export const WC_TOCHKA: [number, number] = [5.0, 5.66];
export const WC_POGLED = { poz: [4.95, 5.54] as [number, number], gleda: [5.3, 6.3] as [number, number], pitch: -0.62, zum: 1.2 };

const DOP_TOCHKI: [number, number][] = [
  WC_TOCHKA,
  [3.3, 4.62],
  [5.2, 2.2],
  [7.2, 3.4],
];

export function tochkiPoPoda(g: THREE.Group, m: Materiali, hodimo: (x: number, y: number) => boolean) {
  izchistiGrupa(g);
  const vsichki: [number, number][] = [...Object.values(GLEDNI_TOCHKI).map((t) => t.poz as [number, number]), ...DOP_TOCHKI];
  const slozheni: [number, number][] = [];
  for (const [x, z] of vsichki) {
    if (!hodimo(x, z) || slozheni.some(([a, b]) => Math.hypot(a - x, b - z) < 0.9)) continue;
    slozheni.push([x, z]);
    const geo = new THREE.PlaneGeometry(0.46, 0.46);
    geo.rotateX(-Math.PI / 2);
    geo.translate(x, 0.014, z);
    const ms = mrezha(geo, "tochka", m);
    ms.userData.tochka = [x, z];
    g.add(ms);
  }
}

export type Dokosnato =
  | { vid: "tochka"; x: number; z: number }
  | { vid: "mebel"; t: THREE.Vector3 }
  | { vid: "pod"; x: number; z: number }
  | { vid: "stena"; mat: MatId; t: THREE.Vector3 }
  | null;

const lach = new THREE.Raycaster();

// Какво има под пръста: първото непрозрачно нещо по лъча.
export function dokosnato(ndc: THREE.Vector2, kamera: THREE.Camera, grupi: THREE.Object3D[]): Dokosnato {
  lach.setFromCamera(ndc, kamera);
  lach.far = 14;
  for (const h of lach.intersectObjects(grupi, true)) {
    const o = h.object as THREE.Mesh;
    if (!o.visible) continue;
    const tc = o.userData.tochka as [number, number] | undefined;
    if (tc) return { vid: "tochka", x: tc[0], z: tc[1] };
    const mt = o.material as THREE.Material;
    if (mt.transparent) continue;
    if (o.userData.mebeli) return { vid: "mebel", t: h.point.clone() };
    if (h.point.y < 0.06 && (h.face?.normal.y ?? 0) > 0.7) return { vid: "pod", x: h.point.x, z: h.point.z };
    return { vid: "stena", mat: o.userData.mat as MatId, t: h.point.clone() };
  }
  return null;
}

// Кой мебел е на тази точка: най-малкият отпечатък, който я съдържа.
export function mebelPod(mebeli: Mebel[], t: THREE.Vector3): Mebel | undefined {
  let nai: Mebel | undefined;
  let plosht = Infinity;
  for (const m of mebeli) {
    const o = otpechatak(m);
    const e = 0.06;
    if (t.x < o.x0 - e || t.x > o.x1 + e || t.z < o.y0 - e || t.z > o.y1 + e || t.y < m.z - 0.06 || t.y > m.z + m.v + 0.7) continue;
    const a = (o.x1 - o.x0) * (o.y1 - o.y0);
    if (a < plosht) {
      plosht = a;
      nai = m;
    }
  }
  return nai;
}
