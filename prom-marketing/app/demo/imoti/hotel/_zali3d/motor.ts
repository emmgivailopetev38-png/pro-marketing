/* Двигателят: рендерер, сцена, рисуване само при движение, вход (влачене, щипка,
   колелце), пауза извън екрана и пълно освобождаване. */

import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { postroiEkstri, type EkstriGrupi } from "./ekstri";
import { Kamera, type Gledka } from "./kamera";
import { napraviMateriali, osvobodiMateriali, type Materiali } from "./materiali";
import { Mebeli } from "./mebeli";
import { krainaRed } from "./podredbi";
import { postroiSgrada, svetlini, type Sgrada } from "./scena";
import { ZALI, type Ekstri, type PodredbaKey, type ZalaKey } from "./tipove";

export interface MotorCb {
  gotovo: () => void;
  greshka: () => void;
}

export interface Sastoyanie {
  zala: ZalaKey;
  podredba: PodredbaKey;
  gosti: number;
  ekstri: Ekstri;
}

interface Zala {
  key: ZalaKey;
  koren: THREE.Group;
  mat: Materiali;
  sg: Sgrada;
  ex: EkstriGrupi;
  meb: Mebeli;
}

export class Motor {
  private r: THREE.WebGLRenderer;
  private scena = new THREE.Scene();
  private cam: THREE.PerspectiveCamera;
  private kam: Kamera;
  private env: THREE.WebGLRenderTarget;
  private z: Zala | null = null;
  private raf = 0;
  private predishno = 0;
  private mrtav = false;
  private vidimo = true;
  private chaka = false;
  private mebeliDvizhat = false;
  private mikrofoni = false;
  private w = 1;
  private h = 1;
  private namaleno: boolean;
  private ro: ResizeObserver;
  private io: IntersectionObserver;
  private otkachi: (() => void)[] = [];
  private tochki = new Map<number, { x: number; y: number }>();
  private shtipka = 0;

