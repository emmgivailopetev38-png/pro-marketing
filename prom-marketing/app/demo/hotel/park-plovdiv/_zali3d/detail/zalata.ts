/* Една построена зала: материали, помещение, екстри, мебели, светлина и проходимият под. */

import * as THREE from "three";
import { oborudvane, podredi, vidimiMesta } from "../podredbi";
import { ZALI, type Ekstri, type PodredbaKey, type ZalaKey } from "../tipove";
import { postroiEkstri, PREZIDIUM, type EkstriGrupi } from "./ekstri";
import type { Kach } from "./forma";
import { KRAGLA_R, mestaKragli } from "./kafe";
import { napraviMat, osvobodiMat, podove, type MatD } from "./mat";
import { Mebeli } from "./mebeli";
import { Pod, prepyatstviya, tochki, type Prep, type XZ } from "./pat";
import type { Svetlina } from "./svetlina";
import { postroiSgrada, type Sgrada } from "./sgrada";

/** Топли лунички и LED в голямата; дневна от прозорците в малката. */
const SVETLINA: Record<"golyama" | "malka", Svetlina> = {
  golyama: { tavan: 2.9, cvyat: "#fff3e4", otdolu: "#aaa59d", den: { p: [1, 0.42, 0.1], sila: 0.55, cvyat: "#f1f3f6", dyal: 0.2 }, sreda: 0.62, ekspozicia: 2.25 },
  malka: { tavan: 2.2, cvyat: "#fff1e0", otdolu: "#aeaaa4", den: { p: [-1, 0.5, 0.12], sila: 2.4, cvyat: "#eaf1fb", dyal: 0.34 }, sreda: 0.62, ekspozicia: 2.25 },
};

export class Zalata {
  readonly koren = new THREE.Group();
  readonly mat: MatD;
  sg!: Sgrada;
  ex!: EkstriGrupi;
  meb!: Mebeli;
  readonly sv: Svetlina;
  readonly o: ReturnType<typeof oborudvane>;
  /** гледката зад прозорците — отгоре се скрива */
  readonly navan: THREE.Object3D[] = [];
  pod: Pod;
  tochki: XZ[] = [];
  /** мястото на очите за „Последен ред“ */
  red: XZ | null = null;

  constructor(
    readonly key: ZalaKey,
    private k: Kach,
    private bezAnimacia: boolean,
    anizotropiya: number,
  ) {
    const o = (this.o = oborudvane(key));
    this.sv = SVETLINA[o.golyama ? "golyama" : "malka"];
    this.mat = napraviMat(o.golyama, ZALI[key].ime, k);
    for (const m of Object.values(this.mat))
      if (m instanceof THREE.Material) for (const t of Object.values(m)) if (t instanceof THREE.Texture) t.anisotropy = anizotropiya;
    this.pod = new Pod(o.sh, o.d, []);
  }

  /** Строежът на части — между тях браузърът диша. */
  *stroi(): Generator<void, void> {
    const { key, k } = this;
    this.sg = postroiSgrada(key, this.mat, k);
    this.koren.add(this.sg.grupa);
    yield;
    this.ex = postroiEkstri(key, this.mat, k, this.koren);
    yield;
    this.meb = new Mebeli(key, this.mat, k, this.bezAnimacia);
    this.koren.add(this.meb.grupa);
    // таванът и лампите не хвърлят сянка: светлината идва от тях
    for (const g of [this.sg.tavan, this.ex.proektorTelo]) g.traverse((x) => (x.castShadow = false));
    this.sg.grupa.traverse((x) => {
      if (x instanceof THREE.Mesh && x.material === this.mat.navan) this.navan.push(x);
    });
  }

  zadai(podredba: PodredbaKey, gosti: number, ekstri: Ekstri) {
    const { key, ex, sg, mat, o } = this;
    this.meb.postavi(podredba, gosti);
    ex.proektor.visible = ekstri.proektor;
    ex.mikrofoni.visible = ekstri.mikrofoni;
    ex.flipchart.visible = ekstri.flipchart;
    ex.kafe.visible = ekstri.kafe;
    sg.ekran.material = ekstri.proektor ? mat.slaid : mat.ekran;

    // кръглите маси само ако зад последния ред остава проход
    const r = podredi(key, podredba);
    const n = vidimiMesta(key, podredba, gosti);
    const mesta = r.mesta.slice(0, n);
    const kray = Math.max(0, ...mesta.map((m) => m.z + 0.25), ...r.masi.filter((m) => m.vinagi || m.mesta.some((i) => i < n)).map((m) => m.z + m.d / 2));
    const kr = mestaKragli(o.sh, o.d);
    ex.kragli.visible = ekstri.kafe && kr.length > 0 && kr.every((p) => p.z - KRAGLA_R - 0.75 > kray);

    const drugi: Prep[] = [];
    if (ex.kragli.visible) for (const p of kr) drugi.push({ x0: p.x - KRAGLA_R, x1: p.x + KRAGLA_R, z0: p.z - KRAGLA_R, z1: p.z + KRAGLA_R });
    if (o.golyama) {
      const x = o.cx + PREZIDIUM.dx;
      drugi.push({ x0: x - PREZIDIUM.sh / 2, x1: x + PREZIDIUM.sh / 2, z0: PREZIDIUM.z - PREZIDIUM.d / 2, z1: PREZIDIUM.z + PREZIDIUM.d / 2 });
    }
    this.pod = new Pod(o.sh, o.d, prepyatstviya(key, podredba, gosti, ekstri, drugi));
    this.tochki = tochki(key, this.pod);

    // последният ред: най-задното място, което гледа към екрана, до пътеката
    const napred = mesta.filter((m) => Math.abs(m.ugal) < 0.1);
    const pool = napred.length ? napred : mesta;
    const z = Math.max(0, ...pool.map((m) => m.z));
    const m = pool.filter((q) => q.z > z - 0.05).sort((a, b) => Math.abs(a.x - o.cx) - Math.abs(b.x - o.cx))[0];
    this.red = m ? { x: m.x, z: m.z + 0.04 } : null;
  }

  /** Смята пълните карти до `ms` милисекунди. Връща дали някоя е сменена; chakat е празен, когато няма повече. */
  karti(ms: number) {
    const { chakat } = this.mat;
    const kray = performance.now() + ms;
    let nova = false;
    while (chakat.length && performance.now() < kray) {
      const r = chakat[0].rabota;
      if (r && !r.next().done) continue;
      chakat.shift();
      nova = true;
    }
    return nova;
  }

  get podove() {
    return podove(this.mat);
  }

  osvobodi() {
    this.koren.removeFromParent();
    this.meb?.osvobodi();
    this.koren.traverse((x) => {
      if (x instanceof THREE.Mesh) x.geometry.dispose();
    });
    osvobodiMat(this.mat);
  }
}
