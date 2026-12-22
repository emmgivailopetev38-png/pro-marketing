// Дирижьорът на архитектурния слой. Двигателят на демото му дава сцената и
// проекта; той държи слънцето, небето, светлинния обем за отворена и за
// затворена къща, експозицията за всяка стая, отраженията, терена и детайлите.

import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Formi } from "./formi";
import { NASTROENIYA, type Nastroenie } from "./nastroenie";
import { nebeTekstura, terenTekstura } from "./nebe";
import { pusniObem, type ObemRezultat } from "./obem";
import { Pokoy, SLOY_NADPISI } from "./pokoy";
import { ArhMateriali, NAVAN, type Cvetove } from "./materiali";
import { azimutNaSlanceto, postroiDetaili, staiaNa } from "./detaili";
import { postroiDekor } from "./dekor";
import { NIVO_TEREN, granici, postroiEtazh, postroiKashtaOkolo, type TerenOpis } from "./teren";
import { noviUniformi, zakachi, type ArhUniformi } from "./shejdar";
import { chastiNa, type AProekt, type Lampa, type Pravo } from "./tipove";
import { srednoNaStaite, vhodNaObema } from "./sglobka";
import { Otrazheniya } from "./otrazheniya";
import { kupolNebe, slantse, studienPod } from "./studio";

export type ArhOpcii = {
  r: THREE.WebGLRenderer;
  scena: THREE.Scene;
  telefon: boolean;
  poiskai: () => void; // нов кадър
  gotovo: () => void; // светлината е сметната: първият кадър може да се покаже
};

export type ArhProekt = {
  p: AProekt;
  H: number;
  variant: "A" | "B" | "C";
  cvetove: Cvetove;
  kashta: boolean; // къща с терен или апартамент на етаж
  veranda: Pravo | null;
  grupi: THREE.Object3D[]; // стените и мебелите: влизат в светлинния обем
  promyana: boolean; // сменило ли се е нещо в геометрията или материалите
};

type Obem = ObemRezultat & { srednoStaia: Map<string, number> };

export class Arhitekt {
  mat = new ArhMateriali();
  uni: ArhUniformi = noviUniformi();
  private slance: THREE.DirectionalLight;
  private zapalvane: THREE.HemisphereLight;
  private studio: THREE.WebGLRenderTarget;
  private pmrem: THREE.PMREMGenerator;
  private okoloG = new THREE.Group();
  private studioG = new THREE.Group();
  private detailiG = new THREE.Group();
  private tavanG = new THREE.Group();
  private kupol: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;
  private kluchGeo = "";
  private kluchNebe = "";
  private nebeT: THREE.Texture | null = null;
  private terenT: THREE.Texture | null = null;
  private teren: TerenOpis | null = null;
  private opis: ArhProekt | null = null;
  private n: Nastroenie = NASTROENIYA.A;
  private az = new THREE.Vector2(-0.6, 0.8);
  private lampi: Lampa[] = [];
  private obemi: { otvoren: Obem | null; zatvoren: Obem | null } = { otvoren: null, zatvoren: null };
  private spri: (() => void) | null = null;
  private zatvoren = false;
  private ima = false;
  private otrazheniya: Otrazheniya;
  private otrStaia = "";
  private ekspCel = 0.7;
  private ekspSega = 0;
  private mrtav = false;
  private silaCel = 0;
  private pokazano = 0;
  private pokoyni: Pokoy;

  constructor(private o: ArhOpcii) {
    const { r, scena, telefon } = o;
    r.toneMapping = THREE.AgXToneMapping;
    this.pmrem = new THREE.PMREMGenerator(r);
    const soba = new RoomEnvironment();
    this.studio = this.pmrem.fromScene(soba, 0.04);
    soba.dispose();
    this.otrazheniya = new Otrazheniya(r, scena, telefon, this.pmrem, this.studio.texture, this.uni);
    scena.environment = this.studio.texture;
    scena.environmentIntensity = 0.5;
    this.zapalvane = new THREE.HemisphereLight("#f2efe9", "#b3a48f", 1.2);
    const s = slantse(telefon);
    this.slance = s;
    this.tavanG.visible = false;
    this.pokoyni = new Pokoy(r, scena, s, telefon);
    this.kupol = kupolNebe(this.uni);
    scena.add(this.kupol, this.zapalvane, s, s.target, this.okoloG, this.studioG, this.detailiG, this.tavanG);
    for (const [id, m] of this.mat.vsichki()) zakachi(m, this.uni, id === "voal" || id === "abazhur" ? 0.6 : 0, NAVAN.has(id));
  }