  constructor(
    private holder: HTMLElement,
    private cb: MotorCb,
    klas: string,
  ) {
    const telefon = window.matchMedia("(pointer: coarse)").matches || Math.min(window.screen.width, window.screen.height) < 700;
    this.namaleno = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // хвърля, ако няма WebGL — компонентът го хваща и показва снимката
    this.r = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    const r = this.r;
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, telefon ? 1.5 : 1.75));
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;
    const c = r.domElement;
    c.className = klas;
    c.style.touchAction = "pan-y";
    c.setAttribute("role", "img");
    c.setAttribute("aria-label", "3D разходка в конферентната зала. Плъзни встрани, за да се огледаш.");
    holder.appendChild(c);
    const rect = holder.getBoundingClientRect();
    this.w = Math.max(1, Math.round(rect.width));
    this.h = Math.max(1, Math.round(rect.height));
    r.setSize(this.w, this.h, false);

    this.cam = new THREE.PerspectiveCamera(55, this.w / this.h, 0.05, 80);
    this.kam = new Kamera(this.cam, this.w / this.h, this.namaleno);

    const pm = new THREE.PMREMGenerator(r);
    const soba = new RoomEnvironment();
    this.env = pm.fromScene(soba, 0.04);
    soba.dispose();
    pm.dispose();
    this.scena.environment = this.env.texture;
    this.scena.environmentIntensity = 0.32;
    this.scena.background = new THREE.Color("#e9e1d4");

    this.vhod(c);
    this.ro = new ResizeObserver(() => this.prerazmeri());
    this.ro.observe(holder);
    this.io = new IntersectionObserver((e) => {
      this.vidimo = e.some((x) => x.isIntersecting);
      if (this.vidimo && this.chaka) {
        this.chaka = false;
        this.poiskai();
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
    z.meb.postavi(s.podredba, s.gosti);
    this.kam.zadaiKrai(krainaRed(s.zala, s.podredba, s.gosti));
    this.mebeliDvizhat = true;
    z.ex.proektor.visible = s.ekstri.proektor;
    this.mikrofoni = s.ekstri.mikrofoni;
    z.ex.flipchart.visible = s.ekstri.flipchart;
    z.ex.kafe.visible = s.ekstri.kafe;
    z.sg.ekran.material = s.ekstri.proektor ? z.mat.slaid : z.mat.ekran;
    this.poiskai();
  }

  vlez(vednaga = false) {
    if (this.mrtav) return;
    this.kam.vlez(vednaga);
    this.poiskai();
  }

  gledka(g: Gledka) {
    this.kam.kam(g);
    this.poiskai();
  }

  /** Само за проверката: прескача влизането до t секунди. */
  skokVhod(t: number) {
    this.kam.vlez();
    this.kam.obnovi(t);
    this.risuvai();
  }

  private postroiZala(key: ZalaKey) {
    if (this.z) this.izchistiZala(this.z);
    const mat = napraviMateriali(key, ZALI[key].ime);
    for (const m of Object.values(mat)) {
      const t = (m as THREE.MeshStandardMaterial).map;
      if (t) t.anisotropy = Math.min(8, this.r.capabilities.getMaxAnisotropy());
    }
    const koren = new THREE.Group();
    const sg = postroiSgrada(key, mat);
    koren.add(sg.grupa, svetlini(key));
    const ex = postroiEkstri(key, mat, koren);
    const meb = new Mebeli(key, mat, this.namaleno);
    koren.add(meb.grupa);
    this.scena.add(koren);
    this.z = { key, koren, mat, sg, ex, meb };
    this.kam.zadaiZala(key);
  }

  private izchistiZala(z: Zala) {
    this.scena.remove(z.koren);
    z.meb.osvobodi();
    z.koren.traverse((o) => {
      if (o instanceof THREE.Mesh && !(o instanceof THREE.InstancedMesh)) o.geometry.dispose();
      if (o instanceof THREE.Mesh) {
        const ms = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of ms) if (!Object.values(z.mat).includes(m as never)) disposeMat(m);
      }
    });
    osvobodiMateriali(z.mat);
  }

  // ───────── кадрите ─────────

  private poiskai() {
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
    const dt = this.predishno ? Math.min(0.1, (t - this.predishno) / 1000) : 1 / 60;
    this.predishno = t;
    const k = this.kam.obnovi(dt);
    if (this.z) this.mebeliDvizhat = this.z.meb.obnovi(dt);
    this.risuvai();
    if (k.vlyazohme) this.cb.gotovo();
    if (k.oshte || this.mebeliDvizhat || this.tochki.size > 0) this.poiskai();
    else this.predishno = 0;
  };

  private risuvai() {
    if (this.mrtav || !this.z) return;
    const z = this.z;
    z.sg.krilaL.rotation.y = -this.kam.vrata;
    z.sg.krilaD.rotation.y = this.kam.vrata;
    z.sg.tavan.visible = this.kam.tavanVidim;
    const zadProektora = this.kam.poza.p.z - z.ex.pz;
    // на метър пред камерата проекторът е само отрязана кутия на ръба на кадъра
    z.ex.proektorTelo.visible = this.kam.tavanVidim && (zadProektora < 0 || zadProektora > 4);
    // от трибуната микрофонът е точно пред очите и закрива залата
    z.ex.mikrofoni.visible = this.mikrofoni && !(this.kam.gledka === "tribuna" && !this.kam.vlizame);
    // отпред и точно до проектора лъчът само пречи (бял трапец в кадъра)
    z.ex.lach.visible = zadProektora > 4;
    this.kam.aplicirai();
    this.r.render(this.scena, this.cam);
  }

  private prerazmeri() {
    const rect = this.holder.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    if (w === this.w && h === this.h) return;
    this.w = w;
    this.h = h;
    this.r.setSize(w, h, false);
    this.cam.aspect = w / h;
    this.cam.updateProjectionMatrix();
    this.kam.novAspekt(w / h);
    this.poiskai();
  }

  // ───────── входът ─────────

  private vhod(c: HTMLCanvasElement) {
    const sluzhi = <K extends keyof HTMLElementEventMap>(tip: K, fn: (e: HTMLElementEventMap[K]) => void, opc?: AddEventListenerOptions) => {
      c.addEventListener(tip, fn as EventListener, opc);
      this.otkachi.push(() => c.removeEventListener(tip, fn as EventListener, opc));
    };
    const razst = () => {
      const [a, b] = [...this.tochki.values()];
      return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
    };
    sluzhi("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (e.pointerType === "mouse") {
        try {
          c.setPointerCapture(e.pointerId);
        } catch {
          /* вече пуснат */
        }
      }
      this.tochki.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.tochki.size === 2) this.shtipka = razst();
      this.poiskai();
    });
    sluzhi("pointermove", (e) => {
      const p = this.tochki.get(e.pointerId);
      if (!p) return;
      // на телефон само хоризонтално: вертикалното е скрол на страницата
      if (this.tochki.size === 1) this.kam.vlachi(e.clientX - p.x, e.pointerType === "mouse" ? e.clientY - p.y : 0, this.h);
      p.x = e.clientX;
      p.y = e.clientY;
      if (this.tochki.size === 2) {
        const d = razst();
        if (this.shtipka > 0 && d > 0) this.kam.zumirai(this.shtipka / d);
        this.shtipka = d;
      }
      this.poiskai();
    });
    const pusni = (e: PointerEvent) => {
      this.tochki.delete(e.pointerId);
      if (this.tochki.size < 2) this.shtipka = 0;
    };
    sluzhi("pointerup", pusni);
    sluzhi("pointercancel", pusni);
    sluzhi("lostpointercapture", pusni);
    sluzhi(
      "wheel",
      (e) => {
        const dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
        if (this.kam.zumirai(Math.exp(Math.max(-120, Math.min(120, dy)) * 0.0015))) {
          e.preventDefault();
          this.poiskai();
        }
      },
      { passive: false },
    );
    const izguben = (e: Event) => {
      e.preventDefault();
      if (this.mrtav) return;
      this.mrtav = true;
      if (this.raf) cancelAnimationFrame(this.raf);
      this.raf = 0;
      this.cb.greshka();
    };
    c.addEventListener("webglcontextlost", izguben);
    this.otkachi.push(() => c.removeEventListener("webglcontextlost", izguben));
  }

  unishtozhi() {
    this.mrtav = true;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.ro.disconnect();
    this.io.disconnect();
    for (const f of this.otkachi) f();
    this.otkachi = [];
    this.tochki.clear();
    if (this.z) this.izchistiZala(this.z);
    this.z = null;
    this.env.dispose();
    this.r.dispose();
    this.r.forceContextLoss();
    this.r.domElement.remove();
    const w = window as unknown as { __zali3d?: Motor };
    if (w.__zali3d === this) delete w.__zali3d;
  }
}

function disposeMat(m: THREE.Material) {
  const mm = m as THREE.Material & { map?: THREE.Texture | null };
  mm.map?.dispose();
  m.dispose();
}
