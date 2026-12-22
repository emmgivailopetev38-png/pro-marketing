/* Камерата: влизането през вратата, разходката по пода на височината на очите, гледните точки
   („От вратата“, „Последен ред“, „От сцената“, „Отгоре“), оглеждането и приближаването. */

import * as THREE from "three";
import { Hod, kamUgal } from "./detail/hod";
import type { XZ } from "./detail/pat";
import { oborudvane, VISOCHINA } from "./podredbi";
import type { ZalaKey } from "./tipove";

export type Gledka = "otzad" | "red" | "tribuna" | "otgore";

export interface Poza {
  p: THREE.Vector3;
  yaw: number;
  pitch: number;
  fov: number;
}

/** Височината на очите: прав и седнал. */
export const OCHI = 1.6;
export const SEDNAL = 1.24;
/** Колко трае влизането (s) и кога се отваря вратата. */
export const VHOD = { obshto: 4.6, vrataOt: 0.45, vrataDo: 1.75, hodOt: 1.05 };
export const VRATA_UGAL = 1.62;

const ease = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * t * (t * (t * 6 - 15) + 10);
};
const kopie = (a: Poza): Poza => ({ p: a.p.clone(), yaw: a.yaw, pitch: a.pitch, fov: a.fov });

/** Вертикален ъгъл на зрение за нормален хоризонтален (като обектив 24–28 mm). */
function fovZa(aspekt: number) {
  const hor = (aspekt < 1 ? 53 : 73) * (Math.PI / 180);
  const v = 2 * Math.atan(Math.tan(hor / 2) / aspekt) * (180 / Math.PI);
  return Math.min(74, Math.max(44, v));
}

export class Kamera {
  poza: Poza;
  baza: Poza;
  gledka: Gledka | null = "otzad";
  /** ъгълът на крилата на вратата (0 = затворена) */
  vrata = VRATA_UGAL;
  private zala: ZalaKey;
  private vhodT = -1;
  private prehod: { ot: Poza; t: number } | null = null;
  private hod: { h: Hod; ot: Poza; cel: Poza } | null = null;
  /** мястото за „Последен ред“ — подава го моторът според подредбата */
  red: XZ | null = null;

  constructor(
    private cam: THREE.PerspectiveCamera,
    private aspekt: number,
    private namaleno: boolean,
    zala: ZalaKey,
  ) {
    this.zala = zala;
    this.poza = this.pozaZa("otzad");
    this.baza = kopie(this.poza);
  }

  get vlizame() {
    return this.vhodT >= 0;
  }

  /** Още стоим пред затворената врата. */
  get predVratata() {
    return this.vlizame && this.vhodT < VHOD.vrataOt;
  }

  get tavanVidim() {
    return this.poza.p.y < VISOCHINA - 0.05;
  }

  /** На нивото на очите ли сме (тогава има точки по пода и пълно оглеждане). */
  get dolu() {
    return this.poza.p.y < 2;
  }

  pozaZa(g: Gledka): Poza {
    const o = oborudvane(this.zala);
    const fov = fovZa(this.aspekt);
    const kam = (p: THREE.Vector3, x: number, y: number, z: number): Poza => {
      const dx = x - p.x;
      const dz = z - p.z;
      return { p, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(y - p.y, Math.hypot(dx, dz)), fov };
    };
    if (g === "otgore") {
      const y = o.golyama ? 10.8 : 7.6;
      const z = o.d + 0.6;
      const f = Math.max(fov, this.aspekt < 1 ? 74 : 50);
      return { p: new THREE.Vector3(o.cx, y, z), yaw: 0, pitch: -Math.atan2(y, z - o.d * (this.aspekt < 1 ? 0.54 : 0.42)), fov: f };
    }
    if (g === "tribuna") {
      const t = o.tribuna;
      return kam(new THREE.Vector3(t.x - 0.08, OCHI + 0.02, t.z - 0.36), o.cx + o.sh * 0.04, 1.12, o.d * 0.72);
    }
    if (g === "red" && this.red) return kam(new THREE.Vector3(this.red.x, SEDNAL, this.red.z), o.cx, o.golyama ? 1.42 : 1.36, 0);
    // току до вратата, към екрана
    return kam(new THREE.Vector3(o.cx, OCHI, o.d - (o.golyama ? 0.95 : 0.62)), o.cx, o.golyama ? 0.86 : 0.8, 0);
  }

  private nachalo(): Poza {
    const o = oborudvane(this.zala);
    return { p: new THREE.Vector3(o.cx, OCHI, o.d + 0.2 + 3.7), yaw: 0, pitch: 0.02, fov: fovZa(this.aspekt) };
  }

  private spri() {
    this.prehod = null;
    this.hod = null;
  }

  zadaiZala(z: ZalaKey) {
    this.zala = z;
    if (this.vlizame) return; // пътят се смята наново всеки кадър
    this.spri();
    this.gledka = "otzad";
    this.poza = this.pozaZa("otzad");
    this.baza = kopie(this.poza);
  }

  novAspekt(a: number) {
    this.aspekt = a;
    const f = this.gledka === "otgore" ? this.pozaZa("otgore").fov : fovZa(a);
    this.baza.fov = f;
    this.poza.fov = f;
  }

  /** Пуска влизането през вратата отначало. */
  vlez() {
    this.spri();
    this.gledka = "otzad";
    this.vhodT = this.namaleno ? VHOD.obshto : 0;
  }