  zakachi(m: THREE.Material, prosvet = 0) {
    zakachi(m, this.uni, prosvet);
  }

  // ───────── сцената ─────────

  postroi(a: ArhProekt) {
    if (this.mrtav) return;
    this.opis = a;
    this.n = NASTROENIYA[a.variant];
    const stil = this.mat.stil(a.cvetove);
    const kg = JSON.stringify([a.p.steni, a.p.mebeli, a.H]);
    const geo = kg !== this.kluchGeo;
    if (geo) {
      const parvi = this.kluchGeo === "";
      this.kluchGeo = kg;
      this.az = azimutNaSlanceto(a.p);
      for (const g of [this.detailiG, this.tavanG]) this.izchisti(g);
      const d = postroiDetaili(a.p, a.H);
      postroiDekor(a.p, d.vatre);
      this.lampi = d.lampi;
      this.zakrepi(this.detailiG, d.vatre);
      this.zakrepi(this.tavanG, d.tavan);
      const gr = granici(a.p);
      const pokriv = new THREE.Mesh(new THREE.BoxGeometry(gr.x1 - gr.x0, 0.2, gr.y1 - gr.y0), this.mat.vzemi("gips"));
      pokriv.position.set((gr.x0 + gr.x1) / 2, a.H + 0.112, (gr.y0 + gr.y1) / 2);
      pokriv.castShadow = true;
      this.tavanG.add(pokriv);
      if (parvi) this.okolo(a);
    }
    const kn = `${a.variant}|${a.kashta}`;
    if (kn !== this.kluchNebe) {
      this.kluchNebe = kn;
      this.nebeT?.dispose();
      this.nebeT = nebeTekstura(this.n.nebeGore, this.n.nebeDolu, !a.kashta);
    }
    this.svetlina();
    if (geo || stil || a.promyana) this.smetni();
  }

  private zakrepi(g: THREE.Group, f: Formi) {
    for (const m of f.meshove((id) => this.mat.vzemi(id))) {
      const id = m.userData.mat as string;
      m.castShadow = !["voal", "difuzer", "led", "gips", "kilim", "klyuch"].includes(id) && !id.startsWith("kartina");
      m.receiveShadow = id !== "difuzer" && id !== "led";
      if (id === "voal") m.renderOrder = 2;
      g.add(m);
    }
  }

  private okolo(a: ArhProekt) {
    this.izchisti(this.okoloG);
    this.izchisti(this.studioG);
    const t = a.kashta ? postroiKashtaOkolo(a.p, a.veranda) : postroiEtazh(a.p);
    this.teren = t;
    const z = t.zona;
    this.zakrepi(this.okoloG, t.formi);
    if (a.kashta) {
      this.terenT?.dispose();
      this.terenT = terenTekstura(z, t.pateka);
      this.mat.std("teren").map = this.terenT;
      this.mat.std("teren").needsUpdate = true;
      const g = new THREE.PlaneGeometry(z.x1 - z.x0, z.y1 - z.y0);
      g.rotateX(-Math.PI / 2);
      g.translate((z.x0 + z.x1) / 2, NIVO_TEREN, (z.y0 + z.y1) / 2);
      const m = new THREE.Mesh(g, this.mat.vzemi("teren"));
      m.receiveShadow = true;
      this.okoloG.add(m);
    }
    if (t.darveta) {
      const m = new THREE.Mesh(t.darveta, this.mat.vzemi("koroni"));
      m.castShadow = m.receiveShadow = true;
      this.okoloG.add(m);
    }
    for (const m of studienPod(z, a.kashta)) this.studioG.add(m);
  }

  private posokaSlance(vatre: boolean): THREE.Vector3 {
    const h = ((vatre ? this.n.visochinaVatre : this.n.visochina) * Math.PI) / 180;
    return new THREE.Vector3(this.az.x * Math.cos(h), Math.sin(h), this.az.y * Math.cos(h));
  }

