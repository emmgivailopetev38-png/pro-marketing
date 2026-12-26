// Камерата: „отгоре“ (орбита около къщата без покрив), „разходка“
// (на 1,65 м, влачене = оглеждане, бутони и клавиши = ходене), полети до
// стаите (~1,2 s), преливане през бяло, когато между двете точки има стена,
// видео разходката по VIDEO_PAT (Catmull-Rom, ~30 s) и намалено движение.

import * as THREE from "three";
import { KASHTA, GLEDNI_TOCHKI, VIDEO_PAT, type StaiaBtn } from "./danni";
import type { Scena3DRezhim } from "./tipove";
import type { Zona } from "./sgrada3d";

export const OCHI = 1.6;
const R_MEBEL = 0.1;
const T_POLET = 1.2;
const T_VIDEO = 36;
const T_PRELIV = 1.0;
const R_TYALO = 0.2;
export const FOV_OTGORE = 38;

type Orbita = { cel: THREE.Vector3; theta: number; phi: number; r: number };
type Hod = { x: number; y: number; yaw: number; pitch: number; vis?: number };
export type Posoka = "lyavo" | "dyasno" | "napred" | "nazad";
export type Poza = { p: THREE.Vector3; q: THREE.Quaternion; fov: number; tavan: boolean };

const UP = new THREE.Vector3(0, 1, 0);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const kasoUgal = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const ease = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const klon = (o: Orbita): Orbita => ({ cel: o.cel.clone(), theta: o.theta, phi: o.phi, r: o.r });

// ───────── зоната за ходене ─────────

function vStaia(z: Zona, x: number, y: number) {
  return z.stai.some((r) => x >= r.x0 - 1e-6 && x <= r.x1 + 1e-6 && y >= r.y0 - 1e-6 && y <= r.y1 + 1e-6);
}

export function hodimo(z: Zona, x: number, y: number): boolean {
  const R = R_TYALO;
  if (!vStaia(z, x - R, y) || !vStaia(z, x + R, y) || !vStaia(z, x, y - R) || !vStaia(z, x, y + R)) return false;
  for (const w of z.plaktni) if (x > w.x0 - R && x < w.x1 + R && y > w.y0 - R && y < w.y1 + R) return false;
  for (const w of z.mebeli ?? []) if (x > w.x0 - R_MEBEL && x < w.x1 + R_MEBEL && y > w.y0 - R_MEBEL && y < w.y1 + R_MEBEL) return false;
  return true;
}

// Има ли стена между две точки от плана (отсечка срещу правоъгълник).
export function vidimo(z: Zona, ax: number, ay: number, bx: number, by: number): boolean {
  const dx = bx - ax;
  const dy = by - ay;
  for (const w of z.plaktni) {
    let t0 = 0;
    let t1 = 1;
    let pres = true;
    for (const [p, q] of [
      [-dx, ax - w.x0],
      [dx, w.x1 - ax],
      [-dy, ay - w.y0],
      [dy, w.y1 - ay],
    ]) {
      if (Math.abs(p) < 1e-9) {
        if (q < 0) {
          pres = false;
          break;
        }
      } else {
        const t = q / p;
        if (p < 0) t0 = Math.max(t0, t);
        else t1 = Math.min(t1, t);
        if (t0 > t1) {
          pres = false;
          break;
        }
      }
    }
    if (pres) return false;
  }
  return true;
}

// ───────── позите ─────────

function pozaOrbita(o: Orbita): { p: THREE.Vector3; q: THREE.Quaternion } {
  const sp = Math.sin(o.phi);
  const p = new THREE.Vector3(o.cel.x + o.r * sp * Math.sin(o.theta), o.cel.y + o.r * Math.cos(o.phi), o.cel.z + o.r * sp * Math.cos(o.theta));
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(p, o.cel, UP));
  return { p, q };
}

function pozaHod(h: Hod): { p: THREE.Vector3; q: THREE.Quaternion } {
  return { p: new THREE.Vector3(h.x, h.vis ?? OCHI, h.y), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(h.pitch, h.yaw, 0, "YXZ")) };
}

function hodOtTochki(poz: [number, number], gleda: [number, number]): Hod {
  return { x: poz[0], y: poz[1], yaw: Math.atan2(-(gleda[0] - poz[0]), -(gleda[1] - poz[1])), pitch: -0.06 };
}

