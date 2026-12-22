/* PBR материалите. Един материал = едно рисуване: цветът на всеки детайл
   е във върховете, затова десетки детайли се сливат в едно тяло. */
import * as THREE from "three";
import { napraviTekstura, type VidTekstura } from "./teksturi";

type Opis = {
  t?: VidTekstura; r: number; m?: number; relef?: number; prozr?: number;
  sreda?: number; sveti?: boolean; dvustranno?: boolean;
};

const OPISI = {
  gips: { r: 0.94, t: "beton", sreda: 0.8 },       // боядисана стена, макетен картон
  boya: { r: 0.55 },                                // боядисан метал и дърво
  mat: { r: 0.9 },                                  // мат: гума, картон, листа
  lak: { r: 0.16, sreda: 1.2 },                     // лак, керамика, каросерия
  metal: { r: 0.36, m: 0.95, t: "saten" },
  hrom: { r: 0.12, m: 1, sreda: 1.3 },
  darvo: { r: 0.6, t: "darvo", relef: 0.6 },
  parket: { r: 0.42, t: "parket", relef: 1 },
  plochki: { r: 0.28, t: "plochki", relef: 0.8 },
  metro: { r: 0.18, t: "metro", relef: 1.2 },
  beton: { r: 0.82, t: "beton", relef: 0.6 },
  asfalt: { r: 0.95, t: "asfalt", relef: 1.4 },
  tukla: { r: 0.88, t: "tukla", relef: 2 },
  plat: { r: 0.96, t: "plat", relef: 1.2 },
  treva: { r: 0.98, t: "treva", relef: 2 },
  mramor: { r: 0.14, t: "mramor" },
  velpape: { r: 0.92, t: "velpape" },
  staklo: { r: 0.04, prozr: 0.3, sreda: 2.2 },
  voda: { r: 0.05, prozr: 0.82, sreda: 1.8 },
  svetlo: { r: 1, sveti: true },
  list: { r: 0.8, dvustranno: true },
} satisfies Record<string, Opis>;

export type Mat = keyof typeof OPISI;

export class Materiali {
  private mats = new Map<Mat, THREE.Material>();
  private teks = new Map<VidTekstura, THREE.Texture>();
  private ostanalo: { dispose(): void }[] = [];
  constructor(private aniz: number) {}

  daj(ime: Mat): THREE.Material {
    let m = this.mats.get(ime);
    if (m) return m;
    const o: Opis = OPISI[ime];
    if (o.sveti) {
      m = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    } else {
      let map: THREE.Texture | null = null;
      if (o.t) {
        map = this.teks.get(o.t) ?? napraviTekstura(o.t, this.aniz);
        this.teks.set(o.t, map);
      }
      m = new THREE.MeshStandardMaterial({
        vertexColors: true, map, roughness: o.r, metalness: o.m ?? 0,
        bumpMap: o.relef ? map : null, bumpScale: o.relef ?? 1,
        envMapIntensity: o.sreda ?? 1,
        transparent: !!o.prozr, opacity: o.prozr ?? 1, depthWrite: !o.prozr,
        side: o.dvustranno ? THREE.DoubleSide : THREE.FrontSide,
      });
    }
    m.name = ime;
    this.mats.set(ime, m);
    return m;
  }

  /** Множител за светещите екрани. */
  yarkostEkran(k: number) {
    for (const x of this.ostanalo) if (x instanceof THREE.MeshBasicMaterial) x.color.setScalar(k);
  }

  /** Екран, документ или картина: собствена рисунка. */
  risunka(k: HTMLCanvasElement, sveti: boolean): THREE.Material {
    const t = new THREE.CanvasTexture(k);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = this.aniz;
    const m = sveti
      ? new THREE.MeshBasicMaterial({ map: t, toneMapped: false })
      : new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 });
    this.ostanalo.push(t, m);
    return m;
  }

  osvobodi() {
    this.mats.forEach((m) => m.dispose());
    this.teks.forEach((t) => t.dispose());
    this.ostanalo.forEach((x) => x.dispose());
  }
}
