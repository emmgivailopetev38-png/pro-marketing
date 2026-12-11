// Двигателят на 3D сцената (чист three.js, без цикъл, когато нищо не мърда):
// рендерер, светлини, околна среда, сградата, мебелите, размерите, входът
// (влачене, щипане, колелце, клавиши), снимките и освобождаването на всичко.

import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { StaiaBtn } from "./danni";
import type { Mebel, Proekt, Scena3DRezhim } from "./tipove";
import { Razmeri } from "./etiketi3d";
import { Sbor, type Sbori } from "./geometria";
import { Kamera, FOV_OTGORE, type Posoka } from "./kamera3d";
import { Materiali, type MatId } from "./materiali3d";
import { geometriiNaMebel, otpechatak, type MebelCtx } from "./mebeli3d";
import { postroiSgrada } from "./sgrada3d";
import { Teksturi } from "./teksturi";
import { Vhod, jpeg } from "./vhod3d";

// Светлината: естествен дневен ден през прозорците, малко под средната
// експозиция. Клиентът мрази „светнато, лъснато“, затова без сияние.
const SVETLINA = {
  ekspoziciya: 0.9,
  okolna: 0.42, // RoomEnvironment
  nebe: "#f2efe9",
  zemya: "#b3a48f",
  polukalbo: 0.5,
  slance: "#ffeedb",
  slanceSila: 2.1,
  fon: "#ece8e1",
};

const NE_HVARLYA = new Set<MatId>(["lajsna", "led", "pod", "podBanya", "staklo", "ao", "senka", "zemya", "krushka", "kilim"]);
const BEZ_SENKA_POD = new Set<Mebel["vid"]>(["kilim", "lampaVisyashta", "zakachalka", "polica", "ogledalo", "boiler", "kuhnyaGoren", "toaletna", "mivkaBanya"]);
const NA_KRACHETA = new Set<Mebel["vid"]>(["stol", "trapezMasa", "holnaMasa", "biuro", "lampaPodova", "kupichki"]);

export type MotorCb = { gotovo: () => void; greshka: () => void; videoKrai: () => void };
export type MotorKlasove = { kanava: string; preliv: string };

export class Motor {
  private r: THREE.WebGLRenderer;
  private scena = new THREE.Scene();
  private kamera: THREE.PerspectiveCamera;
  private kam: Kamera;
  private tx: Teksturi;
  private mat: Materiali;
  private env: THREE.WebGLRenderTarget;
  private sgradaG = new THREE.Group();
  private tavanG = new THREE.Group();
  private mebeliG = new THREE.Group();
  private senkiG = new THREE.Group();
  private razmeri = new Razmeri();
  private mebeli = new Map<string, { kluch: string; g: THREE.Group }>();
  private kluchSgrada = "";
  private kluchSenki = "";
  private telefon: boolean;
  private preliv: HTMLDivElement;
  private raf = 0;
  private predishno = 0;
  private mrtav = false;
  private gotovo = false;
  private vidimo = true;
  private chaka = false;
  private cssW = 1;
  private cssH = 1;
  private ro: ResizeObserver | null = null;
  private io: IntersectionObserver | null = null;
  private vhod: Vhod;

