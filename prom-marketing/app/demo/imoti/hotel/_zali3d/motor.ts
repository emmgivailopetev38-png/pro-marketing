/* Двигателят: рендерер, сцена, рисуване само при движение (после няколко кадъра за
   доизглаждане), вход (влачене, щипка, колелце), пауза извън екрана и пълно освобождаване. */

import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { postroiEkstri, type EkstriGrupi } from "./ekstri";
import { Kamera, type Gledka } from "./kamera";
import { napraviMateriali, osvobodiMateriali, type Materiali } from "./materiali";
import { Mebeli } from "./mebeli";
import { postroiPlan } from "./plan";
import { krainaRed, oborudvane, VISOCHINA } from "./podredbi";
import { Risuvach } from "./risuvach";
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
  plan: THREE.Group;
}

export class Motor {
  private r: THREE.WebGLRenderer;
  private scena = new THREE.Scene();
  private cam: THREE.PerspectiveCamera;
  private kam: Kamera;
  private ris: Risuvach;
  /** общата среда, докато залата си направи своя */
  private env: THREE.WebGLRenderTarget;
  private envZala: THREE.WebGLRenderTarget | null = null;
  private z: Zala | null = null;
  private raf = 0;
  private predishno = 0;
  private mrtav = false;
  private vidimo = true;
  private chaka = false;
  /** картината трябва да се нарисува наново, дори камерата да стои */
  private mrasno = true;
  private mebeliDvizhat = false;
  private mikrofoni = false;
  private telefon: boolean;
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
    const telefon = (this.telefon = window.matchMedia("(pointer: coarse)").matches || Math.min(window.screen.width, window.screen.height) < 700);
    this.namaleno = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // хвърля, ако няма WebGL — компонентът го хваща и показва снимката
    this.r = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
    const r = this.r;
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, telefon ? 1.5 : 2));
    r.outputColorSpace = THREE.SRGBColorSpace;
    // тоналното картографиране е в risuvach.ts, за да се усредняват готови кадри
    r.toneMapping = THREE.NoToneMapping;
    r.toneMappingExposure = 1.55;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.shadowMap.autoUpdate = false;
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
    this.ris = new Risuvach(r, this.scena, this.cam, telefon);
    this.ris.razmer();

    const pm = new THREE.PMREMGenerator(r);
    const soba = new RoomEnvironment();
    this.env = pm.fromScene(soba, 0.04);
    soba.dispose();
    pm.dispose();
    this.scena.environment = this.env.texture;
    this.scena.environmentIntensity = 0.5;
    this.scena.background = new THREE.Color("#d9cfc0");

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
    this.mrasno = true;
    z.ex.proektor.visible = s.ekstri.proektor;
    this.mikrofoni = s.ekstri.mikrofoni;
    z.ex.flipchart.visible = s.ekstri.flipchart;
    z.ex.kafe.visible = s.ekstri.kafe;
    z.sg.ekran.material = s.ekstri.proektor ? z.mat.slaid : z.mat.ekran;
    this.r.shadowMap.needsUpdate = true;
    this.poiskai();
  }

  vlez(vednaga = false) {
    if (this.mrtav) return;
    this.kam.vlez(vednaga);
    this.poiskai();
  }

  gledka(g: Gledka) {
    this.kam.kam(g);
    this.mrasno = true;
    this.poiskai();
  }

  /** Само за проверката: прескача влизането до t секунди. */
  skokVhod(t: number) {
    this.kam.vlez();
    this.kam.obnovi(t);
    this.podgotvi();
    this.ris.zhivo(0);
  }

  private postroiZala(key: ZalaKey) {
    if (this.z) this.izchistiZala(this.z);
    const mat = napraviMateriali(key, ZALI[key].ime);
    for (const m of Object.values(mat)) {
      const t = (m as THREE.MeshStandardMaterial).map;
      if (t) t.anisotropy = Math.min(16, this.r.capabilities.getMaxAnisotropy());
    }
    const koren = new THREE.Group();
    const sg = postroiSgrada(key, mat);
    koren.add(sg.grupa, svetlini(key, true, this.telefon));
    const ex = postroiEkstri(key, mat, koren);
    const meb = new Mebeli(key, mat, this.namaleno);
    koren.add(meb.grupa);
    const plan = postroiPlan(key);
    koren.add(plan);
    this.scena.add(koren);
    this.z = { key, koren, mat, sg, ex, meb, plan };
    this.sredaOtZalata(key);
    this.kam.zadaiZala(key);
  }

  /** Отраженията идват от самата зала: снима се от средата ѝ и става среда за материалите. */
  private sredaOtZalata(key: ZalaKey) {
    const o = oborudvane(key);
    this.scena.environment = this.env.texture;
    this.scena.environmentIntensity = 0.5;
    const pm = new THREE.PMREMGenerator(this.r);
    this.r.shadowMap.needsUpdate = true;
    const nova = pm.fromScene(this.scena, 0.02, 0.1, 40, { size: 256, position: new THREE.Vector3(o.cx, 1.5, o.d * 0.5) });
    pm.dispose();
    this.envZala?.dispose();
    this.envZala = nova;
    this.scena.environment = nova.texture;
    this.scena.environmentIntensity = 1;
  }

  private izchistiZala(z: Zala) {
    this.scena.remove(z.koren);
    z.meb.osvobodi();
    z.koren.traverse((o) => {
      if (o instanceof THREE.Light) o.dispose(); // и картата на сенките ѝ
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
    const ms = this.predishno ? t - this.predishno : 0;
    const dt = this.predishno ? Math.min(0.1, (t - this.predishno) / 1000) : 1 / 60;
    this.predishno = t;
    const k = this.kam.obnovi(dt);
    if (this.z && this.mebeliDvizhat) {
      this.mebeliDvizhat = this.z.meb.obnovi(dt);
      this.r.shadowMap.needsUpdate = true;
      this.mrasno = true;
    }
    this.podgotvi();
    let oshte = k.oshte || this.mebeliDvizhat;
    if (oshte || this.mrasno) this.ris.zhivo(ms);
    else oshte = this.ris.spokoino();
    if (this.mrasno) oshte = true;
    this.mrasno = false;
    if (k.vlyazohme) this.cb.gotovo();
    if (oshte) this.poiskai();
    else this.predishno = 0;
  };

  /** Кое се вижда от това място: таванът, близките стени, размерите, снопът. */
  private podgotvi() {
    if (this.mrtav || !this.z) return;
    const z = this.z;
    z.sg.krilaL.rotation.y = -this.kam.vrata;
    z.sg.krilaD.rotation.y = this.kam.vrata;
    const { p } = this.kam.poza;
    const vatre = this.kam.tavanVidim;
    const { sh, d } = oborudvane(z.key);
    z.sg.tavan.visible = vatre;
    z.sg.foaye.visible = vatre;
    z.sg.zad.visible = vatre;
    z.sg.osnova.visible = !vatre;
    z.plan.visible = this.kam.planVidim;
    // макетът: стените между нас и залата се махат, остава отпечатъкът им
    for (const s of z.sg.steni) {
      const otvan = p.y > VISOCHINA - 0.3 && ((s.strana === "pred" && p.z < 0) || (s.strana === "zad" && p.z > d) || (s.strana === "lyava" && p.x < 0) || (s.strana === "dyasna" && p.x > sh));
      s.grupa.visible = !otvan;
      s.nisko.visible = otvan;
    }
    const zadProektora = p.z - z.ex.pz;
    // на метър пред камерата проекторът е само отрязана кутия на ръба на кадъра
    z.ex.proektorTelo.visible = vatre && (zadProektora < 0 || zadProektora > 2.2);
    // от трибуната микрофонът е точно пред очите и закрива залата
    z.ex.mikrofoni.visible = this.mikrofoni && !(this.kam.gledka === "tribuna" && !this.kam.vlizame);
    // отпред и точно до проектора снопът само пречи
    z.ex.lach.visible = vatre && zadProektora > 2.2;
    this.kam.aplicirai();
  }

  private prerazmeri() {
    const rect = this.holder.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    if (w === this.w && h === this.h) return;
    this.w = w;
    this.h = h;
    this.r.setSize(w, h, false);
    this.ris.razmer();
    this.mrasno = true;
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
      this.mrasno = true;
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
          this.mrasno = true;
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
    this.envZala?.dispose();
    this.ris.osvobodi();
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
  // материалите с изпечена светлина делят текстурите си с основния; lightMap-ът се маха сам
  m.dispose();
}
