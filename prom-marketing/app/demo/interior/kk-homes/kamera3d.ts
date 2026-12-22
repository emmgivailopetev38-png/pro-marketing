// Камерата: „отгоре“ (орбита около апартамента без покрив), „разходка“
// (на 1,65 м, влачене = оглеждане, бутони и клавиши = ходене), полети до
// стаите (~1,2 s), преливане през бяло, когато между двете точки има стена,
// видео разходката стая по стая (lib/arh3d/film, ~22 s) и намалено движение.

import * as THREE from "three";
import { APARTAMENT, GLEDNI_TOCHKI, STAI_BUTONI, type StaiaBtn } from "./danni";
import type { Scena3DRezhim } from "./tipove";
import type { Zona } from "./sgrada3d";
import { ramkirai } from "@/lib/arh3d/ramka";
import { filmKadar } from "@/lib/arh3d/film";
import { dalzhina, kamStaiata, patDo, poPatya, type Tochka } from "@/lib/arh3d/pat";

export const OCHI = 1.65;
const T_POLET = 1.2;
const T_VIDEO = 22;
const FILM = STAI_BUTONI.map((b) => GLEDNI_TOCHKI[b.id]);
const T_PRELIV = 1.0;
const R_TYALO = 0.2;
export const FOV_OTGORE = 38;
// камерата гледа водоравно, а кадърът се мести надолу: стените остават отвесни
const IZMESTVANE = 0.1;

type Orbita = { cel: THREE.Vector3; theta: number; phi: number; r: number };
type Hod = { x: number; y: number; yaw: number; pitch: number };
export type Posoka = "lyavo" | "dyasno" | "napred" | "nazad";
export type Poza = { p: THREE.Vector3; q: THREE.Quaternion; fov: number; tavan: boolean; izm: number };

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
  const M = 0.1;
  for (const w of z.mebeli ?? []) if (x > w.x0 - M && x < w.x1 + M && y > w.y0 - M && y < w.y1 + M) return false;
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

export function izmesti(k: THREE.PerspectiveCamera, izm: number) {
  k.userData.izm = izm;
  const a = k.aspect;
  if (izm) k.setViewOffset(1000 * a, 1000, 0, izm * 1000, 1000 * a, 1000);
  else k.clearViewOffset();
  k.aspect = a;
  k.updateProjectionMatrix();
}

// ───────── позите ─────────

function pozaOrbita(o: Orbita): { p: THREE.Vector3; q: THREE.Quaternion } {
  const sp = Math.sin(o.phi);
  const p = new THREE.Vector3(o.cel.x + o.r * sp * Math.sin(o.theta), o.cel.y + o.r * Math.cos(o.phi), o.cel.z + o.r * sp * Math.cos(o.theta));
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(p, o.cel, UP));
  return { p, q };
}

function pozaHod(h: Hod): { p: THREE.Vector3; q: THREE.Quaternion } {
  return { p: new THREE.Vector3(h.x, OCHI, h.y), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(h.pitch, h.yaw, 0, "YXZ")) };
}

function hodOtTochki(poz: [number, number], gleda: [number, number]): Hod {
  return { x: poz[0], y: poz[1], yaw: Math.atan2(-(gleda[0] - poz[0]), -(gleda[1] - poz[1])), pitch: 0 };
}

export class Kamera {
  rezhim: Scena3DRezhim = "otgore";
  tavan = false;
  prelivAlfa = 0;
  aspekt = 1.6;
  zona: Zona = { stai: [], plaktni: [] };

  private orb: Orbita;
  private orbCel: Orbita;
  private rMax = 30;
  private hod: Hod = hodOtTochki(GLEDNI_TOCHKI.dnevna.poz, GLEDNI_TOCHKI.dnevna.gleda);
  private hodCel = { yaw: this.hod.yaw, pitch: this.hod.pitch };
  private zum = 1;
  private polet: { t: number; T?: number; f: (u: number) => void; krai: () => void } | null = null;
  private preliv: { t: number; skok: (() => void) | null } | null = null;
  private video: { s: "varvi" | "pauza"; t: number } | null = null;
  private videoSvarshi = false;
  private zhelano: "spryano" | "varvi" | "pauza" = "spryano";
  private drzhi = new Set<Posoka>();
  private posledna: StaiaBtn | null = null;
  private pipnato = false;
  private model: THREE.Vector3[] = [];

  constructor(
    public kam: THREE.PerspectiveCamera,
    aspekt: number,
    private namaleno: boolean,
    private naKraiVideo: () => void,
  ) {
    this.aspekt = aspekt;
    this.orb = this.orbitaObshta();
    this.orbCel = klon(this.orb);
    this.otOrbita(this.orb);
  }

  // ───────── настройки отвън ─────────

  // Макетът вече е построен: на изправен екран се отдалечаваме, докато влезе цял.
  zadaiModel(t: THREE.Vector3[]) {
    const parvi = this.model.length === 0;
    this.model = t;
    if (parvi) this.novAspekt(this.aspekt);
  }