  private svetlina() {
    if (!this.opis) return;
    const g = granici(this.opis.p);
    const z = this.teren?.zona ?? g;
    const c = new THREE.Vector3((z.x0 + z.x1) / 2, 0.6, (z.y0 + z.y1) / 2);
    const s = this.slance;
    s.color.set(this.n.slance);
    s.intensity = this.zatvoren ? this.n.slanceVatre : this.n.slanceSila;
    s.target.position.copy(c);
    s.position.copy(c).addScaledVector(this.posokaSlance(this.zatvoren), 24);
    const R = 0.5 * Math.hypot(z.x1 - z.x0, z.y1 - z.y0) + 0.6;
    const k = s.shadow.camera;
    k.left = k.bottom = -R;
    k.right = k.top = R;
    k.near = 24 - R - 2;
    k.far = 24 + R + 4;
    k.updateProjectionMatrix();
    this.studioG.visible = !this.zatvoren;
    this.okoloG.visible = true;
    const km = this.kupol.material;
    const karta = this.zatvoren ? this.nebeT : null;
    if (km.map !== karta) {
      km.map = karta;
      km.needsUpdate = true;
    }
    this.o.r.shadowMap.needsUpdate = true;
    this.prilozhiObem();
  }

  // ───────── светлинният обем ─────────

  private smetni() {
    const a = this.opis;
    if (!a) return;
    this.spri?.();
    this.spri = null;
    const star = this.obemi;
    this.otrStaia = "";
    const obsht = vhodNaObema(a, this.detailiG);
    const slC = new THREE.Color(this.n.slance);
    const zad = (zatvoren: boolean, krai: (r: Obem) => void) =>
      pusniObem(
        {
          ...obsht,
          zatvoren,
          slance: this.posokaSlance(zatvoren),
          slanceSila: zatvoren ? this.n.slanceVatre : this.n.slanceSila,
          slanceCvyat: [slC.r, slC.g, slC.b],
          nebe: zatvoren ? [this.n.nebe[0] * 3.2, this.n.nebe[1] * 3.2, this.n.nebe[2] * 3.2] : this.n.nebe,
          lampi: zatvoren ? this.lampi.map((l) => ({ ...l, sila: l.sila * this.n.lampaSila })) : [],
          lampaCvyat: this.n.lampa,
          lachi: zatvoren ? (this.o.telefon ? 56 : 104) : this.o.telefon ? 40 : 56,
          barzo: !this.ima,
        },
        (r) => krai({ ...r, srednoStaia: srednoNaStaite(r, a.p) }),
      );
    const smeni = (k: "otvoren" | "zatvoren", r: Obem) => {
      const s = star[k];
      this.obemi = { ...this.obemi, [k]: r };
      s?.cvyat.dispose();
      s?.posoka.dispose();
      this.prilozhiObem();
      this.o.poiskai();
    };
    // бавен телефон: къщата се показва с обикновена светлина, обемът я довършва
    if (!this.ima && !this.pokazano) this.pokazano = window.setTimeout(() => this.pokazhi(), 1400);
    // първо това, което се гледа в момента
    const parvo = this.zatvoren;
    this.spri = zad(parvo, (r) => {
      smeni(parvo ? "zatvoren" : "otvoren", r);
      if (!this.ima) {
        this.ima = true;
        this.pokazhi();
      }
      this.spri = zad(!parvo, (r2) => {
        smeni(parvo ? "otvoren" : "zatvoren", r2);
        this.spri = null;
      });
    });
  }

  private pokazan = false;
  private pokazhi() {
    window.clearTimeout(this.pokazano);
    if (this.pokazan || this.mrtav) return;
    this.pokazan = true;
    if (this.silaCel) this.uni.uObemSila.value = 1;
    this.o.gotovo();
  }

  private prilozhiObem() {
    const o = this.zatvoren ? this.obemi.zatvoren : this.obemi.otvoren;
    const u = this.uni;
    if (!o) {
      this.silaCel = u.uObemSila.value = 0;
      return;
    }
    u.uObemC.value = o.cvyat;
    u.uObemP.value = o.posoka;
    u.uObemMn.value.copy(o.mn);
    u.uObemR.value.copy(o.razmer);
    // първото светване е плавно; после смяната е мигновена
    this.silaCel = 1;
    const tz = this.opis?.kashta ? 0.33 : 0.4;
    const sl = (this.zatvoren ? this.n.slanceVatre : this.n.slanceSila) * 0.6;
    const nb = this.n.nebe.map((q) => q * Math.PI * 0.8 * (this.zatvoren ? 3.2 : 1));
    u.uVanN.value.set(nb[0], nb[1], nb[2]);
    u.uVanZ.value.set(tz * (nb[0] + sl), tz * (nb[1] + sl), tz * 0.8 * (nb[2] + sl));
    u.uOts.value = this.zatvoren ? 0.11 : 0.17;
    u.uEtalon.value = this.zatvoren ? 1.2 : Math.PI * 0.8;
  }