export class Kamera {
  rezhim: Scena3DRezhim = "otgore";
  tavan = false;
  prelivAlfa = 0;
  vrataU = 0; // колко е отворена входната врата (0–1)
  aspekt = 1.6;
  zona: Zona = { stai: [], plaktni: [] };

  private orb: Orbita;
  private orbCel: Orbita;
  private rMax = 30;
  private hod: Hod = hodOtTochki(GLEDNI_TOCHKI.dnevna.poz, GLEDNI_TOCHKI.dnevna.gleda);
  private hodCel = { yaw: this.hod.yaw, pitch: this.hod.pitch };
  private zum = 1;
  private polet: { t: number; f: (u: number) => void; krai: () => void; trae?: number } | null = null;
  private vlyazal = false;
  private prediBlizak: Hod | null = null;
  private preliv: { t: number; skok: (() => void) | null } | null = null;
  private video: { s: "varvi" | "pauza"; t: number; dir: THREE.Vector3 | null } | null = null;
  private videoSvarshi = false;
  private zhelano: "spryano" | "varvi" | "pauza" = "spryano";
  private drzhi = new Set<Posoka>();
  private posledna: StaiaBtn | null = null;
  private pipnato = false;
  private chakashta: StaiaBtn | null = null; // стая, натисната по време на преливане
  private videoChaka = false; // видеото е поискано, преливането към него още тече
  private pat: THREE.CatmullRomCurve3;
  private gled: THREE.CatmullRomCurve3;

  constructor(
    public kam: THREE.PerspectiveCamera,
    aspekt: number,
    private namaleno: boolean,
    private naKraiVideo: () => void,
  ) {
    this.aspekt = aspekt;
    this.orb = this.orbitaObshta();
    this.orbCel = klon(this.orb);
    this.pat = new THREE.CatmullRomCurve3(
      VIDEO_PAT.map((t) => new THREE.Vector3(t.poz[0], OCHI, t.poz[1])),
      false,
      "centripetal",
    );
    this.gled = new THREE.CatmullRomCurve3(
      VIDEO_PAT.map((t) => new THREE.Vector3(t.gleda[0], OCHI - 0.12, t.gleda[1])),
      false,
      "centripetal",
    );
    this.otOrbita(this.orb);
  }

  // ───────── настройки отвън ─────────

  novAspekt(a: number) {
    this.aspekt = a;
    this.kam.aspect = a;
    this.kam.updateProjectionMatrix();
    if (this.rezhim === "otgore" && !this.pipnato && !this.polet && !this.video) {
      this.orb = this.orbitaObshta();
      this.orbCel = klon(this.orb);
    }
    this.prilozhi();
  }

  zadaiRezhim(r: Scena3DRezhim, animirai: boolean) {
    if (r === this.rezhim) return;
    this.rezhim = r;
    // чакащото видео не се губи от смяна на изгледа (иначе бутонът стои на „Пауза“)
    if (this.video || this.videoChaka) return;
    this.chakashta = null;
    this.kamDoRezhim(animirai && !this.namaleno);
  }

  leti(staia: StaiaBtn, animirai: boolean) {
    this.posledna = staia;
    this.pipnato = true;
    if (this.video || this.videoChaka) return;
    // по време на преливане (и в първата секунда на входа) натискането се изпълнява след него
    if (this.preliv) {
      this.chakashta = staia;
      return;
    }
    const anim = animirai && !this.namaleno;
    if (this.rezhim === "otgore") {
      this.polet = null;
      const o = this.orbitaStaia(staia);
      if (!anim) this.postaviOrbita(o);
      else this.letiOrbita(o);
      return;
    }
    const t = GLEDNI_TOCHKI[staia];
    const h = hodOtTochki(t.poz, t.gleda);
    this.vlyazal = true;
    // докато камерата още слиза отвисоко, не се лети през покрива: направо преливане
    const visoko = this.kam.position.y > 2.6;
    // прекъснат полет ниско: тръгваме от мястото, където камерата е СЕГА, не от старта му
    if (this.polet && !visoko) this.postaviHod(this.hodOtKamera());
    if (!anim) {
      this.polet = null;
      this.vrataU = 1;
      this.tavan = true;
      this.zum = 1;
      this.postaviHod(h);
    } else if (!visoko && this.tavan && vidimo(this.zona, this.hod.x, this.hod.y, h.x, h.y)) {
      this.polet = null;
      this.vrataU = 1;
      this.zum = 1;
      this.letiHod(h);
    } else {
      // текущият полет (слизане, вход) продължава, докато екранът се покрие;
      // таванът и входната врата се сменят в скока, под покрития екран
      this.prelivDo(h, () => {
        this.tavan = true;
        this.vrataU = 1;
        this.zum = 1;
      });
    }
  }