  constructor(
    private holder: HTMLElement,
    private cb: MotorCb,
    klasove: MotorKlasove,
  ) {
    this.telefon = window.matchMedia("(pointer: coarse)").matches || Math.min(window.screen.width, window.screen.height) < 700;
    // хвърля, ако няма WebGL: компонентът хваща и вика onGreshka
    this.r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
    const r = this.r;
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.telefon ? 1.75 : 2));
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = SVETLINA.ekspoziciya;
    r.shadowMap.enabled = true;
    // PCFSoftShadowMap е отменен в three r184; PCF с radius дава същата мекота.
    r.shadowMap.type = THREE.PCFShadowMap;
    r.shadowMap.autoUpdate = false;
    r.shadowMap.needsUpdate = true;
    const c = r.domElement;
    c.className = klasove.kanava;
    c.tabIndex = 0;
    c.setAttribute("role", "application");
    c.setAttribute("aria-label", "3D модел на примерния апартамент. Плъзни, за да се огледаш. Ходиш със стрелките.");
    c.style.touchAction = "none";
    holder.appendChild(c);
    this.preliv = document.createElement("div");
    this.preliv.className = klasove.preliv;
    this.preliv.setAttribute("aria-hidden", "true");
    holder.appendChild(this.preliv);

    const rect = holder.getBoundingClientRect();
    this.cssW = Math.max(1, Math.round(rect.width));
    this.cssH = Math.max(1, Math.round(rect.height));
    r.setSize(this.cssW, this.cssH, false);

    this.kamera = new THREE.PerspectiveCamera(FOV_OTGORE, this.cssW / this.cssH, 0.05, 120);
    const namaleno = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.kam = new Kamera(this.kamera, this.cssW / this.cssH, namaleno, () => this.cb.videoKrai());

    const anizo = Math.min(8, r.capabilities.getMaxAnisotropy());
    this.tx = new Teksturi(this.telefon ? 1024 : 2048, anizo);
    this.mat = new Materiali(this.tx);

    // околната среда и светлините: веднъж
    const pmrem = new THREE.PMREMGenerator(r);
    const soba = new RoomEnvironment();
    this.env = pmrem.fromScene(soba, 0.04);
    soba.dispose();
    pmrem.dispose();
    this.scena.environment = this.env.texture;
    this.scena.environmentIntensity = SVETLINA.okolna;
    this.scena.background = new THREE.Color(SVETLINA.fon);
    this.scena.add(new THREE.HemisphereLight(SVETLINA.nebe, SVETLINA.zemya, SVETLINA.polukalbo));
    const sl = new THREE.DirectionalLight(SVETLINA.slance, SVETLINA.slanceSila);
    sl.position.set(4.7 - 5, 7, 3.7 - 8.5);
    sl.target.position.set(4.7, 0, 3.7);
    sl.castShadow = true;
    const m = this.telefon ? 1024 : 2048;
    sl.shadow.mapSize.set(m, m);
    const sc = sl.shadow.camera;
    sc.left = -8;
    sc.right = 8;
    sc.top = 8;
    sc.bottom = -8;
    sc.near = 1;
    sc.far = 30;
    sl.shadow.bias = -0.0004;
    sl.shadow.normalBias = 0.025;
    sl.shadow.radius = this.telefon ? 3 : 4;
    this.scena.add(sl, sl.target);
    this.tavanG.visible = false;
    this.scena.add(this.sgradaG, this.tavanG, this.mebeliG, this.senkiG, this.razmeri.grupa);

    this.vhod = new Vhod(c, {
      vlachi: (dx, dy) => this.kam.vlachi(dx, dy, this.cssH),
      zumirai: (k) => this.kam.zumirai(k),
      drzhi: (p, on) => this.drzhi(p, on),
      pusniVsichko: () => this.kam.pusniVsichko(),
      poiskai: () => this.poiskai(),
      zagubi: () => this.zagubi(),
    });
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
  }

  // ───────── пропсовете ─────────

  zadaiProekt(p: Proekt) {
    if (this.mrtav) return;
    let promyana = this.mat.obnovi(p.materiali);
    const ks = JSON.stringify([p.stai, p.steni, p.otvori, p.akcentStena, p.vhod.variant === "C"]);
    if (ks !== this.kluchSgrada) {
      this.kluchSgrada = ks;
      this.izchistiGrupa(this.sgradaG);
      this.izchistiGrupa(this.tavanG);
      const sg = postroiSgrada(p);
      this.kam.zona = sg.zona;
      this.dobaviSbori(this.sgradaG, sg.steni);
      this.dobaviSbori(this.tavanG, sg.tavan);
      for (const ms of this.tavanG.children) ms.castShadow = this.tavanG.visible && (ms as THREE.Mesh).material === this.mat.vzemi("boyaTavan");
      // всички мебели зависят от стените (страната на стъклото на душа)
      for (const e of this.mebeli.values()) e.kluch = "";
      promyana = true;
    }
    const plaktni = this.kam.zona.plaktni;
    const ctx: MebelCtx = {
      blizost: (x, y) => Math.min(...plaktni.map((w) => Math.hypot(Math.max(w.x0 - x, 0, x - w.x1), Math.max(w.y0 - y, 0, y - w.y1))), 99),
    };
    const ostavat = new Set<string>();
    for (const m of p.mebeli) {
      ostavat.add(m.id);
      const kluch = JSON.stringify(m);
      const e = this.mebeli.get(m.id);
      if (e && e.kluch === kluch) continue;
      if (e) {
        this.izchistiGrupa(e.g);
        this.mebeliG.remove(e.g);
      }
      const g = new THREE.Group();
      for (const [mat, geo] of geometriiNaMebel(m, ctx)) {
        const ms = new THREE.Mesh(geo, this.mat.vzemi(mat));
        ms.castShadow = !NE_HVARLYA.has(mat);
        ms.receiveShadow = true;
        g.add(ms);
      }
      this.mebeliG.add(g);
      this.mebeli.set(m.id, { kluch, g });
      promyana = true;
    }
    for (const [id, e] of this.mebeli) {
      if (ostavat.has(id)) continue;
      this.izchistiGrupa(e.g);
      this.mebeliG.remove(e.g);
      this.mebeli.delete(id);
      promyana = true;
    }
    const kSenki = JSON.stringify(p.mebeli.map((m) => [m.vid, m.x, m.y, m.sh, m.d, m.z, m.lice]));
    if (kSenki !== this.kluchSenki) {
      this.kluchSenki = kSenki;
      this.senki(p.mebeli);
    }
    if (this.razmeri.postroi(p.koti, p.etiketi, this.telefon)) promyana = true;
    if (promyana) {
      this.r.shadowMap.needsUpdate = true;
      this.poiskai();
    }
  }

  zadaiRezhim(r: Scena3DRezhim) {
    this.kam.zadaiRezhim(r, this.gotovo);
    this.poiskai();
  }

  letiDo(staia: StaiaBtn) {
    this.kam.leti(staia, this.gotovo);
    this.poiskai();
  }

  zadaiRazmeri(da: boolean) {
    this.razmeri.grupa.visible = da;
    this.poiskai();
  }

  zadaiVideo(v: "spryano" | "varvi" | "pauza") {
    this.kam.zadaiVideo(v, this.gotovo);
    this.poiskai();
  }

  drzhi(p: Posoka, on: boolean) {
    this.kam.drzhiPosoka(p, on);
    this.poiskai();
  }

  stapka(p: Posoka) {
    this.drzhi(p, true);
    window.setTimeout(() => this.drzhi(p, false), p === "napred" || p === "nazad" ? 420 : 260);
  }

  // ───────── снимките ─────────

  snimka(): string | null {
    if (this.mrtav) return null;
    try {
      this.risuvai();
      return jpeg(this.r.domElement);
    } catch {
      return null;
    }
  }

  snimkaOt(kade: StaiaBtn | "otgore"): string | null {
    if (this.mrtav) return null;
    const r = this.r;
    const W = 1600;
    const H = 1000;
    const pr = r.getPixelRatio();
    const tavanBeshe = this.tavanG.visible;
    try {
      const poza = this.kam.pozaZaSnimka(kade, W / H);
      const k = new THREE.PerspectiveCamera(poza.fov, W / H, 0.05, 120);
      k.position.copy(poza.p);
      k.quaternion.copy(poza.q);
      k.updateMatrixWorld();
      this.postaviTavan(poza.tavan);
      r.setPixelRatio(1);
      r.setSize(W, H, false);
      this.razmeri.mashtab(Math.round(H * 0.8), poza.fov);
      r.render(this.scena, k);
      return jpeg(r.domElement);
    } catch {
      return null;
    } finally {
      r.setPixelRatio(pr);
      r.setSize(this.cssW, this.cssH, false);
      this.postaviTavan(tavanBeshe);
      this.risuvai();
    }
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
    const oshte = this.kam.obnovi(dt);
    this.postaviTavan(this.kam.tavan);
    this.preliv.style.opacity = this.kam.prelivAlfa > 0.001 ? this.kam.prelivAlfa.toFixed(3) : "0";
    this.risuvai();
    if (oshte || this.vhod.vlachat) this.poiskai();
    else this.predishno = 0;
  };

  private risuvai() {
    if (this.mrtav) return;
    this.razmeri.mashtab(this.cssH, this.kamera.fov);
    this.r.render(this.scena, this.kamera);
    if (!this.gotovo && this.kluchSgrada) {
      this.gotovo = true;
      this.cb.gotovo();
    }
  }

  private postaviTavan(da: boolean) {
    if (this.tavanG.visible === da) return;
    this.tavanG.visible = da;
    const boya = this.mat.vzemi("boyaTavan");
    for (const ms of this.tavanG.children) ms.castShadow = da && (ms as THREE.Mesh).material === boya;
    this.r.shadowMap.needsUpdate = true;
  }

  private prerazmeri() {
    const rect = this.holder.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    if (w === this.cssW && h === this.cssH) return;
    this.cssW = w;
    this.cssH = h;
    this.r.setSize(w, h, false);
    this.kam.novAspekt(w / h);
    this.poiskai();
  }

  // ───────── входът ─────────

  private zagubi() {
    if (this.mrtav) return;
    this.mrtav = true;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.cb.greshka();
  }

  // ───────── сглобяване и освобождаване ─────────

  private dobaviSbori(g: THREE.Group, s: Sbori) {
    for (const [mat, sb] of s) {
      if (sb.prazen) continue;
      const ms = new THREE.Mesh(sb.geometria(), this.mat.vzemi(mat));
      ms.castShadow = !NE_HVARLYA.has(mat);
      ms.receiveShadow = mat !== "ao" && mat !== "senka";
      if (mat === "ao") ms.renderOrder = 1;
      g.add(ms);
    }
  }

  // Меки сенки под мебелите на пода (вместо скъпо AO).
  private senki(mebeli: Mebel[]) {
    this.izchistiGrupa(this.senkiG);
    const kilimi = mebeli.filter((m) => m.vid === "kilim").map(otpechatak);
    const sb = new Sbor();
    for (const m of mebeli) {
      if (m.z > 0.05 || BEZ_SENKA_POD.has(m.vid)) continue;
      const o = otpechatak(m);
      const k = NA_KRACHETA.has(m.vid) ? 0.82 : 1;
      const cx = (o.x0 + o.x1) / 2;
      const cy = (o.y0 + o.y1) / 2;
      const hw = ((o.x1 - o.x0) / 2) * k;
      const hd = ((o.y1 - o.y0) / 2) * k;
      const mg = 0.1 + 0.05 * Math.min(hw, hd);
      const naKilim = kilimi.some((q) => cx > q.x0 && cx < q.x1 && cy > q.y0 && cy < q.y1);
      const y = naKilim ? 0.0115 : 0.003;
      const u = 0.5 * (mg / (2 * hw));
      const v = 0.5 * (mg / (2 * hd));
      sb.quad([cx - hw - mg, y, cy - hd - mg], [cx + hw + mg, y, cy - hd - mg], [cx + hw + mg, y, cy + hd + mg], [cx - hw - mg, y, cy + hd + mg], [0, 1, 0], [0, 0, 0], [
        [0.25 - u, 0.25 - v],
        [0.75 + u, 0.25 - v],
        [0.75 + u, 0.75 + v],
        [0.25 - u, 0.75 + v],
      ]);
    }
    if (sb.prazen) return;
    const ms = new THREE.Mesh(sb.geometria(), this.mat.vzemi("senka"));
    ms.renderOrder = 1;
    this.senkiG.add(ms);
  }

  private izchistiGrupa(g: THREE.Group) {
    g.traverse((o) => {
      if (o instanceof THREE.Mesh) o.geometry.dispose();
    });
    g.clear();
  }

  unishtozhi() {
    this.mrtav = true;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.ro?.disconnect();
    this.io?.disconnect();
    this.vhod.osvobodi();
    for (const g of [this.sgradaG, this.tavanG, this.mebeliG, this.senkiG]) this.izchistiGrupa(g);
    this.razmeri.osvobodi();
    this.mat.osvobodi();
    this.env.dispose();
    this.r.dispose();
    this.r.forceContextLoss();
    this.r.domElement.remove();
    this.preliv.remove();
  }
}
