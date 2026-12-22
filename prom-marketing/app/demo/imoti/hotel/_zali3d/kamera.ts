/* Камерата: влизането през вратата и четирите гледки. „От входа“ е от височината на
   очите (1,6 m), „План“ гледа отвесно като чертеж, „Макет“ обикаля залата отвън,
   „От трибуната“ гледа към местата. Преходите са плавни, оглеждането е в граници. */

import * as THREE from "three";
import { oborudvane, VISOCHINA } from "./podredbi";
import { podium } from "./razmeri";
import type { ZalaKey } from "./tipove";

export type Gledka = "otzad" | "otgore" | "maket" | "tribuna";

export interface Poza {
  p: THREE.Vector3;
  yaw: number;
  pitch: number;
  fov: number;
}

/** Колко трае влизането (s) и кога се отваря вратата. */
export const VHOD = { obshto: 4.6, vrataOt: 0.35, vrataDo: 1.5, hodOt: 0.8 };
export const VRATA_UGAL = 1.62;
const OCHI = 1.6;

const ease = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
};
const kopie = (a: Poza): Poza => ({ p: a.p.clone(), yaw: a.yaw, pitch: a.pitch, fov: a.fov });
const RAD = Math.PI / 180;

/** Точката, към която гледа позата: отвън е на пода на залата, отвътре е на 6 m напред. */
function vzorKam(a: Poza) {
  const n = new THREE.Vector3(-Math.sin(a.yaw) * Math.cos(a.pitch), Math.sin(a.pitch), -Math.cos(a.yaw) * Math.cos(a.pitch));
  const dal = a.p.y > VISOCHINA ? (a.p.y - 0.9) / Math.max(0.2, -n.y) : 6;
  return a.p.clone().addScaledVector(n, dal);
}

/** Вертикален ъгъл на зрение, така че хоризонтално да се вижда достатъчно. */
function fovZa(aspekt: number, g: Gledka) {
  const otzad = g === "otzad";
  const hor = (aspekt < 1 ? (otzad ? 60 : 68) : otzad ? 74 : 80) * RAD;
  const v = (2 * Math.atan(Math.tan(hor / 2) / aspekt)) / RAD;
  return Math.min(84, Math.max(otzad ? 42 : 48, v));
}

export class Kamera {
  poza: Poza;
  baza: Poza;
  gledka: Gledka = "otzad";
  /** ъгълът на крилата на вратата (0 = затворена) */
  vrata = VRATA_UGAL;
  private zala: ZalaKey = "evropa";
  /** гърбът на последния зает ред: камерата застава зад него */
  private krai = 99;
  private vhodT = -1;
  private prehod: { ot: Poza; t: number } | null = null;
  /** макетът: азимут, височина и мащаб на обиколката */
  private orb = { a: 0.62, v: 0.72, k: 1 };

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

  /** Гледа ли се отвесно (тогава се показват размерите). */
  get planVidim() {
    return this.gledka === "otgore" && !this.vlizame && this.poza.pitch < -1.45;
  }