  zadaiVideo(v: "spryano" | "varvi" | "pauza", animirai: boolean) {
    this.zhelano = v;
    if (v === "varvi") this.vrataU = 1; // видеото влиза през отворената входна врата
    if (v === "pauza") {
      if (this.video) this.video.s = "pauza";
      return;
    }
    if (v === "spryano") {
      this.videoSvarshi = false;
      this.videoChaka = false;
      if (this.video) {
        this.video = null;
        this.slezVideo(animirai);
      }
      return;
    }
    if (this.video) {
      this.video.s = "varvi";
      return;
    }
    if (this.videoSvarshi) return;
    this.polet = null;
    this.chakashta = null;
    // ако междувременно е спряно или на пауза, преливането го зачита
    const start = () => {
      this.videoChaka = false;
      if (this.zhelano === "spryano") return;
      this.video = { s: this.zhelano === "pauza" ? "pauza" : "varvi", t: 0, dir: null };
      this.tavan = true;
    };
    if (!animirai || this.namaleno) start();
    else {
      this.videoChaka = true;
      this.preliv = { t: 0, skok: start };
    }
  }

  drzhiPosoka(p: Posoka, on: boolean) {
    if (on) this.drzhi.add(p);
    else this.drzhi.delete(p);
  }

  pusniVsichko() {
    this.drzhi.clear();
  }

  blokirano() {
    return !!(this.polet || this.preliv || this.video);
  }

  vlachi(dx: number, dy: number, h: number) {
    if (this.blokirano()) return;
    this.pipnato = true;
    if (this.rezhim === "otgore") {
      this.orbCel.theta -= (dx / h) * Math.PI;
      this.orbCel.phi = clamp(this.orbCel.phi - (dy / h) * Math.PI * 0.8, 0.12, 1.36);
    } else {
      const f = (this.kam.fov * Math.PI) / 180;
      this.hodCel.yaw += (dx / h) * f;
      this.hodCel.pitch = clamp(this.hodCel.pitch + (dy / h) * f, -1.0, 0.85);
    }
  }

  zumirai(k: number): boolean {
    if (this.blokirano()) return false;
    this.pipnato = true;
    if (this.rezhim === "otgore") {
      const r = clamp(this.orbCel.r * k, 3.5, this.rMax);
      const promyana = Math.abs(r - this.orbCel.r) > 1e-4;
      this.orbCel.r = r;
      return promyana;
    }
    const z = clamp(this.zum * k, 0.6, 1.2);
    const promyana = Math.abs(z - this.zum) > 1e-4;
    this.zum = z;
    return promyana;
  }

  // Готова поза за снимка, без да мърда камерата на човека.
  pozaZaSnimka(kade: StaiaBtn | "otgore", aspekt: number): Poza {
    if (kade === "otgore") {
      const { p, q } = pozaOrbita(this.orbitaObshta(aspekt));
      return { p, q, fov: FOV_OTGORE, tavan: false };
    }
    const t = GLEDNI_TOCHKI[kade];
    const { p, q } = pozaHod(hodOtTochki(t.poz, t.gleda));
    return { p, q, fov: this.fovHod(aspekt, 1), tavan: true };
  }

  // ───────── кадърът ─────────

