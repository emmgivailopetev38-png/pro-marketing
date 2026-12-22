/* Двигателят: рендерер, сцена, рисуване само при нужда (бърз кадър при движение, натрупване в
   покой), вход, пауза извън екрана и пълно освобождаване. Залата е в detail/zalata.ts,
   светлината и кадрите — в detail/risuvach.ts. */

import * as THREE from "three";
import { Markeri } from "./detail/markeri";
import { Risuvach } from "./detail/risuvach";
import { Vhod } from "./detail/vhod";
import { Zalata } from "./detail/zalata";
import { Kamera, type Gledka } from "./kamera";
import type { Ekstri, PodredbaKey, ZalaKey } from "./tipove";

export interface MotorCb {
  gotovo: () => void;
  greshka: () => void;
  /** човекът тръгна сам по пода — никоя гледна точка не е избрана */
  svoboden?: () => void;
}

export interface Sastoyanie {
  zala: ZalaKey;
  podredba: PodredbaKey;
  gosti: number;
  ekstri: Ekstri;
}

/** Колко време след последното движение започва изчистването на картината (s). */
const POKOY = 0.12;

export class Motor {
  private r: THREE.WebGLRenderer;
  private scena = new THREE.Scene();
  private cam: THREE.PerspectiveCamera;
  private kam: Kamera;
  private ris: Risuvach;
  private mark = new Markeri();
  private vh: Vhod;
  private z: Zalata | null = null;
  private raf = 0;
  private predishno = 0;
  private mrtav = false;
  private vidimo = true;
  private chaka = false;
  private mebeliDvizhat = false;
  /** нещо се промени и трябва нов бърз кадър */
  private mrasno = true;
  private tiho = 0;
  private bavni = 0;
  private pechen = true;
  private w = 1;
  private h = 1;
  private dpr: number;
  private telefon: boolean;
  private namaleno: boolean;
  private ro: ResizeObserver;
  private io: IntersectionObserver;
  private lach = new THREE.Raycaster();

  constructor(
    private holder: HTMLElement,
    private cb: MotorCb,
    klas: string,
    zala: ZalaKey,
  ) {
    this.telefon = window.matchMedia("(pointer: coarse)").matches || Math.min(window.screen.width, window.screen.height) < 700;
    this.namaleno = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // хвърля, ако няма WebGL — компонентът го хваща и показва снимката
    this.r = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
    const r = this.r;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.telefon ? 1.5 : 1.75);
    r.setPixelRatio(this.dpr);
    r.debug.checkShaderErrors = process.env.NODE_ENV !== "production" && !window.location.search.includes("merene");
    r.outputColorSpace = THREE.SRGBColorSpace;
    const c = r.domElement;
    c.className = klas;
    c.style.touchAction = "pan-y";
    c.tabIndex = 0;
    c.setAttribute("role", "application");
    c.setAttribute("aria-label", "3D разходка в конферентната зала. Плъзни, за да се огледаш, докосни пода, за да отидеш там. Със стрелките също става.");
    holder.appendChild(c);
    const rect = holder.getBoundingClientRect();
    this.w = Math.max(1, Math.round(rect.width));
    this.h = Math.max(1, Math.round(rect.height));
    r.setSize(this.w, this.h, false);

    this.cam = new THREE.PerspectiveCamera(55, this.w / this.h, 0.06, 60);
    this.kam = new Kamera(this.cam, this.w / this.h, this.namaleno, zala);
    this.scena.background = new THREE.Color("#d9d2c6");
    this.ris = new Risuvach(r, this.scena, this.cam, this.telefon);
    this.ris.razmer(Math.round(this.w * this.dpr), Math.round(this.h * this.dpr));
    this.scena.add(this.ris.svetlini, this.mark.mesh);

