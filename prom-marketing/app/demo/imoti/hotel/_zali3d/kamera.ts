/* Камерата: влизането през вратата, гледните точки („Отзад“, „Отгоре“, „От трибуната“),
   оглеждането с влачене (в граници) и приближаването. */

import * as THREE from "three";
import { oborudvane, VISOCHINA } from "./podredbi";
import type { ZalaKey } from "./tipove";

export type Gledka = "otzad" | "otgore" | "tribuna";

export interface Poza {
  p: THREE.Vector3;
  yaw: number;
  pitch: number;
  fov: number;
}

/** Колко трае влизането (s) и кога се отваря вратата. */
export const VHOD = { obshto: 4.3, vrataOt: 0.4, vrataDo: 1.25, hodOt: 0.85 };
export const VRATA_UGAL = 1.85;

const ease = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
};
const kopie = (a: Poza): Poza => ({ p: a.p.clone(), yaw: a.yaw, pitch: a.pitch, fov: a.fov });

/** Вертикален ъгъл на зрение, така че хоризонтално да се вижда достатъчно.
    „Отзад“ е по-тесен: екранът и столовете пълнят кадъра (22.12.2026). */
function fovZa(aspekt: number, g: Gledka) {
  const otzad = g === "otzad";
  const hor = (aspekt < 1 ? (otzad ? 58 : 68) : otzad ? 72 : 80) * (Math.PI / 180);
  const v = 2 * Math.atan(Math.tan(hor / 2) / aspekt) * (180 / Math.PI);
  return Math.min(86, Math.max(otzad ? 42 : 48, v));
}

export class Kamera {
  poza: Poza;
  baza: Poza;
  gledka: Gledka = "otzad";
  /** ъгълът на крилата на вратата (0 = затворена) */
  vrata = VRATA_UGAL;
  private zala: ZalaKey = "evropa";
  /** гърбът на последния зает ред (z в метри): „Отзад“ застава точно зад него */
  private krai = 99;
  private vhodT = -1;
  private prehod: { ot: Poza; t: number } | null = null;

  constructor(
    private cam: THREE.PerspectiveCamera,
    private aspekt: number,
    private namaleno: boolean,
  ) {
    this.poza = this.pozaZa("otzad");
    this.baza = kopie(this.poza);
  }

  get vlizame() {
    return this.vhodT >= 0;
  }

  get tavanVidim() {
    return this.poza.p.y < VISOCHINA - 0.05;
  }

  pozaZa(g: Gledka): Poza {
    const o = oborudvane(this.zala);
    const fov = fovZa(this.aspekt, g);
    if (g === "otgore") {
      // гледа заетата част: при малко гости не остава празен под отпред
      const d = Math.min(o.d, this.krai + 2.2);
      const y = (o.golyama ? 10.8 : 7.6) * (0.4 + (0.6 * d) / o.d);
      const z = d + 0.6;
      return { p: new THREE.Vector3(o.cx, y, z), yaw: 0, pitch: -Math.atan2(y, z - d * 0.42), fov };
    }
    if (g === "tribuna") {
      const t = o.tribuna;
      const p = new THREE.Vector3(t.x + 0.05, 1.68, t.z - 0.48);
      return { p, yaw: Math.atan2(-(o.cx - p.x), -(o.d * 0.55 - p.z)), pitch: -0.13, fov };
    }
    const z = Math.min(o.d - (o.golyama ? 0.7 : 0.4), this.krai + 2.5);
    return { p: new THREE.Vector3(o.cx, 1.85, z), yaw: 0, pitch: -0.13, fov };
  }

  private nachalo(): Poza {
    const o = oborudvane(this.zala);
    return { p: new THREE.Vector3(o.cx, 1.62, o.d + 0.2 + 4.4), yaw: 0, pitch: 0.07, fov: fovZa(this.aspekt, "otzad") };
  }

  zadaiZala(z: ZalaKey) {
    this.zala = z;
    if (this.vlizame) return; // пътят се смята наново всеки кадър
    this.gledka = "otzad";
    this.prehod = null;
    this.poza = this.pozaZa("otzad");
    this.baza = kopie(this.poza);
  }

  /** Последният зает ред се смени: камерата „Отзад“ и „Отгоре“ го догонва. */
  zadaiKrai(z: number) {
    if (Math.abs(z - this.krai) < 0.01) return;
    const parvi = this.krai === 99;
    this.krai = z;
    if (this.vlizame || this.gledka === "tribuna") return;
    if (parvi) {
      this.poza = this.pozaZa("otzad");
      this.baza = kopie(this.poza);
    } else this.kam(this.gledka);
  }

  novAspekt(a: number) {
    this.aspekt = a;
    const f = fovZa(a, this.gledka);
    this.baza.fov = f;
    this.poza.fov = f;
  }

  /** Пуска влизането през вратата отначало; vednaga = направо вътре, без влизането. */
  vlez(vednaga = false) {
    this.prehod = null;
    this.gledka = "otzad";
    this.vhodT = this.namaleno || vednaga ? VHOD.obshto : 0;
  }

  kam(g: Gledka) {
    if (this.vlizame) return;
    this.gledka = g;
    const cel = this.pozaZa(g);
    this.baza = kopie(cel);
    if (this.namaleno) {
      this.poza = kopie(cel);
      this.prehod = null;
    } else this.prehod = { ot: kopie(this.poza), t: 0 };
  }

  /** Влачене: хоризонтално — завъртане, вертикално (само с мишка) — наклон. */
  vlachi(dx: number, dy: number, visochina: number) {
    if (this.vlizame) return;
    this.prehod = null;
    const k = ((this.poza.fov * Math.PI) / 180 / Math.max(1, visochina)) * 1.1;
    const lim = this.gledka === "otgore" ? 0.6 : 0.95;
    this.poza.yaw = Math.min(this.baza.yaw + lim, Math.max(this.baza.yaw - lim, this.poza.yaw + dx * k));
    this.poza.pitch = Math.min(Math.min(0.5, this.baza.pitch + 0.35), Math.max(Math.max(-1.45, this.baza.pitch - 0.4), this.poza.pitch + dy * k));
  }

  /** Приближаване (k < 1) или отдалечаване (k > 1) в граници; true — нещо се смени. */
  zumirai(k: number) {
    if (this.vlizame) return false;
    const f = Math.min(this.baza.fov * 1.08, Math.max(this.baza.fov * 0.55, this.poza.fov * k));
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
      const a = this.nachalo();
      const b = this.pozaZa("otzad");
      const u = ease((t - VHOD.hodOt) / (VHOD.obshto - VHOD.hodOt));
      this.poza = { p: a.p.clone().lerp(b.p, u), yaw: 0, pitch: a.pitch + (b.pitch - a.pitch) * u, fov: a.fov + (b.fov - a.fov) * u };
      if (t >= VHOD.obshto) {
        this.vhodT = -1;
        this.baza = kopie(b);
        this.poza = kopie(b);
        vlyazohme = true;
      }
    } else if (this.prehod) {
      this.prehod.t = Math.min(1, this.prehod.t + dt / 1.2);
      const u = ease(this.prehod.t);
      const a = this.prehod.ot;
      const b = this.baza;
      this.poza = {
        p: a.p.clone().lerp(b.p, u),
        yaw: a.yaw + (b.yaw - a.yaw) * u,
        pitch: a.pitch + (b.pitch - a.pitch) * u,
        fov: a.fov + (b.fov - a.fov) * u,
      };
      if (this.prehod.t >= 1) this.prehod = null;
    }
    this.aplicirai();
    return { oshte: this.vlizame || this.prehod !== null, vlyazohme };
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