  // Връща true, докато нещо се движи (тогава кръгът на кадрите продължава).
  obnovi(dt: number): boolean {
    let akt = false;
    if (this.preliv) {
      const p = this.preliv;
      p.t += dt;
      const u = Math.min(1, p.t / T_PRELIV);
      if (p.skok && u >= 0.35) {
        const s = p.skok;
        p.skok = null;
        s();
      }
      this.prelivAlfa = u < 0.35 ? u / 0.35 : Math.max(0, 1 - (u - 0.35) / 0.65);
      if (u >= 1) {
        this.preliv = null;
        this.prelivAlfa = 0;
        const s = this.chakashta;
        this.chakashta = null;
        if (s && !this.video) this.leti(s, true);
      }
      akt = true;
    }
    if (this.video) {
      const v = this.video;
      if (v.s === "varvi") {
        v.t += dt;
        akt = true;
      }
      this.videoKadar(dt);
      if (v.t >= T_VIDEO) {
        this.video = null;
        this.videoSvarshi = true;
        this.slezVideo(true);
        this.naKraiVideo();
        return true;
      }
      return akt;
    }
    if (this.polet) {
      const p = this.polet;
      p.t += dt;
      const u = Math.min(1, p.t / (p.trae ?? T_POLET));
      p.f(ease(u));
      if (u >= 1) {
        this.polet = null;
        p.krai();
      }
      return true;
    }
    const k = 1 - Math.exp(-dt * 14);
    if (this.rezhim === "otgore") {
      if (this.drzhi.has("lyavo")) this.orbCel.theta += 1.3 * dt;
      if (this.drzhi.has("dyasno")) this.orbCel.theta -= 1.3 * dt;
      if (this.drzhi.has("napred")) this.orbCel.phi = clamp(this.orbCel.phi - 0.9 * dt, 0.12, 1.36);
      if (this.drzhi.has("nazad")) this.orbCel.phi = clamp(this.orbCel.phi + 0.9 * dt, 0.12, 1.36);
      const o = this.orb;
      const c = this.orbCel;
      o.theta += (c.theta - o.theta) * k;
      o.phi += (c.phi - o.phi) * k;
      o.r += (c.r - o.r) * k;
      o.cel.lerp(c.cel, k);
      const gotovo = Math.abs(c.theta - o.theta) < 1e-4 && Math.abs(c.phi - o.phi) < 1e-4 && Math.abs(c.r - o.r) < 1e-3 && o.cel.distanceTo(c.cel) < 1e-4;
      if (gotovo) this.orb = klon(c);
      this.otOrbita(this.orb);
      return akt || this.drzhi.size > 0 || !gotovo;
    }
    const h = this.hod;
    if (this.drzhi.has("lyavo")) this.hodCel.yaw += 1.3 * dt;
    if (this.drzhi.has("dyasno")) this.hodCel.yaw -= 1.3 * dt;
    const hod = (this.drzhi.has("napred") ? 1 : 0) - (this.drzhi.has("nazad") ? 1 : 0);
    if (hod !== 0) {
      this.stapka(hod * 1.3 * dt);
      this.izpravi();
    }
    h.yaw += (this.hodCel.yaw - h.yaw) * k;
    h.pitch += (this.hodCel.pitch - h.pitch) * k;
    const gotovo = Math.abs(this.hodCel.yaw - h.yaw) < 1e-4 && Math.abs(this.hodCel.pitch - h.pitch) < 1e-4;
    if (gotovo) {
      h.yaw = this.hodCel.yaw;
      h.pitch = this.hodCel.pitch;
    }
    this.otHod(h);
    return akt || this.drzhi.size > 0 || !gotovo;
  }

  prilozhi() {
    if (this.blokirano()) return;
    if (this.rezhim === "otgore") this.otOrbita(this.orb);
    else this.otHod(this.hod);
  }

  // ───────── вътрешни ─────────

  private stapka(s: number) {
    const h = this.hod;
    const fx = -Math.sin(h.yaw) * s;
    const fy = -Math.cos(h.yaw) * s;
    const z = this.zona;
    const sega = hodimo(z, h.x, h.y);
    if (hodimo(z, h.x + fx, h.y + fy) || !sega) {
      h.x += fx;
      h.y += fy;
    } else if (hodimo(z, h.x + fx, h.y)) h.x += fx;
    else if (hodimo(z, h.x, h.y + fy)) h.y += fy;
  }

  private fovHod(aspekt = this.aspekt, zum = this.zum) {
    const hf = (88 * Math.PI) / 180;
    const v = (2 * Math.atan(Math.tan(hf / 2) / Math.max(0.3, aspekt)) * 180) / Math.PI;
    return clamp(v, 52, 78) * zum;
  }

  private otOrbita(o: Orbita) {
    const { p, q } = pozaOrbita(o);
    this.kam.position.copy(p);
    this.kam.quaternion.copy(q);
    this.zadaiFov(FOV_OTGORE);
  }