  novAspekt(a: number) {
    this.aspekt = a;
    this.kam.aspect = a;
    izmesti(this.kam, this.kam.userData.izm ?? 0);
    if (this.rezhim === "otgore" && !this.pipnato && !this.polet && !this.video) {
      this.orb = this.orbitaObshta();
      this.orbCel = klon(this.orb);
    }
    this.prilozhi();
  }

  zadaiRezhim(r: Scena3DRezhim, animirai: boolean) {
    if (r === this.rezhim) return;
    this.rezhim = r;
    if (this.video) return;
    this.kamDoRezhim(animirai && !this.namaleno);
  }

  leti(staia: StaiaBtn, animirai: boolean) {
    this.posledna = staia;
    this.pipnato = true;
    if (this.video || this.preliv) return;
    const anim = animirai && !this.namaleno;
    this.polet = null;
    if (this.rezhim === "otgore") {
      const o = this.orbitaStaia(staia);
      if (!anim) this.postaviOrbita(o);
      else this.letiOrbita(o);
      return;
    }
    const t = GLEDNI_TOCHKI[staia];
    const h = hodOtTochki(t.poz, t.gleda);
    if (!anim) this.postaviHod(h);
    else if (vidimo(this.zona, this.hod.x, this.hod.y, h.x, h.y)) this.letiHod(h);
    else this.prelivDo(h);
  }