    this.vh = new Vhod(c, {
      vlachi: (dx, dy) => {
        this.kam.vlachi(dx, dy, this.h);
        this.poiskai();
      },
      zumirai: (k) => {
        const da = this.kam.zumirai(k);
        if (da) this.poiskai();
        return da;
      },
      dokosni: (x, y) => this.dokosni(x, y),
      nad: (x, y) => this.nad(x, y),
      klavish: (k) => this.klavish(k),
      nachalo: () => undefined,
    });
    c.addEventListener("webglcontextlost", this.izguben);
    this.ro = new ResizeObserver(() => this.prerazmeri());
    this.ro.observe(holder);
    this.io = new IntersectionObserver((e) => {
      this.vidimo = e.some((x) => x.isIntersecting);
      if (this.vidimo && this.chaka) {
        this.chaka = false;
        this.planirai();
      }
    });
    this.io.observe(holder);
    if (window.location.search.includes("zali3dtest")) (window as unknown as { __zali3d?: Motor }).__zali3d = this;
  }

  // ───────── пропсовете ─────────

  zadai(s: Sastoyanie) {
    if (this.mrtav) return;
    if (!this.z || this.z.key !== s.zala) this.postroiZala(s.zala);
    const z = this.z!;
    z.zadai(s.podredba, s.gosti, s.ekstri);
    this.mark.zadai(z.tochki);
    this.kam.red = z.red;
    this.mebeliDvizhat = true;
    this.pechen = false;
    this.ris.novPod();
    // ако вече седим на последния ред или мебел ни е на пътя — преместваме се
    if (this.kam.gledka === "red") this.gledka("red");
    else if (this.kam.gledka === null && this.kam.dolu && !z.pod.svoboden({ x: this.kam.poza.p.x, z: this.kam.poza.p.z })) this.gledka("otzad");
    this.poiskai();
  }

  vlez() {
    if (this.mrtav) return;
    this.kam.vlez();
    this.poiskai();
  }

  gledka(g: Gledka) {
    const p = this.kam.pozaZa(g).p;
    this.kam.kam(g, this.patDo(p.x, p.z));
    this.poiskai();
  }

  /** Само за проверката: прескача влизането до t секунди. */
  skokVhod(t: number) {
    this.kam.vlez();
    this.kam.obnovi(t);
    this.poiskai();
  }

  /** Само за проверката: камерата на точно място. */
  postavi(x: number, y: number, z: number, yaw: number, pitch: number, fov: number) {
    this.kam.gledka = null;
    this.kam.poza.p.set(x, y, z);
    Object.assign(this.kam.poza, { yaw, pitch, fov });
    this.poiskai();
  }

  /** Само за проверката: спря ли рисуването. */
  get spokoen() {
    return this.raf === 0;
  }

  private patDo(x: number, z: number) {
    const p = this.kam.poza.p;
    const pat = this.z?.pod.pat({ x: p.x, z: p.z }, { x, z }) ?? null;
    // последната крачка е точно до целта (зад катедрата, на стола)
    if (pat) pat.push({ x, z });
    return pat;
  }

  private postroiZala(key: ZalaKey) {
    const stara = this.z;
    const z = new Zalata(key, { fino: !this.telefon }, this.namaleno, Math.min(this.telefon ? 4 : 8, this.r.capabilities.getMaxAnisotropy()));
    stara?.koren.removeFromParent();
    this.z = z;
    this.scena.add(z.koren);
    this.kam.zadaiZala(key);
    this.ris.zadaiZala(z.o, z.sv, [z.mat.pod, z.mat.podKrem, z.mat.moket]);
    z.sg.etiket.visible = false;
    this.mark.mesh.visible = false;
    this.ris.sreda(z.o.cx, 1.45, z.o.d * 0.5);
    // чак сега: общите шейдъри остават компилирани
    stara?.osvobodi();
  }

  // ───────── разходката ─────────

  private naPoda(x: number, y: number) {
    this.lach.setFromCamera(new THREE.Vector2(x, y), this.cam);
    const { origin: o, direction: d } = this.lach.ray;
    if (d.y > -0.02) return null;
    const t = -o.y / d.y;
    return { x: o.x + d.x * t, z: o.z + d.z * t };
  }

  private dokosni(x: number, y: number) {
    const p = this.naPoda(x, y);
    const z = this.z;
    if (!p || !z || this.kam.vlizame) return;
    const { sh, d } = z.o;
    if (p.x < -0.4 || p.z < -0.4 || p.x > sh + 0.4 || p.z > d + 0.4) return;
    const cel = this.mark.tochka(this.mark.do(p)) ?? z.pod.blizo(p, 1);
    if (cel) this.idi(cel.x, cel.z);
  }

  private idi(x: number, z: number) {
    this.kam.idi({ x, z }, this.kam.dolu ? this.patDo(x, z) : null);
    this.cb.svoboden?.();
    this.poiskai();
  }

  private nad(x: number, y: number) {
    const p = this.kam.dolu && x < 5 ? this.naPoda(x, y) : null;
    const i = p ? this.mark.do(p) : -1;
    if (!this.mark.oznachi(i)) return;
    this.r.domElement.style.cursor = i >= 0 ? "pointer" : "";
    this.poiskai();
  }

  private klavish(k: "lyavo" | "dyasno" | "napred" | "nazad") {
    if (k === "lyavo" || k === "dyasno") this.kam.zavarti(k === "lyavo" ? 0.16 : -0.16, 0);
    else if (this.kam.dolu) {
      const { p, yaw } = this.kam.poza;
      const s = k === "napred" ? 0.9 : -0.9;
      const c = { x: p.x - Math.sin(yaw) * s, z: p.z - Math.cos(yaw) * s };
      if (this.z?.pod.svoboden(c)) this.idi(c.x, c.z);
    }
    this.poiskai();
  }

  // ───────── кадрите ─────────

  private poiskai() {
    this.mrasno = true;
    this.planirai();
  }

  private planirai() {
    if (this.mrtav || this.raf) return;
    if (!this.vidimo) {
      this.chaka = true;
      return;
    }
    this.raf = requestAnimationFrame(this.kadar);
  }

  private kadar = (t: number) => {
    this.raf = 0;
    if (this.mrtav || !this.z) return;
    const dt = this.predishno ? Math.min(0.1, (t - this.predishno) / 1000) : 1 / 60;
    const parvi = !this.predishno;
    this.predishno = t;
    const k = this.kam.obnovi(dt);
    this.mebeliDvizhat = this.z.meb.obnovi(dt);
    if (!this.mebeliDvizhat && !this.pechen) this.pechen = !this.ris.pechi(dt);
    let oshte = true;
    if (k.oshte || this.mebeliDvizhat || !this.pechen || this.mrasno) {
      this.mrasno = false;
      this.tiho = 0;
      this.podgotvi();
      this.ris.dvizhenie();
      this.sledi(parvi ? 0 : dt);
    } else {
      this.tiho += dt;
      if (this.tiho >= POKOY) oshte = this.ris.pokoy(this.telefon ? 1 : 3);
    }
    if (k.vlyazohme) this.cb.gotovo();
    if (oshte) this.planirai();
    else this.predishno = 0;
  };

  /** Бавно устройство: бързият кадър става с по-малко пиксели (в покой пак е пълен). */
  private sledi(dt: number) {
    if (!dt) return;
    this.bavni = dt > 0.03 ? this.bavni + 1 : Math.max(0, this.bavni - 0.5);
    if (this.bavni >= 14) {
      this.bavni = 0;
      this.ris.polek();
    }
  }

  private podgotvi() {
    const z = this.z!;
    const { kam } = this;
    z.sg.krilaL.rotation.y = -kam.vrata;
    z.sg.krilaD.rotation.y = kam.vrata;
    z.sg.tavan.visible = z.ex.proektorTelo.visible = kam.tavanVidim;
    for (const x of z.navan) x.visible = kam.tavanVidim;
    z.sg.etiket.visible = kam.gledka === "otgore" && !kam.tavanVidim;
    // отпред, между екрана и проектора, лъчът само пречи
    z.ex.lach.visible = kam.poza.p.z > z.ex.pz;
    this.mark.mesh.visible = kam.dolu && !kam.vlizame;
    if (this.mark.mesh.visible) this.mark.naredi(kam.poza.p);
    kam.aplicirai();
  }

  private prerazmeri() {
    const rect = this.holder.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    if (w === this.w && h === this.h) return;
    this.w = w;
    this.h = h;
    this.r.setSize(w, h, false);
    this.ris.razmer(Math.round(w * this.dpr), Math.round(h * this.dpr));
    this.cam.aspect = w / h;
    this.cam.updateProjectionMatrix();
    this.kam.novAspekt(w / h);
    this.poiskai();
  }

  private izguben = (e: Event) => {
    e.preventDefault();
    if (this.mrtav) return;
    this.mrtav = true;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.cb.greshka();
  };

  unishtozhi() {
    this.mrtav = true;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.ro.disconnect();
    this.io.disconnect();
    this.vh.osvobodi();
    this.r.domElement.removeEventListener("webglcontextlost", this.izguben);
    this.z?.osvobodi();
    this.z = null;
    this.mark.osvobodi();
    this.ris.osvobodi();
    this.r.dispose();
    this.r.forceContextLoss();
    this.r.domElement.remove();
    const w = window as unknown as { __zali3d?: Motor };
    if (w.__zali3d === this) delete w.__zali3d;
  }
}
