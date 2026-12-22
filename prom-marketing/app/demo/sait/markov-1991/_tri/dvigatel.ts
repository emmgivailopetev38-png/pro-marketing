/* Общото за трите сцени: рендер, среда от студийни светлини, въртене на кадрите само при нужда,
   пауза извън екрана и чисто освобождаване. */

import * as THREE from "three";
import { Risuvach } from "./risuvach";

export type Panel = { x: number; y: number; z: number; w: number; h: number; sila: number; cvyat: string };

/** Отраженията идват от нашето студио: тъмна стая и няколко меки светещи панела. */
export function sreda(r: THREE.WebGLRenderer, paneli: Panel[], staya = "#241a1c") {
  const s = new THREE.Scene();
  const kutiya = new THREE.Mesh(new THREE.BoxGeometry(14, 10, 14), new THREE.MeshBasicMaterial({ color: staya, side: THREE.BackSide }));
  s.add(kutiya);
  for (const p of paneli) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.h), new THREE.MeshBasicMaterial({ color: new THREE.Color(p.cvyat).multiplyScalar(p.sila), side: THREE.DoubleSide }));
    m.position.set(p.x, p.y, p.z);
    m.lookAt(0, 0, 0);
    s.add(m);
  }
  const pm = new THREE.PMREMGenerator(r);
  const rt = pm.fromScene(s, 0.02);
  pm.dispose();
  osvobodiObekt(s);
  return rt.texture;
}

export function osvobodiObekt(o: THREE.Object3D) {
  const vidyani = new Set<THREE.Material | THREE.Texture>();
  o.traverse((x) => {
    const m = x as THREE.Mesh;
    m.geometry?.dispose();
    if (x instanceof THREE.InstancedMesh) x.dispose();
    const mat = m.material as THREE.Material | THREE.Material[] | undefined;
    for (const mm of Array.isArray(mat) ? mat : mat ? [mat] : []) {
      if (vidyani.has(mm)) continue;
      vidyani.add(mm);
      for (const v of Object.values(mm))
        if (v instanceof THREE.Texture && !vidyani.has(v) && v !== (mm as THREE.MeshStandardMaterial).envMap) {
          vidyani.add(v);
          v.dispose();
        }
      mm.dispose();
    }
  });
}

type Nastroiki = {
  fov: number;
  ekspozicia: number;
  radiusAO: number;
  /** Премества сцената с dt секунди; true = още има движение. */
  kadar: (dt: number, t: number) => boolean;
  /** Подрежда камерата според размера на платното. */
  razmer: (w: number, h: number, telefon: boolean) => void;
  /** Контекстът падна: страницата показва резервата вместо празно платно. */
  greshka: () => void;
};

export class Dvigatel {
  r: THREE.WebGLRenderer;
  scena = new THREE.Scene();
  kam: THREE.PerspectiveCamera;
  telefon: boolean;
  private ris: Risuvach;
  private raf = 0;
  private t0 = 0;
  private vidim = true;
  private zagub = false;
  private ro: ResizeObserver;
  private io: IntersectionObserver;

  constructor(
    private el: HTMLElement,
    private n: Nastroiki,
  ) {
    // телефон в пейзаж е по-широк от 560, затова гледаме и пръста
    this.telefon = el.clientWidth < 560 || window.matchMedia("(pointer: coarse)").matches;
    const r = (this.r = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" }));
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.telefon ? 1.5 : 2));
    r.toneMappingExposure = n.ekspozicia;
    r.toneMapping = THREE.NoToneMapping;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.shadowMap.autoUpdate = false;
    r.info.autoReset = false;
    const c = r.domElement;
    c.style.cssText = "display:block;width:100%;height:100%;border-radius:inherit;touch-action:pan-y";
    c.addEventListener("webglcontextlost", this.izgubi);
    el.appendChild(c);
    this.kam = new THREE.PerspectiveCamera(n.fov, 1, 0.1, 60);
    this.ris = new Risuvach(r, this.scena, this.kam, this.telefon, n.radiusAO);
    this.ro = new ResizeObserver(() => this.premeri());
    this.io = new IntersectionObserver((e) => {
      this.vidim = e[e.length - 1].isIntersecting;
      this.pusni();
    });
  }

  /** Вика се, щом сцената е построена. */
  start() {
    this.senki();
    this.premeri();
    this.ro.observe(this.el);
    this.io.observe(this.el);
  }

  senki() {
    this.r.shadowMap.needsUpdate = true;
  }

  /** Светлина със сянка върху правоъгълник от сцената. */
  slance(cvyat: string, sila: number, poz: [number, number, number], cel: [number, number, number], shir: number, vis: number, karta: [number, number]) {
    const s = new THREE.DirectionalLight(cvyat, sila);
    s.position.set(...poz);
    s.target.position.set(...cel);
    s.castShadow = true;
    const c = s.shadow.camera;
    c.left = -shir / 2;
    c.right = shir / 2;
    c.top = vis / 2;
    c.bottom = -vis / 2;
    c.near = 0.1;
    c.far = 30;
    s.shadow.mapSize.set(...karta);
    s.shadow.radius = this.telefon ? 3 : 5;
    s.shadow.bias = -0.0006;
    s.shadow.normalBias = 0.012;
    this.scena.add(s, s.target);
    return s;
  }

  private premeri() {
    const w = this.el.clientWidth;
    const h = this.el.clientHeight;
    if (!w || !h) return;
    this.r.setSize(w, h, false);
    this.kam.aspect = w / h;
    this.n.razmer(w, h, w < 560);
    this.kam.updateProjectionMatrix();
    this.ris.razmer();
    this.pusni();
  }

  private izgubi = (e: Event) => {
    e.preventDefault();
    this.zagub = true;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.n.greshka();
  };

  pusni() {
    if (this.raf || !this.vidim || this.zagub) return;
    this.t0 = performance.now();
    this.raf = requestAnimationFrame(this.vreme);
  }

  private vreme = (t: number) => {
    this.raf = 0;
    if (!this.vidim || this.zagub) return;
    const ms = Math.max(0, t - this.t0);
    this.t0 = t;
    this.r.info.reset();
    const oshte = this.n.kadar(Math.min(0.05, ms / 1000), t / 1000);
    if (oshte) this.ris.zhivo(ms);
    const spokoino = oshte || this.ris.spokoino();
    this.r.domElement.dataset.chislo = `${this.r.info.render.calls}/${this.r.info.render.triangles}`;
    if (spokoino) this.raf = requestAnimationFrame(this.vreme);
  };

  /** Щом нещо се смени, без да се движи (нова снимка): усредняването почва отначало. */
  obnovi() {
    this.ris.razmer();
    this.pusni();
  }

  osvobodi() {
    cancelAnimationFrame(this.raf);
    this.vidim = false;
    this.ro.disconnect();
    this.io.disconnect();
    const c = this.r.domElement;
    c.removeEventListener("webglcontextlost", this.izgubi);
    this.scena.environment?.dispose();
    osvobodiObekt(this.scena);
    this.ris.osvobodi();
    this.r.dispose();
    this.r.forceContextLoss();
    c.remove();
  }
}