  private otHod(h: Hod) {
    const { p, q } = pozaHod(h);
    this.kam.position.copy(p);
    this.kam.quaternion.copy(q);
    this.zadaiFov(this.fovHod());
  }

  private zadaiFov(f: number) {
    if (Math.abs(this.kam.fov - f) > 1e-4 || this.kam.aspect !== this.aspekt) {
      this.kam.fov = f;
      this.kam.aspect = this.aspekt;
      this.kam.updateProjectionMatrix();
    }
  }

  orbitaObshta(aspekt = this.aspekt): Orbita {
    const a = KASHTA;
    const cel = new THREE.Vector3((a.x0 + a.x1) / 2, 0.4, (a.y0 + a.y1) / 2);
    const R = 0.5 * Math.hypot(a.x1 - a.x0, a.y1 - a.y0) + 0.3;
    const tv = Math.tan((FOV_OTGORE * Math.PI) / 360);
    const r = (R / Math.min(tv, tv * aspekt)) * (aspekt < 1.05 ? 0.97 : 0.8);
    if (aspekt === this.aspekt) this.rMax = r * 1.7;
    return { cel, theta: -0.36, phi: 0.78, r };
  }

  private orbitaStaia(staia: StaiaBtn): Orbita {
    const t = GLEDNI_TOCHKI[staia];
    const dx = t.gleda[0] - t.poz[0];
    const dy = t.gleda[1] - t.poz[1];
    const l = Math.hypot(dx, dy) || 1;
    const k = Math.min(1.6, l / 2);
    const cel = new THREE.Vector3(t.poz[0] + (dx / l) * k, 0.8, t.poz[1] + (dy / l) * k);
    return { cel, theta: Math.atan2(-dx, -dy), phi: 0.62, r: 7.2 * Math.max(1, 1.3 / this.aspekt) };
  }

  private postaviOrbita(o: Orbita) {
    this.orb = o;
    this.orbCel = klon(o);
    this.otOrbita(o);
  }

  private postaviHod(h: Hod) {
    this.hod = { ...h };
    this.hodCel = { yaw: h.yaw, pitch: h.pitch };
    this.otHod(this.hod);
  }

  // Позата за ходене, прочетена от самата камера (по средата на полет).
  private hodOtKamera(): Hod {
    const e = new THREE.Euler().setFromQuaternion(this.kam.quaternion, "YXZ");
    return { x: this.kam.position.x, y: this.kam.position.z, yaw: e.y, pitch: clamp(e.x, -1, 0.85), vis: this.kam.position.y };
  }

  private kamDoRezhim(anim: boolean) {
    this.polet = null;
    this.preliv = null;
    this.prelivAlfa = 0;
    if (this.rezhim === "otgore") {
      const o = this.orbitaObshta();
      this.tavan = false;
      if (!anim) return this.postaviOrbita(o);
      const { p, q } = pozaOrbita(o);
      this.letiPoza(p, q, FOV_OTGORE, "nagore", () => this.postaviOrbita(o));
      return;
    }
    if (!this.vlyazal && !this.posledna) return this.vlez(anim);
    this.vrataU = 1;
    const s = this.posledna ?? "dnevna";
    const h = hodOtTochki(GLEDNI_TOCHKI[s].poz, GLEDNI_TOCHKI[s].gleda);
    if (!anim) {
      this.tavan = true;
      return this.postaviHod(h);
    }
    const { p, q } = pozaHod(h);
    this.letiPoza(p, q, this.fovHod(), "nadolu", () => {
      this.tavan = true;
      this.postaviHod(h);
    });
  }

  // Полет между произволни пози: при „nadolu“ първо се приближава, после слиза.
  private letiPoza(p1: THREE.Vector3, q1: THREE.Quaternion, fov1: number, tip: "nadolu" | "nagore", krai: () => void) {
    const p0 = this.kam.position.clone();
    const q0 = this.kam.quaternion.clone();
    const f0 = this.kam.fov;
    this.polet = {
      t: 0,
      f: (u) => {
        const uh = tip === "nadolu" ? 1 - (1 - u) * (1 - u) : u * u;
        const uv = tip === "nadolu" ? u * u : 1 - (1 - u) * (1 - u);
        this.kam.position.set(lerp(p0.x, p1.x, uh), lerp(p0.y, p1.y, uv), lerp(p0.z, p1.z, uh));
        this.kam.quaternion.slerpQuaternions(q0, q1, u);
        this.zadaiFov(lerp(f0, fov1, u));
      },
      krai,
    };
  }

