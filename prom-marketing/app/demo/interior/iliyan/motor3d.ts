// Двигателят на 3D сцената (чист three.js, без цикъл, когато нищо не мърда):
// рендерер, светлини, околна среда, сградата, мебелите, размерите, входът
// (влачене, щипане, колелце, клавиши), снимките и освобождаването на всичко.

import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { StaiaBtn } from "./danni";
import type { Proekt, Scena3DRezhim } from "./tipove";
import { etiketZaMebel, etiketZaPovarhnost, type BlizakEtiket } from "./blizak-plan3d";
import { iztochniciOtMebeli, postroiDetaili } from "./detaili3d";
import { Razmeri } from "./etiketi3d";
import { Kamera, FOV_OTGORE, hodimo, type Posoka } from "./kamera3d";
import { Kachestvo, NIVA } from "./kachestvo3d";
import { Materiali, type MatId } from "./materiali3d";
import { geometriiNaMebel, type MebelCtx } from "./mebeli3d";
import { WC_POGLED, WC_TOCHKA, dobaviChasti, dobaviSbori, dokosnato, izchistiGrupa, mebelPod, mrezha, prechki, senkiPodMebeli, tochkiPoPoda } from "./scena-chasti3d";
import { postroiSgrada, type VhodnaVrata } from "./sgrada3d";
import { materialiZaStil, zadaiStil, type StilId } from "./stil3d";
import { Svetlini, type Iztochnik } from "./svetlini3d";
import { Teksturi } from "./teksturi";
import { postroiOkolnost, postroiVeranda } from "./vanshno3d";
import { FENER, postroiVhodOtvan } from "./vhod-vanshno3d";
import { Vhod, jpeg } from "./vhod3d";

// Светлината: ниско следобедно слънце през прозорците + топлите лампи. Кривата
// AgX пази светлото от прегаряне (клиентът мрази „светнато, лъснато“).
const EKSPOZICIYA = 1.0;
const FON = "#ece8e1";

export type MotorCb = { gotovo: () => void; greshka: () => void; videoKrai: () => void; blizak?: (e: BlizakEtiket | null) => void };
export type MotorKlasove = { kanava: string; preliv: string };

