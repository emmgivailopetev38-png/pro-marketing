/* Двигателят: рендерер, сцена, рисуване само при нужда (бърз кадър при движение, натрупване в
   покой), вход, пауза извън екрана и пълно освобождаване. Залата е в detail/zalata.ts,
   светлината и кадрите — в detail/risuvach.ts. */

import * as THREE from "three";
import { Markeri } from "./detail/markeri";
import { izchistiKesh } from "./detail/mat";
import { naPoda, podgotviKadar } from "./detail/podgotovka";
import { Risuvach } from "./detail/risuvach";
import { Vhod } from "./detail/vhod";
import { platnoZa, Stroezh } from "./detail/stroezh";
import type { Zalata } from "./detail/zalata";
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
  /** залата, която се строи в момента (на части), и последното искано състояние */
  private nova: Stroezh | null = null;
  private iska: Sastoyanie | null = null;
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
    try {
      this.dpr = Math.min(window.devicePixelRatio || 1, this.telefon ? 1.5 : 1.75);
      r.setPixelRatio(this.dpr);
      r.debug.checkShaderErrors = process.env.NODE_ENV !== "production" && !window.location.search.includes("merene");
      r.outputColorSpace = THREE.SRGBColorSpace;
      const c = platnoZa(r, holder, klas);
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
      if (window.location.search.includes("zali3dtest")) void import("./detail/proverka").then((p) => p.vkluchiProverka(this));
    } catch (e) {
      // рендерерът вече държи контекст — връщаме го, преди грешката да стигне до компонента
      this.unishtozhi();
      throw e;
    }
  }

  // ───────── пропсовете ─────────

  zadai(s: Sastoyanie) {
    if (this.mrtav) return;
    try {
      this.prilozhi(s);
    } catch (e) {
      this.padna(e);
    }
  }

  private prilozhi(s: Sastoyanie) {
    this.iska = s;
    if (this.z?.key !== s.zala) {
      if (this.nova?.key !== s.zala) this.pochni(s.zala);
      return;
    }
    if (this.nova) this.otkazhi();
    this.naredi(s);
  }

  private naredi(s: Sastoyanie) {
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

  private patDo(x: number, z: number) {
    const p = this.kam.poza.p;
    const pat = this.z?.pod.pat({ x: p.x, z: p.z }, { x, z }) ?? null;
    // последната крачка е точно до целта (зад катедрата, на стола)
    if (pat) pat.push({ x, z });
    return pat;
  }

  /** Започва строежа на залата. Дотогава се вижда картинката ѝ под платното. */
  private pochni(key: ZalaKey) {
    this.otkazhi();
    this.nova = new Stroezh(key, this.r, this.telefon, this.namaleno);
    this.r.domElement.style.opacity = "0";
    this.planirai();
  }

  private otkazhi() {
    this.nova?.osvobodi();
    this.nova = null;
    if (this.z) this.r.domElement.style.opacity = "1";
  }

  private smeni(z: Zalata) {
    const stara = this.z;
    this.nova = null;
    stara?.koren.removeFromParent();
    this.z = z;
    this.kam.zadaiZala(z.key);
    this.ris.zadaiZala(z.o, z.sv, z.podove);
    z.sg.etiket.visible = false;
    this.mark.mesh.visible = false;
    this.ris.sreda(z.o.cx, 1.45, z.o.d * 0.5);
    // чак сега: общите шейдъри остават компилирани
    stara?.osvobodi();
    this.naredi(this.iska!);
    this.r.domElement.style.opacity = "1";
  }

  // ───────── разходката ─────────

  private dokosni(x: number, y: number) {
    const p = naPoda(this.cam, x, y);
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
    const p = this.kam.dolu && x < 5 ? naPoda(this.cam, x, y) : null;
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
    if (this.mrtav) return;
    try {
      this.stapka(t);
    } catch (e) {
      this.padna(e);
    }
  };

  private stapka(t: number) {
    if (this.nova) {
      this.predishno = 0;
      const z = this.nova.stapka(this.scena, this.ris, !this.z);
      if (!z) return this.planirai();
      this.smeni(z);
    }
    if (!this.z) return;
    const dt = this.predishno ? Math.min(0.1, (t - this.predishno) / 1000) : 1 / 60;
    const parvi = !this.predishno;
    this.predishno = t;
    const k = this.kam.obnovi(dt);
    this.mebeliDvizhat = this.z.meb.obnovi(dt);
    if (!this.mebeliDvizhat && !this.pechen) this.pechen = !this.ris.pechi(dt);
    // картите на материалите: повече, докато стоим пред вратата, по-малко, докато вървим
    const smyata = this.z.mat.chakat.length > 0;
    if (smyata && this.z.karti(k.oshte && !this.kam.predVratata ? 6 : 12)) this.mrasno = true;
    let oshte = true;
    if (k.oshte || this.mebeliDvizhat || !this.pechen || this.mrasno) {
      this.mrasno = false;
      this.tiho = 0;
      this.podgotvi();
      this.ris.dvizhenie();
      this.sledi(parvi || smyata ? 0 : dt);
    } else if (!smyata) {
      this.tiho += dt;
      if (this.tiho >= POKOY) oshte = this.ris.pokoy(this.telefon ? 1 : 3);
    }
    if (k.vlyazohme) this.cb.gotovo();
    if (oshte) this.planirai();
    else this.predishno = 0;
  }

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
    podgotviKadar(this.z!, this.kam, this.mark);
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
    this.padna();
  };

  /** Нещо се счупи: спираме и оставяме компонента да покаже резервния кадър (той ни и освобождава). */
  private padna(e?: unknown) {
    if (this.mrtav) return;
    if (e) console.error("3D залата спря:", e);
    this.mrtav = true;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.cb.greshka();
  }

  /** Освобождава всичко; работи и при недостроен мотор (грешка в конструктора). */
  unishtozhi() {
    this.mrtav = true;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.ro?.disconnect();
    this.io?.disconnect();
    this.vh?.osvobodi();
    this.r.domElement.removeEventListener("webglcontextlost", this.izguben);
    this.otkazhi();
    this.z?.osvobodi();
    this.z = null;
    izchistiKesh();
    this.mark.osvobodi();
    this.ris?.osvobodi();
    this.r.dispose();
    this.r.forceContextLoss();
    this.r.domElement.remove();
    const w = window as unknown as { __zali3d?: Motor };
    if (w.__zali3d === this) delete w.__zali3d;
  }
}