  private letiOrbita(o1: Orbita) {
    const o0 = klon(this.orb);
    const dt = kasoUgal(o1.theta - o0.theta);
    this.polet = {
      t: 0,
      f: (u) => {
        // текущата орбита се помни на всеки кадър: прекъснат полет продължава оттук
        this.orb = { cel: o0.cel.clone().lerp(o1.cel, u), theta: o0.theta + dt * u, phi: lerp(o0.phi, o1.phi, u), r: lerp(o0.r, o1.r, u) };
        this.otOrbita(this.orb);
      },
      krai: () => this.postaviOrbita(o1),
    };
  }

  private letiHod(h1: Hod, zum1 = 1) {
    const h0 = { ...this.hod };
    const z0 = this.zum;
    const dy = kasoUgal(h1.yaw - h0.yaw);
    this.polet = {
      t: 0,
      f: (w) => {
        this.zum = lerp(z0, zum1, w);
        this.otHod({ x: lerp(h0.x, h1.x, w), y: lerp(h0.y, h1.y, w), yaw: h0.yaw + dy * w, pitch: lerp(h0.pitch, h1.pitch, w), vis: lerp(h0.vis ?? OCHI, h1.vis ?? OCHI, w) });
      },
      krai: () => {
        this.zum = zum1;
        this.postaviHod(h1);
      },
    };
  }

  private izpravi() {
    const h = this.hod;
    if (h.vis !== undefined) h.vis = Math.abs(h.vis - OCHI) < 0.01 ? undefined : lerp(h.vis, OCHI, 0.12);
    if (Math.abs(this.zum - 1) > 0.01 && this.zum < 1) this.zum = lerp(this.zum, 1, 0.12);
  }

  // Началото на разходката: отвън пред входа, вратата се отваря, влизаш.
  private vlez(anim: boolean) {
    this.vlyazal = true;
    const kraj = hodOtTochki([3.3, 4.62], [5.7, 5.0]);
    kraj.pitch = -0.03;
    if (!anim) {
      this.vrataU = 1;
      this.tavan = true;
      return this.postaviHod(kraj);
    }
    const start = hodOtTochki([-2.5, 4.52], [3, 4.64]);
    start.pitch = 0;
    const dy = kasoUgal(kraj.yaw - start.yaw);
    this.vrataU = 0;
    this.preliv = {
      t: 0,
      skok: () => {
        this.tavan = true;
        this.postaviHod(start);
        this.polet = {
          t: 0,
          trae: 6.4,
          f: (u) => {
            this.vrataU = clamp((u - 0.12) / 0.38, 0, 1);
            const w = clamp((u - 0.14) / 0.86, 0, 1);
            const z = clamp((u - 0.62) / 0.38, 0, 1);
            this.otHod({ x: lerp(start.x, kraj.x, w), y: lerp(start.y, kraj.y, w), yaw: start.yaw + dy * z * z, pitch: lerp(start.pitch, kraj.pitch, z) });
          },
          krai: () => {
            this.vrataU = 1;
            this.postaviHod(kraj);
          },
        };
      },
    };
  }

  // Докосване по пода: отиваш там (ако между двете точки има стена, с преливане).
  otidi(x: number, y: number): boolean {
    if (this.blokirano() || this.rezhim !== "razhodka" || !hodimo(this.zona, x, y)) return false;
    this.pipnato = true;
    const h: Hod = { x, y, yaw: this.hodCel.yaw, pitch: clamp(this.hodCel.pitch, -0.2, 0.1) };
    if (vidimo(this.zona, this.hod.x, this.hod.y, x, y)) this.letiHod(h);
    else this.prelivDo(h);
    return true;
  }

  // Отива в точка и гледа към друга (за тесни помещения с подбрана гледна точка).
  otidiSPogled(poz: [number, number], gleda: [number, number], pitch: number, zum: number): boolean {
    if (this.blokirano() || this.rezhim !== "razhodka") return false;
    this.pipnato = true;
    const h = hodOtTochki(poz, gleda);
    h.pitch = pitch;
    h.vis = 1.55;
    if (vidimo(this.zona, this.hod.x, this.hod.y, h.x, h.y)) this.letiHod(h, zum);
    else {
      this.zum = zum;
      this.prelivDo(h);
    }
    return true;
  }