export class Motor {
  private r: THREE.WebGLRenderer;
  private scena = new THREE.Scene();
  private kamera: THREE.PerspectiveCamera;
  private kam: Kamera;
  private tx: Teksturi;
  private mat: Materiali;
  private env: THREE.WebGLRenderTarget;
  private svet: Svetlini;
  private kach: Kachestvo;
  private sgradaG = new THREE.Group();
  private tavanG = new THREE.Group();
  private mebeliG = new THREE.Group();
  private senkiG = new THREE.Group();
  private okolnostG = new THREE.Group();
  private verandaG = new THREE.Group();
  private tochkiG = new THREE.Group();
  private vrataG = new THREE.Group();
  private wcG = new THREE.Group();
  private wcAlfa = 1;
  private tiho = false;
  private ogRT: THREE.WebGLCubeRenderTarget | null = null;
  private ogStaro = true;
  private vrata: VhodnaVrata | null = null;
  private razmeri = new Razmeri();
  private kluchMebeli = "";
  private proekt: Proekt | null = null;
  private stil: StilId = "klasika";
  private iztSgrada: Iztochnik[] = [];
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
  vremena: [string, number][] = []; // за измерванията в доклада
  private mrasno = true;
  private kompilira = false; // нещо се е сменило: натрупването почва отначало
  private slanceMesteno = false;
  private bavni = 0;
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
    const tK = performance.now();
    this.telefon = window.matchMedia("(pointer: coarse)").matches || Math.min(window.screen.width, window.screen.height) < 700;
    // хвърля, ако няма WebGL: компонентът хваща и вика onGreshka
    this.r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
    const r = this.r;
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.telefon ? 1.5 : 2));
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = EKSPOZICIYA;
    r.shadowMap.enabled = true;
    // PCFSoftShadowMap е отменен в three r184; PCF с radius дава същата мекота.
    r.shadowMap.type = THREE.PCFShadowMap;
    r.shadowMap.autoUpdate = false;
    r.shadowMap.needsUpdate = true;
    const c = r.domElement;
    c.className = klasove.kanava;
    c.tabIndex = 0;
    c.setAttribute("role", "application");
    c.setAttribute("aria-label", "3D модел на къщата по твоя чертеж. Плъзни, за да се огледаш. Ходиш със стрелките. Докосни мебел за близък план.");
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

    this.kamera = new THREE.PerspectiveCamera(FOV_OTGORE, this.cssW / this.cssH, 0.05, 160);
    const namaleno = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.kam = new Kamera(this.kamera, this.cssW / this.cssH, namaleno, () => this.cb.videoKrai());

    const anizo = Math.min(8, r.capabilities.getMaxAnisotropy());
    this.tx = new Teksturi(this.telefon ? 1024 : 2048, anizo);
    this.mat = new Materiali(this.tx);

    // околната среда: веднъж
    const pmrem = new THREE.PMREMGenerator(r);
    const soba = new RoomEnvironment();
    this.env = pmrem.fromScene(soba, 0.04);
    soba.dispose();
    pmrem.dispose();
    this.scena.environment = this.env.texture;
    // огледалото и металите отразяват по-силно от останалото (средата вътре е приглушена)
    for (const [id, sila] of [["ogledalo", 1.25], ["metalMebeli", 2], ["metalSmesitel", 2], ["inox", 1.8]] as const) {
      const mt = this.mat.vzemi(id) as THREE.MeshStandardMaterial;
      mt.envMap = this.env.texture;
      mt.envMapIntensity = sila;
    }
    this.scena.background = new THREE.Color(FON);
    this.svet = new Svetlini(this.scena, this.telefon);
    this.kach = new Kachestvo(r, this.scena, this.kamera, { ...(this.telefon ? NIVA.telefon : NIVA.kompyutar) }, (u, v, parva) => {
      if (parva && u === 0 && !this.slanceMesteno) return;
      this.svet.trepni(u, v);
      this.slanceMesteno = u !== 0;
      r.shadowMap.needsUpdate = true;
    });
    this.kach.razmer(c.width, c.height);
    this.tavanG.visible = false;
    this.okolnostG.visible = false;
    this.tochkiG.visible = false;
    this.scena.add(this.sgradaG, this.tavanG, this.mebeliG, this.senkiG, this.okolnostG, this.verandaG, this.tochkiG, this.vrataG, this.wcG, this.razmeri.grupa);
    dobaviChasti(this.okolnostG, [...postroiOkolnost(), ...postroiVhodOtvan()], this.mat);
    dobaviChasti(this.verandaG, postroiVeranda(), this.mat);

    this.vhod = new Vhod(c, {
      vlachi: (dx, dy) => this.kam.vlachi(dx, dy, this.cssH),
      zumirai: (k) => this.kam.zumirai(k),
      drzhi: (p, on) => this.drzhi(p, on),
      pusniVsichko: () => this.kam.pusniVsichko(),
      poiskai: () => this.poiskai(),
      zagubi: () => this.zagubi(),
      dokosni: (x, y) => this.dokosni(x, y),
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
    this.vremena.push(["motor", Math.round(performance.now() - tK)]);
    if (window.location.search.includes("dbg3d")) (window as unknown as { __m3d?: unknown }).__m3d = this;
  }

  // ───────── пропсовете ─────────

  // Грешка при строежа не оставя празно платно: излиза резервният план.
  zadaiProekt(p: Proekt, stilId: StilId = this.stil) {
    try {
      this.postroi(p, stilId);
    } catch {
      this.zagubi();
    }
  }

  private postroi(p: Proekt, stilId: StilId) {
    if (this.mrtav) return;
    const t0 = performance.now();
    this.proekt = p;
    this.stil = stilId;
    zadaiStil(stilId);
    let promyana = this.mat.obnovi(materialiZaStil(stilId, p.materiali), stilId);
    const ks = JSON.stringify([stilId, p.stai, p.steni, p.otvori, p.akcentStena, p.mebeli.map((m) => [m.id, m.x, m.y, m.sh])]);
    if (ks !== this.kluchSgrada) {
      this.kluchSgrada = ks;
      this.wcG.traverse((o) => {
        if (o instanceof THREE.Mesh) (o.material as THREE.Material).dispose();
      });
      for (const g of [this.sgradaG, this.tavanG, this.vrataG, this.wcG]) izchistiGrupa(g);
      const sg = postroiSgrada(p);
      sg.zona.mebeli = prechki(p.mebeli);
      this.kam.zona = sg.zona;
      const dt = postroiDetaili(p);
      this.iztSgrada = dt.iztochnici;
      dobaviSbori(this.sgradaG, sg.steni, this.mat);
      dobaviChasti(this.sgradaG, [...sg.chasti, ...dt.steni], this.mat);
      dobaviSbori(this.tavanG, sg.tavan, this.mat);
      dobaviChasti(this.tavanG, dt.tavan, this.mat);
      dobaviChasti(this.wcG, sg.wcKrilo, this.mat);
      this.wcG.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        const k = (o.material as THREE.Material).clone();
        k.transparent = true;
        o.material = k;
      });
      this.wcAlfa = 1;
      this.vrata = sg.vhodna;
      if (sg.vhodna) {
        dobaviChasti(this.vrataG, sg.vhodna.chasti, this.mat);
        this.vrataG.position.set(sg.vhodna.x, sg.vhodna.y, sg.vhodna.z);
      }
      tochkiPoPoda(this.tochkiG, this.mat, (x, y) => hodimo(sg.zona, x, y));
      this.tavanSenki();
      promyana = true;
    }
    const plaktni = this.kam.zona.plaktni;
    const ctx: MebelCtx = {
      blizost: (x, y) => Math.min(...plaktni.map((w) => Math.hypot(Math.max(w.x0 - x, 0, x - w.x1), Math.max(w.y0 - y, 0, y - w.y1))), 99),
    };
    // Всички мебели се сливат по материал (малко извиквания към видеокартата);
    // кой мебел е докоснат се познава по отпечатъка му.
    const kMebeli = stilId + JSON.stringify(p.mebeli) + ks.length;
    if (kMebeli !== this.kluchMebeli) {
      this.kluchMebeli = kMebeli;
      izchistiGrupa(this.mebeliG);
      const poMat = new Map<MatId, THREE.BufferGeometry[]>();
      for (const m of p.mebeli)
        for (const [mat, geo] of geometriiNaMebel(m, ctx)) {
          const l = poMat.get(mat);
          if (l) l.push(geo);
          else poMat.set(mat, [geo]);
        }
      for (const [mat, l] of poMat) {
        const geo = l.length === 1 ? l[0] : mergeGeometries(l, false);
        if (!geo) continue;
        if (l.length > 1) for (const g of l) g.dispose();
        const ms = mrezha(geo, mat, this.mat);
        ms.userData.mebeli = true;
        this.mebeliG.add(ms);
      }
      promyana = true;
    }
    const kSenki = JSON.stringify(p.mebeli.map((m) => [m.vid, m.x, m.y, m.sh, m.d, m.z, m.lice]));
    if (kSenki !== this.kluchSenki) {
      this.kluchSenki = kSenki;
      senkiPodMebeli(this.senkiG, p.mebeli, this.mat);
      this.kam.zona.mebeli = prechki(p.mebeli);
      promyana = true;
    }
    if (promyana) {
      this.svet.zadaiIztochnici([...this.iztSgrada, ...iztochniciOtMebeli(p.mebeli), FENER]);
      this.ogStaro = true;
    }
    if (this.razmeri.postroi(p.koti, p.etiketi, this.telefon)) promyana = true;
    if (promyana) {
      this.r.shadowMap.needsUpdate = true;
      this.poiskai();
    }
    this.vremena.push(["proekt", Math.round(performance.now() - t0)]);
  }

  zadaiRezhim(r: Scena3DRezhim) {
    this.krajBlizak();
    this.kam.zadaiRezhim(r, this.gotovo);
    this.poiskai();
  }

  letiDo(staia: StaiaBtn) {
    this.krajBlizak();
    this.kam.leti(staia, this.gotovo);
    this.poiskai();
  }

  zadaiRazmeri(da: boolean) {
    this.razmeri.grupa.visible = da;
    this.poiskai();
  }

  zadaiVideo(v: "spryano" | "varvi" | "pauza") {
    if (v !== "spryano") this.krajBlizak();
    this.kam.zadaiVideo(v, this.gotovo);
    this.poiskai();
  }

  drzhi(p: Posoka, on: boolean) {
    if (on) this.krajBlizak();
    this.kam.drzhiPosoka(p, on);
    this.poiskai();
  }

  stapka(p: Posoka) {
    this.drzhi(p, true);
    window.setTimeout(() => this.drzhi(p, false), p === "napred" || p === "nazad" ? 420 : 260);
  }

  // ───────── докосване: ела тук и близък план ─────────

  private dokosni(cx: number, cy: number) {
    if (this.mrtav || !this.kam.vHod || !this.proekt) return;
    const b = this.r.domElement.getBoundingClientRect();
    this.kamera.updateMatrixWorld();
    const ndc = new THREE.Vector2(((cx - b.left) / b.width) * 2 - 1, -((cy - b.top) / b.height) * 2 + 1);
    const d = dokosnato(ndc, this.kamera, [this.tochkiG, this.mebeliG, this.sgradaG, this.vrataG]);
    if (!d) return;
    const m = d.vid === "mebel" ? mebelPod(this.proekt.mebeli, d.t) : undefined;
    if (d.vid === "mebel" && m && m.vid !== "kilim") {
      const e = etiketZaMebel(m, materialiZaStil(this.stil, this.proekt.materiali), this.stil);
      if (this.kam.priblizhi(d.t)) this.cb.blizak?.(e);
    } else if (d.vid === "stena") {
      const e = etiketZaPovarhnost(d.mat, materialiZaStil(this.stil, this.proekt.materiali));
      if (e && this.kam.priblizhi(d.t)) this.cb.blizak?.(e);
    } else {
      const [x, z] = d.vid === "mebel" ? [d.t.x, d.t.z] : [d.x, d.z];
      this.krajBlizak();
      if (d.vid === "tochka" && Math.hypot(x - WC_TOCHKA[0], z - WC_TOCHKA[1]) < 0.3) this.kam.otidiSPogled(WC_POGLED.poz, WC_POGLED.gleda, WC_POGLED.pitch, WC_POGLED.zum);
      else this.kam.otidi(x, z);
    }
    this.poiskai();
  }

  // Затваря етикета; с varni камерата се връща там, откъдето гледаше.
  krajBlizak(varni = false) {
    if (varni) this.kam.otdrapni();
    else this.kam.zabraviBlizak();
    this.cb.blizak?.(null);
    if (varni) this.poiskai();
  }

  // ───────── снимките ─────────

  snimka(): string | null {
    if (this.mrtav) return null;
    try {
      this.podgotvi();
      this.kach.cyal(this.kamera);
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
    const vrataBeshe = this.vrataG.rotation.y;
    try {
      const poza = this.kam.pozaZaSnimka(kade, W / H);
      const k = new THREE.PerspectiveCamera(poza.fov, W / H, 0.05, 160);
      k.position.copy(poza.p);
      k.quaternion.copy(poza.q);
      k.updateMatrixWorld();
      this.postaviTavan(poza.tavan);
      // вътрешен кадър = вътрешна светлина, поляна и небе зад прозорците (и от „Отгоре“)
      this.rezhimSceni(poza.tavan);
      if (poza.tavan && this.ogStaro) this.snimaiOgledalo();
      if (this.vrata) this.vrataG.rotation.y = this.vrata.zatvoreno;
      this.tochkiG.visible = false;
      this.svet.podredi(k.position, !poza.tavan);
      r.setPixelRatio(1);
      r.setSize(W, H, false);
      this.kach.razmer(W, H);
      this.razmeri.mashtab(Math.round(H * 0.8), poza.fov);
      this.kach.cyal(k, this.telefon ? 8 : 16);
      return jpeg(r.domElement);
    } catch {
      return null;
    } finally {
      r.setPixelRatio(pr);
      r.setSize(this.cssW, this.cssH, false);
      this.kach.razmer(r.domElement.width, r.domElement.height);
      this.postaviTavan(tavanBeshe);
      this.vrataG.rotation.y = vrataBeshe;
      this.rezhimSceni(tavanBeshe);
      this.mrasno = true;
      if (!this.tiho) this.risuvai(true);
      this.poiskai();
    }
  }

  // Кадрите за листа на брокера: в стила на ВАРИАНТА, не в „Топла класика“ от разходката.
  // Сцената се превключва веднъж, снима се и се връща, без междинен кадър на екрана.
  snimkiOt(kade: (StaiaBtn | "otgore")[], stilV: StilId): (string | null)[] {
    const p = this.proekt;
    if (this.mrtav || !p) return kade.map(() => null);
    const beshe = this.stil;
    this.tiho = true;
    try {
      if (beshe !== stilV) this.postroi(p, stilV);
      return kade.map((k) => this.snimkaOt(k));
    } catch {
      return kade.map(() => null);
    } finally {
      this.tiho = false;
      try {
        if (beshe !== stilV) this.postroi(p, beshe);
        this.risuvai(true);
      } catch {
        this.zagubi();
      }
    }
  }

  // Числата за доклада: триъгълници и извиквания за един кадър.
  broi() {
    const i = this.r.info;
    i.autoReset = false;
    i.reset();
    this.r.setRenderTarget(null);
    this.r.render(this.scena, this.kamera);
    const out = { triagalnici: i.render.triangles, izvikvaniya: i.render.calls, geometrii: i.memory.geometries, teksturi: i.memory.textures, probi: this.kach.n };
    i.autoReset = true;
    this.mrasno = true;
    this.poiskai();
    return out;
  }

  // ───────── кадрите ─────────

  // Отвън: нещо се е сменило, натрупването почва отначало.
  private poiskai() {
    this.mrasno = true;
    this.nasrochi();
  }

  private nasrochi() {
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
      this.kadarV(t);
    } catch {
      this.zagubi();
    }
  };

  private kadarV(t: number) {
    const ms = this.predishno ? t - this.predishno : 16;
    const dt = Math.min(0.1, ms / 1000);
    this.predishno = t;
    const oshte = this.kam.obnovi(dt);
    this.postaviTavan(this.kam.tavan);
    this.preliv.style.opacity = this.kam.prelivAlfa > 0.001 ? this.kam.prelivAlfa.toFixed(3) : "0";
    const dvizhenie = oshte || this.vhod.vlachat || this.mrasno;
    if (dvizhenie) {
      // бавна машина: контактните сенки остават само за покой
      if (oshte && this.kach.nivo.aoVDvizhenie) {
        this.bavni = ms > 30 ? this.bavni + 1 : Math.max(0, this.bavni - 1);
        if (this.bavni > 14) this.kach.nivo.aoVDvizhenie = false;
      }
      this.mrasno = false;
      this.risuvai(true);
      this.nasrochi();
    } else if (!this.kach.gotovo) {
      this.risuvai(false);
      this.nasrochi();
    } else this.predishno = 0;
  }

  // Какво се вижда и как свети според това дали сме вътре или гледаме макета отгоре.
  private rezhimSceni(vatre: boolean) {
    this.okolnostG.visible = vatre;
    // светлата „маса“ под макета е само за изгледа отгоре; вътре има поляна
    for (const o of this.sgradaG.children) if (o.userData.mat === "zemya") o.visible = !vatre;
    this.svet.rezhim(vatre);
  }

  private podgotvi() {
    this.razmeri.mashtab(this.cssH, this.kamera.fov);
    const vatre = this.tavanG.visible;
    this.rezhimSceni(vatre);
    // крилото на WC се стопява, докато си в него или на прага му
    const kp = this.kamera.position;
    const vWc = vatre && kp.x > 4.5 && kp.x < 6.0 && kp.z > 5.22 && kp.z < 6.6;
    const celAlfa = vWc ? 0 : 1;
    if (Math.abs(celAlfa - this.wcAlfa) > 0.004) {
      this.wcAlfa = Math.abs(celAlfa - this.wcAlfa) < 0.03 ? celAlfa : this.wcAlfa + (celAlfa - this.wcAlfa) * 0.2;
      this.wcG.traverse((o) => {
        if (o instanceof THREE.Mesh) (o.material as THREE.Material).opacity = this.wcAlfa;
      });
      this.wcG.visible = this.wcAlfa > 0.02;
      this.mrasno = true;
    }
    if (vatre && this.ogStaro) this.snimaiOgledalo();
    this.tochkiG.visible = this.kam.vHod;
    this.svet.podredi(this.kamera.position, !vatre);
    if (this.vrata) {
      const u = this.kam.vrataU;
      const a = this.vrata.zatvoreno + (this.vrata.otvoreno - this.vrata.zatvoreno) * (vatre ? u * u * (3 - 2 * u) : 0);
      if (Math.abs(a - this.vrataG.rotation.y) > 1e-4) {
        this.vrataG.rotation.y = a;
        this.r.shadowMap.needsUpdate = true;
      }
    }
  }

  // Огледалото отразява банята: еднократна кубична снимка от мястото му.
  private snimaiOgledalo() {
    this.ogStaro = false;
    const m = this.proekt?.mebeli.find((x) => x.vid === "ogledalo");
    if (!m) return;
    this.ogRT ??= new THREE.WebGLCubeRenderTarget(512, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    const kk = new THREE.CubeCamera(0.06, 30, this.ogRT);
    const dx = m.lice === "E" ? 1 : m.lice === "W" ? -1 : 0;
    const dz = m.lice === "N" ? -1 : m.lice === "S" ? 1 : dx ? 0 : 1;
    kk.position.set(m.x + dx * 0.14, m.z + m.v / 2, m.y + dz * 0.14);
    const og = this.mebeliG.children.find((o) => o.userData.mat === "ogledalo");
    const skrii = [og, this.tochkiG, this.razmeri.grupa].filter((o): o is THREE.Object3D => !!o && o.visible);
    for (const o of skrii) o.visible = false;
    this.svet.podredi(kk.position, false);
    kk.update(this.r, this.scena);
    for (const o of skrii) o.visible = true;
    const mt = this.mat.vzemi("ogledalo") as THREE.MeshStandardMaterial;
    mt.envMap = this.ogRT.texture;
    // снимката е в 8 бита (отрязана на 1,0): отражението не може да прегори и да хване bloom
    mt.envMapIntensity = 0.85;
    mt.color.set("#cfd5d7");
    mt.roughness = 0.02;
    mt.needsUpdate = true;
    this.r.shadowMap.needsUpdate = true;
  }

  private risuvai(barzo: boolean) {
    if (this.mrtav) return;
    this.podgotvi();
    const t0 = this.gotovo ? 0 : performance.now();
    // огънят трепти само докато има движение; в покой е застинал кадър
    const tr = barzo ? performance.now() / 1000 : 0;
    const sila = barzo ? 0.86 + 0.1 * Math.sin(tr * 17) + 0.06 * Math.sin(tr * 41 + 1) : 1;
    (this.mat.vzemi("plamak") as THREE.MeshBasicMaterial).color.setScalar(1.7 * sila);
    (this.mat.vzemi("zhar") as THREE.MeshStandardMaterial).emissiveIntensity = 2.2 * sila;
    if (barzo) this.kach.dvizhenie(this.kamera);
    else this.kach.natrupai(this.kamera, this.kach.nivo.naKadar);
    if (!this.gotovo && this.kluchSgrada) {
      this.r.getContext().finish();
      this.vremena.push(["parvi kadar", Math.round(performance.now() - t0)]);
      this.gotovo = true;
      this.cb.gotovo();
    }
  }

  private tavanSenki() {
    const boya = this.mat.vzemi("boyaTavan");
    for (const ms of this.tavanG.children) ms.castShadow = this.tavanG.visible && (ms as THREE.Mesh).material === boya;
  }

  private postaviTavan(da: boolean) {
    if (this.tavanG.visible === da) return;
    this.tavanG.visible = da;
    this.tavanSenki();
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
    this.kach.razmer(this.r.domElement.width, this.r.domElement.height);
    this.kam.novAspekt(w / h);
    this.poiskai();
  }

  private zagubi() {
    if (this.mrtav) return;
    this.mrtav = true;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.cb.greshka();
  }

  unishtozhi() {
    this.mrtav = true;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.ro?.disconnect();
    this.io?.disconnect();
    this.vhod.osvobodi();
    for (const g of [this.sgradaG, this.tavanG, this.mebeliG, this.senkiG, this.okolnostG, this.verandaG, this.tochkiG, this.vrataG, this.wcG]) izchistiGrupa(g);
    this.ogRT?.dispose();
    this.razmeri.osvobodi();
    this.kach.osvobodi();
    this.mat.osvobodi();
    this.env.dispose();
    this.r.dispose();
    this.r.forceContextLoss();
    this.r.domElement.remove();
    this.preliv.remove();
  }
}