  /** Към гледна точка; pat — ако може да се стигне пеша. */
  kam(g: Gledka, pat: XZ[] | null) {
    if (this.vlizame) return;
    this.gledka = g;
    this.trgni(this.pozaZa(g), pat);
  }

  /** Пеша до точка от пода; гледаш натам, накъдето вече гледаш. */
  idi(k: XZ, pat: XZ[] | null) {
    if (this.vlizame) return;
    const gore = !this.dolu;
    this.gledka = null;
    const f = fovZa(this.aspekt);
    this.trgni({ p: new THREE.Vector3(k.x, OCHI, k.z), yaw: this.poza.yaw, pitch: gore ? -0.04 : Math.max(-0.2, Math.min(0.12, this.poza.pitch)), fov: Math.min(this.poza.fov, f) < f * 0.9 && !gore ? this.poza.fov : f }, pat);
  }

  private trgni(cel: Poza, pat: XZ[] | null) {
    this.spri();
    cel.yaw = kamUgal(this.poza.yaw, cel.yaw);
    this.baza = kopie(cel);
    if (this.namaleno) this.poza = kopie(cel);
    else if (pat && pat.length > 1 && this.dolu && cel.p.y < 2) this.hod = { h: new Hod(pat), ot: kopie(this.poza), cel };
    else this.prehod = { ot: kopie(this.poza), t: 0 };
  }

  /** Влачене: хоризонтално — завъртане, вертикално (само с мишка) — наклон. */
  vlachi(dx: number, dy: number, visochina: number) {
    if (this.vlizame) return;
    this.prehod = null;
    const k = ((this.poza.fov * Math.PI) / 180 / Math.max(1, visochina)) * 1.1;
    this.zavarti(dx * k, dy * k);
  }

  zavarti(dy: number, dp: number) {
    if (this.vlizame) return;
    const { poza, baza } = this;
    if (this.gledka === "otgore") {
      poza.yaw = Math.min(baza.yaw + 0.6, Math.max(baza.yaw - 0.6, poza.yaw + dy));
      poza.pitch = Math.min(baza.pitch + 0.35, Math.max(-1.45, poza.pitch + dp));
    } else {
      // на нивото на очите: пълен кръг; ако вървим, главата се върти свободно
      poza.yaw += dy;
      poza.pitch = Math.min(0.75, Math.max(-0.95, poza.pitch + dp));
      if (this.hod) {
        this.hod.ot.yaw += dy;
        this.hod.cel.yaw = this.hod.ot.yaw;
        this.hod.ot.pitch = this.hod.cel.pitch = poza.pitch;
      }
    }
  }

  /** Приближаване (k < 1) или отдалечаване (k > 1) в граници; true — нещо се смени. */
  zumirai(k: number) {
    if (this.vlizame) return false;
    const f = Math.min(this.baza.fov * 1.08, Math.max(this.baza.fov * 0.5, this.poza.fov * k));
    if (Math.abs(f - this.poza.fov) < 1e-3) return false;
    this.poza.fov = f;
    return true;
  }

  /** Стъпка; връща още ли се движи и дали влизането свърши точно сега. */
  obnovi(dt: number): { oshte: boolean; vlyazohme: boolean } {
    let vlyazohme = false;
    if (this.vlizame) {
      this.vhodT = Math.min(VHOD.obshto, this.vhodT + dt);
      const t = this.vhodT;
      this.vrata = VRATA_UGAL * ease((t - VHOD.vrataOt) / (VHOD.vrataDo - VHOD.vrataOt));
      const b = this.pozaZa("otzad");
      this.poza = smesi(this.nachalo(), b, ease((t - VHOD.hodOt) / (VHOD.obshto - VHOD.hodOt)));
      if (t >= VHOD.obshto) {
        this.vhodT = -1;
        this.baza = kopie(b);
        this.poza = kopie(b);
        vlyazohme = true;
      }
    } else if (this.hod) {
      const { h, ot, cel } = this.hod;
      const s = h.stapka(dt);
      const u = ease(Math.max(0, (s.u - 0.1) / 0.9));
      this.poza = smesi(ot, cel, u);
      this.poza.p.set(s.p.x, ot.p.y + (cel.p.y - ot.p.y) * ease((s.u - 0.55) / 0.45), s.p.z);
      if (s.kray) {
        this.poza = kopie(cel);
        this.hod = null;
      }
    } else if (this.prehod) {
      this.prehod.t = Math.min(1, this.prehod.t + dt / 1.4);
      this.poza = smesi(this.prehod.ot, this.baza, ease(this.prehod.t));
      if (this.prehod.t >= 1) this.prehod = null;
    }
    this.aplicirai();
    return { oshte: this.vlizame || this.prehod !== null || this.hod !== null, vlyazohme };
  }

  aplicirai() {
    const c = this.cam;
    const { p, yaw, pitch, fov } = this.poza;
    c.position.copy(p);
    c.rotation.set(pitch, yaw, 0, "YXZ");
    if (c.fov !== fov) {
      c.fov = fov;
      c.updateProjectionMatrix();
    }
  }
}


const smesi = (a: Poza, b: Poza, u: number): Poza => ({
  p: a.p.clone().lerp(b.p, u),
  yaw: a.yaw + (b.yaw - a.yaw) * u,
  pitch: a.pitch + (b.pitch - a.pitch) * u,
  fov: a.fov + (b.fov - a.fov) * u,
});