  zadaiVideo(v: "spryano" | "varvi" | "pauza", animirai: boolean) {
    this.zhelano = v;
    if (v === "pauza") {
      if (this.video) this.video.s = "pauza";
      return;
    }
    if (v === "spryano") {
      this.videoSvarshi = false;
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
    // ако междувременно е спряно или на пауза, преливането го зачита
    const start = () => {
      if (this.zhelano === "spryano") return;
      this.video = { s: this.zhelano === "pauza" ? "pauza" : "varvi", t: 0 };
      this.tavan = true;
    };
    if (!animirai || this.namaleno) start();
    else this.preliv = { t: 0, skok: start };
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
      return { p, q, fov: FOV_OTGORE, tavan: false, izm: 0 };
    }
    const t = GLEDNI_TOCHKI[kade];
    const { p, q } = pozaHod(hodOtTochki(t.poz, t.gleda));
    return { p, q, fov: this.fovHod(aspekt, 1), tavan: true, izm: IZMESTVANE };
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
      }
      akt = true;
    }
    if (this.video) {
      const v = this.video;
      if (v.s === "varvi") {
        v.t += dt;
        akt = true;
      }
      this.videoKadar();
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
      const u = Math.min(1, p.t / (p.T ?? T_POLET));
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
    if (hod !== 0) this.stapka(hod * 1.3 * dt);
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
    // отдалеч близката равнина отива напред: дълбочината стига и тънките фуги не трептят
    this.zadaiFov(FOV_OTGORE, clamp(o.r * 0.1, 0.05, 1.5));
  }

  private otHod(h: Hod) {
    const { p, q } = pozaHod(h);
    this.kam.position.copy(p);
    this.kam.quaternion.copy(q);
    this.zadaiFov(this.fovHod(), 0.05, IZMESTVANE);
  }

  private zadaiFov(f: number, blizo = 0.05, izm = 0) {
    if (Math.abs(this.kam.fov - f) > 1e-4 || this.kam.userData.izm !== izm || this.kam.aspect !== this.aspekt || Math.abs(this.kam.near - blizo) > 0.01) {
      this.kam.fov = f;
      this.kam.near = blizo;
      this.kam.aspect = this.aspekt;
      izmesti(this.kam, izm);
    }
  }

  orbitaObshta(aspekt = this.aspekt): Orbita {
    if (aspekt < 1.05 && this.model.length) {
      const { cel, r } = ramkirai(this.model, -0.24, 0.6, FOV_OTGORE, aspekt, 0.05);
      if (aspekt === this.aspekt) this.rMax = r * 1.5;
      return { cel, theta: -0.24, phi: 0.6, r };
    }
    const a = APARTAMENT;
    const cel = new THREE.Vector3((a.x0 + a.x1) / 2 - 0.1, 0.3, (a.y0 + a.y1) / 2 + 0.35);
    const R = 0.5 * Math.hypot(a.x1 - a.x0, a.y1 - a.y0) + 0.3;
    const tv = Math.tan((FOV_OTGORE * Math.PI) / 360);
    const r = (R / Math.min(tv, tv * aspekt)) * (aspekt < 1.05 ? 1.03 : 0.9);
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
    const i0: number = this.kam.userData.izm ?? 0;
    const i1 = tip === "nadolu" ? IZMESTVANE : 0;
    this.polet = {
      t: 0,
      f: (u) => {
        const uh = tip === "nadolu" ? 1 - (1 - u) * (1 - u) : u * u;
        const uv = tip === "nadolu" ? u * u : 1 - (1 - u) * (1 - u);
        this.kam.position.set(lerp(p0.x, p1.x, uh), lerp(p0.y, p1.y, uv), lerp(p0.z, p1.z, uh));
        this.kam.quaternion.slerpQuaternions(q0, q1, u);
        this.zadaiFov(lerp(f0, fov1, u), 0.05, lerp(i0, i1, u));
      },
      krai,
    };
  }

  private letiOrbita(o1: Orbita) {
    const o0 = klon(this.orb);
    const dt = kasoUgal(o1.theta - o0.theta);
    this.polet = {
      t: 0,
      f: (u) => this.otOrbita({ cel: o0.cel.clone().lerp(o1.cel, u), theta: o0.theta + dt * u, phi: lerp(o0.phi, o1.phi, u), r: lerp(o0.r, o1.r, u) }),
      krai: () => this.postaviOrbita(o1),
    };
  }

  private letiHod(h1: Hod) {
    const h0 = { ...this.hod };
    const dy = kasoUgal(h1.yaw - h0.yaw);
    this.polet = {
      t: 0,
      f: (w) => this.otHod({ x: lerp(h0.x, h1.x, w), y: lerp(h0.y, h1.y, w), yaw: h0.yaw + dy * w, pitch: lerp(h0.pitch, h1.pitch, w) }),
      krai: () => this.postaviHod(h1),
    };
  }

  // Допряна точка на пода: човекът отива дотам покрай мебелите и през вратите.
  otidi(x: number, y: number): boolean {
    if (this.rezhim !== "razhodka" || this.blokirano()) return false;
    const h0 = { ...this.hod };
    const pat = patDo((a, b) => hodimo(this.zona, a, b), [h0.x, h0.y], [x, y]);
    if (!pat || dalzhina(pat) < 0.15) return false;
    this.pipnato = true;
    const [kx, ky] = pat[pat.length - 1];
    if (this.namaleno) {
      this.postaviHod({ ...h0, x: kx, y: ky, yaw: kamStaiata((a, b) => hodimo({ ...this.zona, mebeli: [] }, a, b), kx, ky, h0.yaw) });
      return true;
    }
    const L = dalzhina(pat);
    // посоката на последните крачки решава накъде гледа накрая
    const bez = { ...this.zona, mebeli: [] };
    const predKraya = poPatya(pat, Math.max(0, L - 0.7));
    const posledna = L > 1.6 ? Math.atan2(-(kx - predKraya[0]), -(ky - predKraya[1])) : h0.yaw;
    const krayYaw = kamStaiata((a, b) => hodimo(bez, a, b), kx, ky, posledna);
    let yaw = h0.yaw;
    let predi = 0;
    this.polet = {
      t: 0,
      T: clamp(L / 1.7, 0.7, 7),
      f: (u) => {
        const s = u * L;
        const p = poPatya(pat, s);
        const n: Tochka = poPatya(pat, Math.min(L, s + 0.7));
        const dx = n[0] - p[0];
        const dy = n[1] - p[1];
        // при къса крачка погледът остава, накъдето си гледал
        if (L > 1.6 && s < L - 1.4 && Math.hypot(dx, dy) > 0.12) yaw += kasoUgal(Math.atan2(-dx, -dy) - yaw) * Math.min(1, (s - predi) * 2.2);
        const ostava = Math.min(1.4, L * 0.6);
        if (s > L - ostava) yaw += kasoUgal(krayYaw - yaw) * Math.min(1, (s - predi) / Math.max(0.02, L - predi));
        predi = s;
        this.otHod({ x: p[0], y: p[1], yaw, pitch: h0.pitch * (1 - u) });
      },
      krai: () => this.postaviHod({ x: kx, y: ky, yaw: krayYaw, pitch: 0 }),
    };
    return true;
  }

  // Преливане през топло бяло: скок в средата и леко влизане напред.
  private prelivDo(h: Hod) {
    this.preliv = {
      t: 0,
      skok: () => {
        const nazad = { ...h, x: h.x + Math.sin(h.yaw) * 0.45, y: h.y + Math.cos(h.yaw) * 0.45 };
        this.postaviHod(hodimo(this.zona, nazad.x, nazad.y) ? nazad : h);
        this.letiHod(h);
      },
    };
  }

  private videoKadar() {
    const v = this.video;
    if (!v) return;
    if (this.namaleno) {
      const i = Math.min(FILM.length - 1, Math.floor(v.t / (T_VIDEO / FILM.length)));
      this.otHod(hodOtTochki(FILM[i].poz, FILM[i].gleda));
      return;
    }
    const k = filmKadar(FILM, v.t, T_VIDEO);
    this.otHod(hodOtTochki([k.x, k.y], [k.gx, k.gy]));
    if (!this.preliv) this.prelivAlfa = k.alfa;
  }

  private slezVideo(anim: boolean) {
    this.prelivAlfa = 0;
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
