/* Строителят на макета. Всичко е в метри, y е ДОЛНИЯТ край на детайла,
   x и z са средата му. Детайлите с един материал се сливат накрая. */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { faska, podgotvi } from "./geometria";
import type { Mat, Materiali } from "./materiali";

export type Zavoy = { rx?: number; ry?: number; rz?: number };
export type Tochka = [number, number];
export type Tochka3 = [number, number, number];
type Zad = (vreme: number, dt: number) => void;

/** Общото за цялата диорама: материали и движещите се неща. */
export type Obshto = { mat: Materiali; zad: Zad[] };

const BEZ_SYANKA: Mat[] = ["staklo", "voda", "svetlo"];
const cv = new THREE.Color();

export class Stroitel {
  readonly koren = new THREE.Group();
  private kofi = new Map<Mat, THREE.BufferGeometry[]>();
  private m = new THREE.Matrix4();
  constructor(readonly o: Obshto) {}

  /** Местна координатна система: всичко във fn е спрямо (x,y,z) и завоя. */
  v(x: number, y: number, z: number, ry: number | (Zavoy & { s?: number }), fn: () => void) {
    const pred = this.m.clone();
    const zav = typeof ry === "number" ? { ry } : ry;
    const s = typeof ry === "number" ? 1 : (ry.s ?? 1);
    this.m.multiply(matrica(x, y, z, zav, s));
    fn();
    this.m.copy(pred);
    return this;
  }

  geo(mat: Mat, cvyat: string, g: THREE.BufferGeometry, x = 0, y = 0, z = 0, zav: Zavoy = {}, uvK?: [number, number]) {
    const m = this.m.clone().multiply(matrica(x, y, z, zav, 1));
    podgotvi(g, cv.set(cvyat), m, uvK);
    const k = this.kofi.get(mat);
    if (k) k.push(g);
    else this.kofi.set(mat, [g]);
    return this;
  }

  kutiya(mat: Mat, cvyat: string, w: number, h: number, d: number, x = 0, y = 0, z = 0, o: Zavoy & { b?: number } = {}) {
    const b = o.b ?? Math.min(0.012, Math.min(w, h, d) * 0.22);
    return this.geo(mat, cvyat, faska(w, h, d, b), x, y + h / 2, z, o);
  }

  /** Цилиндър/конус: r горе, r2 долу. */
  cil(mat: Mat, cvyat: string, r: number, r2: number, h: number, x = 0, y = 0, z = 0, o: Zavoy & { seg?: number; otv?: boolean } = {}) {
    const g = new THREE.CylinderGeometry(r, r2, h, o.seg ?? (Math.max(r, r2) > 0.25 ? 40 : 18), 1, o.otv ?? false);
    return this.geo(mat, cvyat, g, x, y + h / 2, z, o, [Math.PI * 2 * Math.max(r, r2), h]);
  }

  sfera(mat: Mat, cvyat: string, r: number, x = 0, y = 0, z = 0, sy = 1, seg = 20) {
    const g = new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7));
    if (sy !== 1) g.scale(1, sy, 1);
    return this.geo(mat, cvyat, g, x, y, z);
  }

  kapsula(mat: Mat, cvyat: string, r: number, h: number, x = 0, y = 0, z = 0, o: Zavoy & { sz?: number } = {}) {
    const g = new THREE.CapsuleGeometry(r, h, 5, 14);
    if (o.sz) g.scale(1, 1, o.sz);
    return this.geo(mat, cvyat, g, x, y, z, o);
  }

  /** Въртене на профил [радиус, височина] около y. */
  strug(mat: Mat, cvyat: string, t: Tochka[], x = 0, y = 0, z = 0, o: Zavoy & { seg?: number; sz?: number } = {}) {
    const g = new THREE.LatheGeometry(t.map((p) => new THREE.Vector2(p[0], p[1])), o.seg ?? 28);
    if (o.sz) g.scale(1, 1, o.sz);
    return this.geo(mat, cvyat, g, x, y, z, o);
  }

  /** Тръба/кабел/рамка през точки. */
  traba(mat: Mat, cvyat: string, t: Tochka3[], r: number, o: { ostar?: boolean; zatvoren?: boolean; n?: number } = {}) {
    const pts = t.map((p) => new THREE.Vector3(...p));
    const kriva = new THREE.CatmullRomCurve3(pts, o.zatvoren ?? false, "catmullrom", o.ostar ? 0.02 : 0.5);
    return this.geo(mat, cvyat, new THREE.TubeGeometry(kriva, o.n ?? t.length * 8, r, 10, o.zatvoren ?? false));
  }

  /** Изтеглен профил (x,y) с дълбочина d по z, центриран по z, с фаска. */
  profil(mat: Mat, cvyat: string, t: Tochka[], d: number, x = 0, y = 0, z = 0, o: Zavoy & { b?: number; dupki?: Tochka[][]; glad?: boolean } = {}) {
    const sh = new THREE.Shape();
    if (o.glad) sh.splineThru([...t.slice(1), t[0]].map((p) => new THREE.Vector2(...p)).reduce<THREE.Vector2[]>((a, p) => (a.push(p), a), []));
    else sh.setFromPoints(t.map((p) => new THREE.Vector2(...p)));
    for (const dup of o.dupki ?? []) sh.holes.push(new THREE.Path(dup.map((p) => new THREE.Vector2(...p))));
    const b = o.b ?? 0.012;
    const g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(0.001, d - 2 * b), bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 12 });
    g.translate(0, 0, -d / 2 + b);
    return this.geo(mat, cvyat, g, x, y, z, o);
  }

  /** Равнина с собствена рисунка, лице към +z. */
  risunka(k: HTMLCanvasElement, w: number, h: number, x: number, y: number, z: number, zav: Zavoy = {}, sveti = true) {
    const g = new THREE.PlaneGeometry(w, h);
    g.applyMatrix4(this.m.clone().multiply(matrica(x, y, z, zav, 1)));
    const me = new THREE.Mesh(g, this.o.mat.risunka(k, sveti));
    me.receiveShadow = !sveti;
    this.koren.add(me);
    return me;
  }

  /** Отделно движещо се тяло със свой строител; връща обекта за анимация. */
  grupa(x: number, y: number, z: number, fn: (s: Stroitel) => void, ry = 0): THREE.Group {
    const s = new Stroitel(this.o);
    fn(s);
    s.zavarshi();
    const vun = new THREE.Group();
    vun.applyMatrix4(this.m.clone().multiply(matrica(x, y, z, { ry }, 1)));
    vun.add(s.koren);
    this.koren.add(vun);
    return s.koren;
  }

  dvizhi(z: Zad) { this.o.zad.push(z); }

  zavarshi(): THREE.Group {
    this.kofi.forEach((gs, mat) => {
      const g = mergeGeometries(gs, false);
      gs.forEach((x) => x.dispose());
      if (!g) return;
      const me = new THREE.Mesh(g, this.o.mat.daj(mat));
      me.castShadow = !BEZ_SYANKA.includes(mat);
      me.receiveShadow = mat !== "svetlo";
      if (mat === "staklo") me.renderOrder = 2;
      me.name = mat;
      this.koren.add(me);
    });
    this.kofi.clear();
    return this.koren;
  }
}

function matrica(x: number, y: number, z: number, o: Zavoy, s: number) {
  return new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0, "YXZ")),
    new THREE.Vector3(s, s, s),
  );
}