  // Близък план: приближава към точката (без да минава през стена) и гледа в нея.
  priblizhi(t: THREE.Vector3): boolean {
    if (this.blokirano() || this.rezhim !== "razhodka") return false;
    const h0 = this.hod;
    const dx = t.x - h0.x;
    const dz = t.z - h0.y;
    const l = Math.hypot(dx, dz) || 1;
    const cel = Math.max(0, l - 0.85);
    let s = 0;
    while (s + 0.05 <= cel && hodimo(this.zona, h0.x + (dx / l) * (s + 0.05), h0.y + (dz / l) * (s + 0.05))) s += 0.05;
    const x = h0.x + (dx / l) * s;
    const y = h0.y + (dz / l) * s;
    const vis = clamp(lerp(OCHI, t.y + 0.3, 0.8), 0.7, OCHI);
    const ost = Math.hypot(t.x - x, t.z - y) || 1;
    const h: Hod = { x, y, yaw: Math.atan2(-(t.x - x), -(t.z - y)), pitch: clamp(Math.atan2(t.y - vis, ost), -1, 0.6), vis };
    this.pipnato = true;
    if (!this.prediBlizak) this.prediBlizak = { ...h0, yaw: this.hodCel.yaw, pitch: this.hodCel.pitch, vis: undefined };
    this.letiHod(h, clamp(ost / 1.25, 0.72, 0.9));
    return true;
  }

  // Край на близкия план: обратно там, откъдето гледаше.
  otdrapni() {
    const h = this.prediBlizak;
    this.prediBlizak = null;
    if (h && this.rezhim === "razhodka" && !this.blokirano()) this.letiHod(h, 1);
  }

  zabraviBlizak() {
    this.prediBlizak = null;
  }

  get vHod() {
    return this.rezhim === "razhodka" && !this.video && !this.polet && !this.preliv;
  }

  // Преливане през топло бяло: скок в средата и леко влизане напред.
  private prelivDo(h: Hod, podPokrito?: () => void) {
    this.preliv = {
      t: 0,
      skok: () => {
        podPokrito?.();
        const nazad = { ...h, x: h.x + Math.sin(h.yaw) * 0.45, y: h.y + Math.cos(h.yaw) * 0.45 };
        this.postaviHod(hodimo(this.zona, nazad.x, nazad.y) ? nazad : h);
        this.letiHod(h);
      },
    };
  }

  private videoKadar(dt: number) {
    const v = this.video;
    if (!v) return;
    const N = VIDEO_PAT.length;
    if (this.namaleno) {
      const i = Math.min(N - 1, Math.floor(v.t / (T_VIDEO / N)));
      const t = VIDEO_PAT[i];
      this.otHod(hodOtTochki(t.poz, t.gleda));
      return;
    }
    const x = clamp(v.t / T_VIDEO, 0, 1);
    const u = 0.75 * x + 0.25 * (0.5 - 0.5 * Math.cos(Math.PI * x));
    const p = this.pat.getPoint(u, new THREE.Vector3()); // по точки, не по дължина: позицията и погледът вървят заедно
    const g = this.gled.getPoint(u, new THREE.Vector3());
    const dir = g.sub(p);
    if (dir.lengthSq() < 1e-6) dir.set(0, 0, -1);
    dir.normalize();
    if (!v.dir) v.dir = dir.clone();
    else v.dir.lerp(dir, 1 - Math.exp(-dt * 2.2)).normalize();
    this.kam.position.copy(p);
    this.kam.up.copy(UP);
    this.kam.lookAt(p.clone().add(v.dir));
    this.zadaiFov(this.fovHod());
  }

  private slezVideo(anim: boolean) {
    if (this.rezhim === "razhodka") {
      const e = new THREE.Euler().setFromQuaternion(this.kam.quaternion, "YXZ");
      this.tavan = true;
      this.postaviHod({ x: this.kam.position.x, y: this.kam.position.z, yaw: e.y, pitch: clamp(e.x, -1, 0.85) });
      return;
    }
    const o = this.orbitaObshta();
    this.tavan = false;
    if (!anim || this.namaleno) return this.postaviOrbita(o);
    const { p, q } = pozaOrbita(o);
    this.letiPoza(p, q, FOV_OTGORE, "nagore", () => this.postaviOrbita(o));
  }
}