  // ───────── режимът и кадърът ─────────

  tavan(da: boolean) {
    if (this.zatvoren === da) return;
    this.zatvoren = da;
    this.tavanG.visible = da;
    this.ekspSega = 0;
    this.svetlina();
    if (!da) this.studioSreda();
  }

  private studioSreda() {
    this.o.scena.environment = this.studio.texture;
    this.o.scena.environmentIntensity = 0.55;
    this.uni.uOtr.value = 0;
    this.otrStaia = "";
  }

  // Преди всеки кадър: експозицията и отраженията на стаята, в която е камерата.
  // Връща true, докато окото още се нагажда.
  predi(k: THREE.PerspectiveCamera, dt: number): boolean {
    const a = this.opis;
    if (!a) return false;
    const { r } = this.o;
    if (!this.zatvoren) this.ekspCel = this.n.ekspOtvoreno;
    else {
      const s = staiaNa(a.p, k.position.x, k.position.z);
      const L = (s && this.obemi.zatvoren?.srednoStaia.get(s.id)) || 2.6;
      this.ekspCel = Math.min(7, Math.max(0.35, (this.n.celVatre * 1.15) / Math.pow(L, 0.9)));
      if (s && s.id !== this.otrStaia && this.obemi.zatvoren) {
        this.otrStaia = s.id;
        this.otrazheniya.snimai(chastiNa(s), a.H, this.obemi.zatvoren.srednoStaia.get(s.id) ?? 1, this.kupol);
      }
    }
    if (!this.ekspSega || dt <= 0) this.ekspSega = this.ekspCel;
    else this.ekspSega += (this.ekspCel - this.ekspSega) * (1 - Math.exp(-dt * 5));
    let oshte = Math.abs(this.ekspSega - this.ekspCel) > 0.004;
    if (!oshte) this.ekspSega = this.ekspCel;
    const u = this.uni.uObemSila;
    if (u.value < this.silaCel) {
      u.value = Math.min(1, u.value + Math.max(dt, 0.008) * 2.2);
      if (dt <= 0) u.value = 1;
      if (u.value < 1) oshte = true;
    }
    this.zapalvane.intensity = 1.2 * (1 - u.value);
    r.toneMappingExposure = this.ekspSega;
    // дворът и небето остават с една диафрагма по-светли от стаята, без да изгарят
    this.uni.uNdVan.value = this.zatvoren ? Math.min(1, 0.62 / this.ekspSega) : 1;
    this.kupol.position.copy(k.position);
    if (this.zatvoren) this.kupol.material.color.setScalar(1.7 / this.ekspSega);
    else this.kupol.material.color.set(this.n.fon).multiplyScalar(1.9 / this.ekspSega);
    return oshte;
  }

  // Обикновен кадър (при движение).
  risuvai(k: THREE.PerspectiveCamera) {
    this.pokoyni.spri();
    k.layers.enable(SLOY_NADPISI);
    this.o.r.render(this.o.scena, k);
  }

  // Камерата стои: картината се доизчиства сама.
  pokoy(k: THREE.PerspectiveCamera) {
    if (this.ima) this.pokoyni.pochni(k);
  }

  snimka(k: THREE.PerspectiveCamera) {
    k.layers.enable(SLOY_NADPISI);
    this.pokoyni.vednaga(k);
  }

  spriPokoy() {
    this.pokoyni.spri();
  }

  private izchisti(g: THREE.Group) {
    g.traverse((q) => {
      if (!(q instanceof THREE.Mesh)) return;
      q.geometry.dispose();
      if (q.material instanceof THREE.ShaderMaterial || q.material instanceof THREE.ShadowMaterial) q.material.dispose();
    });
    g.clear();
  }

  osvobodi() {
    this.mrtav = true;
    window.clearTimeout(this.pokazano);
    this.pokoyni.osvobodi();
    this.spri?.();
    for (const g of [this.okoloG, this.studioG, this.detailiG, this.tavanG]) this.izchisti(g);
    for (const o of [this.obemi.otvoren, this.obemi.zatvoren]) {
      o?.cvyat.dispose();
      o?.posoka.dispose();
    }
    this.mat.osvobodi();
    this.kupol.geometry.dispose();
    this.kupol.material.dispose();
    this.nebeT?.dispose();
    this.terenT?.dispose();
    this.otrazheniya.osvobodi();
    this.studio.dispose();
    this.pmrem.dispose();
    this.slance.dispose();
  }
}