  /** Обиколката на макета: отстоянието се смята така, че цялата зала да се събере в кадъра. */
  private pozaMaket(): Poza {
    const { sh, d, cx } = oborudvane(this.zala);
    const fov = this.aspekt < 1 ? 30 : 26;
    const { a, v, k } = this.orb;
    const cel = new THREE.Vector3(cx, 0.9, d / 2);
    const pos = new THREE.Vector3(Math.sin(a) * Math.cos(v), Math.sin(v), Math.cos(a) * Math.cos(v));
    const napred = pos.clone().negate();
    const dyasno = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a));
    const gore = new THREE.Vector3().crossVectors(dyasno, napred);
    const tv = Math.tan((fov * RAD) / 2);
    const th = tv * this.aspekt;
    let r = 0;
    for (const x of [0, sh])
      for (const y of [0, VISOCHINA])
        for (const z of [0, d]) {
          const q = new THREE.Vector3(x, y, z).sub(cel);
          const dal = q.dot(napred);
          r = Math.max(r, Math.abs(q.dot(dyasno)) / (th * 0.92) - dal, Math.abs(q.dot(gore)) / (tv * 0.86) - dal);
        }
    // леко нагоре в кадъра: долу са бутоните
    cel.addScaledVector(gore, -tv * r * 0.07);
    return { p: cel.addScaledVector(pos, r * k * 1.08), yaw: a, pitch: -v, fov };
  }

  pozaZa(g: Gledka): Poza {
    const o = oborudvane(this.zala);
    const fov = fovZa(this.aspekt, g);
    if (g === "maket") return this.pozaMaket();
    if (g === "otgore") {
      const f = 16;
      const tv = Math.tan((f * RAD) / 2);
      // чертежът с размерите се побира между етикета горе и бутоните долу
      const k = o.golyama ? 1 : 0.68;
      const gore = 0.2 + 0.78 * k;
      const dolu = 0.2 + 0.98 * k;
      const lqvo = 0.2 + 1.02 * k;
      const vis = (o.d + gore + dolu) / (1 - 0.1 - 0.13);
      const h = Math.max(vis / 2 / tv, (o.sh + lqvo + 0.4) / 2 / (tv * this.aspekt));
      const celta = h * tv * 2;
      return { p: new THREE.Vector3(o.cx - (lqvo - 0.4) / 2, VISOCHINA + h, (o.d + dolu - gore) / 2 + celta * 0.015), yaw: 0, pitch: -Math.PI / 2, fov: f };
    }
    if (g === "tribuna") {
      const t = o.tribuna;
      const p = new THREE.Vector3(t.x + 0.05, 1.66 + (podium(this.zala)?.h ?? 0), t.z - 0.42);
      return { p, yaw: Math.atan2(-(o.cx - p.x), -(o.d * 0.55 - p.z)), pitch: -0.15, fov };
    }
    const z = Math.min(o.d - 0.32, this.krai + 2.3);
    return { p: new THREE.Vector3(o.cx, OCHI, z), yaw: 0, pitch: this.aspekt < 1 ? -0.1 : -0.045, fov };
  }

  private nachalo(): Poza {
    const o = oborudvane(this.zala);
    return { p: new THREE.Vector3(o.cx, OCHI, o.d + 0.2 + 4.6), yaw: 0, pitch: 0.05, fov: fovZa(this.aspekt, "otzad") };
  }

  zadaiZala(z: ZalaKey) {
    this.zala = z;
    if (this.vlizame) return; // пътят се смята наново всеки кадър
    this.gledka = "otzad";
    this.prehod = null;
    this.poza = this.pozaZa("otzad");
    this.baza = kopie(this.poza);
  }

  /** Последният зает ред се смени: „От входа“ го догонва. */
  zadaiKrai(z: number) {
    if (Math.abs(z - this.krai) < 0.01) return;
    const parvi = this.krai === 99;
    this.krai = z;
    if (this.vlizame || this.gledka !== "otzad") return;
    if (parvi) {
      this.poza = this.pozaZa("otzad");
      this.baza = kopie(this.poza);
    } else this.kam("otzad");
  }

  novAspekt(a: number) {
    this.aspekt = a;
    const p = this.pozaZa(this.gledka);
    if (this.gledka === "otgore" || this.gledka === "maket") {
      this.baza = p;
      if (!this.prehod) this.poza = kopie(p);
    } else {
      this.baza.fov = p.fov;
      this.poza.fov = p.fov;
    }
  }

  /** Пуска влизането през вратата отначало; vednaga = направо вътре. */
  vlez(vednaga = false) {
    this.prehod = null;
    this.gledka = "otzad";
    this.vhodT = this.namaleno || vednaga ? VHOD.obshto : 0;
  }

  kam(g: Gledka) {
    if (this.vlizame) return;
    this.gledka = g;
    if (g === "maket") this.orb = { a: 0.62, v: 0.72, k: 1 };
    const cel = this.pozaZa(g);
    // завъртането минава по късия път
    while (cel.yaw - this.poza.yaw > Math.PI) this.poza.yaw += 2 * Math.PI;
    while (this.poza.yaw - cel.yaw > Math.PI) this.poza.yaw -= 2 * Math.PI;
    this.baza = kopie(cel);
    if (this.namaleno) {
      this.poza = kopie(cel);
      this.prehod = null;
    } else this.prehod = { ot: kopie(this.poza), t: 0 };
  }

  /** Влачене: хоризонтално завъртане, вертикално (само с мишка) наклон. Макетът се обикаля. */
  vlachi(dx: number, dy: number, visochina: number) {
    if (this.vlizame) return;
    this.prehod = null;
    if (this.gledka === "maket") {
      this.orb.a -= (dx / Math.max(1, visochina)) * 3.2;
      this.orb.v = Math.min(1.35, Math.max(0.38, this.orb.v + (dy / Math.max(1, visochina)) * 2));
      this.poza = this.pozaMaket();
      this.baza = kopie(this.poza);
      return;
    }
    const k = ((this.poza.fov * RAD) / Math.max(1, visochina)) * 1.1;
    if (this.gledka === "otgore") {
      // чертежът се мести, не се върти
      const m = (this.poza.p.y - VISOCHINA) * k * 0.9;
      const o = oborudvane(this.zala);
      this.poza.p.x = Math.min(o.sh, Math.max(0, this.poza.p.x - dx * m));
      this.poza.p.z = Math.min(o.d, Math.max(0, this.poza.p.z - dy * m));
      return;
    }
    this.poza.yaw = Math.min(this.baza.yaw + 1.25, Math.max(this.baza.yaw - 1.25, this.poza.yaw + dx * k));
    this.poza.pitch = Math.min(Math.min(0.5, this.baza.pitch + 0.4), Math.max(Math.max(-1.45, this.baza.pitch - 0.5), this.poza.pitch + dy * k));
  }

  /** Приближаване (k < 1) или отдалечаване (k > 1) в граници; true — нещо се смени. */
  zumirai(k: number) {
    if (this.vlizame) return false;
    if (this.gledka === "maket") {
      const n = Math.min(1.08, Math.max(0.45, this.orb.k * k));
      if (Math.abs(n - this.orb.k) < 1e-3) return false;
      this.prehod = null;
      this.orb.k = n;
      this.poza = this.pozaMaket();
      this.baza = kopie(this.poza);
      return true;
    }
    const f = Math.min(this.baza.fov * 1.08, Math.max(this.baza.fov * (this.gledka === "otgore" ? 0.35 : 0.55), this.poza.fov * k));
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
      this.prehod.t = Math.min(1, this.prehod.t + dt / 1.7);
      const u = ease(this.prehod.t);
      const a = this.prehod.ot;
      const b = this.baza;
      // първо нагоре, после встрани: така не минава през стена
      const nagore = b.p.y > a.p.y + 1;
      const nadolu = a.p.y > b.p.y + 1;
      const uy = nagore ? u ** 0.55 : nadolu ? 1 - (1 - u) ** 0.55 : u;
      const ux = nagore ? u ** 1.7 : nadolu ? 1 - (1 - u) ** 1.7 : u;
      // зрителният ъгъл се мени по тангенса, за да не „подскача“ мащабът
      const tf = Math.tan((a.fov * RAD) / 2) ** (1 - u) * Math.tan((b.fov * RAD) / 2) ** u;
      const p = new THREE.Vector3(a.p.x + (b.p.x - a.p.x) * ux, a.p.y + (b.p.y - a.p.y) * uy, a.p.z + (b.p.z - a.p.z) * ux);
      let yaw = a.yaw + (b.yaw - a.yaw) * u;
      let pitch = a.pitch + (b.pitch - a.pitch) * u;
      if (nagore || nadolu || a.p.y > VISOCHINA) {
        // погледът следи точка в залата, за да не излезе тя от кадъра по пътя
        const q = vzorKam(a).lerp(vzorKam(b), u).sub(p);
        const hor = Math.hypot(q.x, q.z);
        const kray = Math.min(1, u * 8, (1 - u) * 8); // в двата края е точно зададената поза
        pitch += (Math.atan2(q.y, hor) - pitch) * kray;
        let dy = Math.atan2(-q.x, -q.z) - yaw;
        dy -= Math.round(dy / (2 * Math.PI)) * 2 * Math.PI;
        yaw += dy * kray * THREE.MathUtils.smoothstep(hor / q.length(), 0.08, 0.35);
      }
      this.poza = {
        p,
        yaw,
        pitch,
        fov: (2 * Math.atan(tf)) / RAD,
      };
      if (this.prehod.t >= 1) {
        this.poza = kopie(b);
        this.prehod = null;
      }
    }
    this.aplicirai();
    return { oshte: this.vlizame || this.prehod !== null, vlyazohme };
  }

  aplicirai() {
    const c = this.cam;
    const { p, yaw, pitch, fov } = this.poza;
    c.position.copy(p);
    c.rotation.set(pitch, yaw, 0, "YXZ");
    // отдалечената камера има нужда от по-далечна близка равнина (иначе фугите трептят)
    const near = p.y > VISOCHINA + 1 ? Math.max(0.5, (p.y - VISOCHINA) * 0.35) : 0.06;
    const far = p.y > VISOCHINA + 1 ? p.y + 60 : 60;
    if (c.fov !== fov || c.near !== near || c.far !== far) {
      c.fov = fov;
      c.near = near;
      c.far = far;
      c.updateProjectionMatrix();
    }
  }
}
