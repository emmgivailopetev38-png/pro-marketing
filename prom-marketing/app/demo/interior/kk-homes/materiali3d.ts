// Материалите на сцената: по един MeshStandardMaterial на MatKlyuch (от проекта)
// плюс неизменните (фасада, PVC дограма, перваз…). При смяна на вариант
// материалите се обновяват на място: сменят се само цвят, карти и грапавост.
// Картите присъстват винаги (неутрална, когато няма шарка), за да не се
// прекомпилират шейдърите при всяка смяна. Всичко е матово: без гланц и сияние.

import * as THREE from "three";
import { TAVAN, type Vid } from "./danni";
import type { MatKlyuch, MaterialInfo } from "./tipove";
import { Teksturi, aoTekstura, kotlonTekstura, senkaTekstura, zayavka, type Rolya } from "./teksturi";

export type Dop =
  | "fasada"
  | "kapak"
  | "poshe"
  | "ramka"
  | "pervaz"
  | "lajsna"
  | "led"
  | "vhodna"
  | "matrak"
  | "cherno"
  | "ekran"
  | "bialaTehnika"
  | "lista"
  | "stablo"
  | "saksiya"
  | "pochva"
  | "krushka"
  | "abazhur"
  | "knigi1"
  | "knigi2"
  | "knigi3"
  | "fuga"
  | "granit"
  | "kotlon"
  | "inox"
  | "gumena"
  | "tamnoStaklo"
  | "ao"
  | "senka";

export type MatId = MatKlyuch | Dop;

export const VSICHKI_KLYUCHOVE: MatKlyuch[] = [
  "pod",
  "podBanya",
  "plochkiStena",
  "boyaStena",
  "boyaTavan",
  "akcent",
  "frontDolen",
  "frontGoren",
  "korpus",
  "dekor",
  "plot",
  "vrata",
  "metalSmesitel",
  "metalMebeli",
  "keramika",
  "staklo",
  "ogledalo",
  "uredi",
  "divan",
  "zavivka",
  "vazglavnici",
  "kilim",
  "zavesi",
];

// Без карти: металите, стъклото, огледалото, керамиката, уредите.
const BEZ_KARTA = new Set<MatKlyuch>(["metalSmesitel", "metalMebeli", "keramika", "staklo", "ogledalo", "uredi"]);
const TEKSTIL = new Set<MatKlyuch>(["divan", "zavivka", "vazglavnici", "zavesi"]);

const RESERVEN: Vid = { tip: "plosko", cvyat: "#cfcac2", grub: 0.7 };

export function cvyatNaVid(v: Vid): string {
  switch (v.tip) {
    case "boya":
    case "plosko":
    case "metal":
    case "keramika":
      return v.cvyat;
    case "plochka":
      return v.cvyat;
    default:
      return v.osnova;
  }
}

function grubNaVid(v: Vid, klyuch: MatKlyuch): number {
  if (klyuch === "keramika") return 0.24;
  switch (v.tip) {
    case "boya":
      return 0.93;
    case "lamperia":
      return 0.72;
    case "keramika":
      return 0.24;
    default:
      // Нищо по-лъскаво от сатен: клиентът мрази „лъснатото“.
      return Math.min(0.95, Math.max(0.3, v.grub + (TEKSTIL.has(klyuch) ? 0.25 : 0.06)));
  }
}

type Sastoyanie = { vid: string; tex: string | null };

export class Materiali {
  private m = new Map<MatId, THREE.Material>();
  private s = new Map<MatKlyuch, Sastoyanie>();
  private postoyanni: THREE.Texture[] = [];

  constructor(private tx: Teksturi) {
    for (const k of VSICHKI_KLYUCHOVE) this.m.set(k, this.nov(k));
    this.dopalnitelni();
  }

  vzemi(id: MatId): THREE.Material {
    const m = this.m.get(id);
    if (!m) throw new Error(`няма материал ${id}`);
    return m;
  }

  // Общият архитектурен слой добавя осветеността към всеки материал.
  zakachi(fn: (m: THREE.Material, prosvet: number) => void) {
    for (const [id, m] of this.m) fn(m, id === "zavesi" ? 0.35 : id === "abazhur" || id === "lista" ? 0.5 : 0);
  }

  // Връща true, ако нещо се е сменило.
  obnovi(materiali: Partial<Record<MatKlyuch, MaterialInfo>>): boolean {
    let promyana = false;
    for (const k of VSICHKI_KLYUCHOVE) {
      const vid = materiali[k]?.vid ?? RESERVEN;
      const kluchVid = JSON.stringify(vid);
      const star = this.s.get(k);
      if (star && star.vid === kluchVid) continue;
      promyana = true;
      const mat = this.m.get(k) as THREE.MeshStandardMaterial;
      let novTex: string | null = null;
      const bez = BEZ_KARTA.has(k);
      if (!bez) {
        const rolya: Rolya = TEKSTIL.has(k) ? "tkan" : k === "kilim" ? "kilim" : "obshto";
        const z = zayavka(vid, rolya, TAVAN);
        novTex = z.kluch;
        const kom = this.tx.vzemi(z.kluch, z.napravi);
        const imashe = mat.map !== null;
        mat.map = kom.map;
        mat.bumpMap = kom.bump;
        mat.bumpScale = vid.tip === "plochka" || vid.tip === "parket" || vid.tip === "lamperia" ? 1.6 : TEKSTIL.has(k) || k === "kilim" ? 1.2 : 0.5;
        mat.color.set(kom.cvetna ? "#ffffff" : cvyatNaVid(vid));
        if (!imashe) mat.needsUpdate = true;
      } else {
        mat.color.set(cvyatNaVid(vid));
      }
      mat.roughness = grubNaVid(vid, k);
      mat.metalness = 0;
      if (k === "metalSmesitel" || k === "metalMebeli" || k === "uredi") {
        if (vid.tip === "metal") {
          mat.metalness = 1;
          mat.roughness = Math.max(0.28, vid.grub);
        } else if (k === "uredi") {
          mat.roughness = 0.3;
          mat.metalness = 0.1;
        }
      }
      if (k === "ogledalo") {
        mat.color.set("#d9dfe1");
        mat.metalness = 1;
        mat.roughness = 0.05;
      }
      if (k === "staklo") {
        mat.color.set(vid.tip === "plosko" || vid.tip === "boya" ? cvyatNaVid(vid) : "#d6e6ea").lerp(new THREE.Color("#cfe2e8"), 0.5);
        mat.roughness = 0.06;
      }
      if (star?.tex) this.tx.pusni(star.tex);
      this.s.set(k, { vid: kluchVid, tex: novTex });
    }
    return promyana;
  }

  osvobodi() {
    for (const m of this.m.values()) m.dispose();
    for (const t of this.postoyanni) t.dispose();
    this.m.clear();
    this.tx.osvobodi();
  }

  private nov(k: MatKlyuch): THREE.Material {
    if (k === "staklo") {
      return new THREE.MeshStandardMaterial({
        color: "#d6e6ea",
        transparent: true,
        opacity: 0.2,
        roughness: 0.06,
        metalness: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
        envMapIntensity: 0.9,
      });
    }
    if (k === "keramika") return new THREE.MeshStandardMaterial({ color: "#f4f4f1", roughness: 0.24, side: THREE.DoubleSide });
    if (k === "zavesi") return new THREE.MeshStandardMaterial({ color: "#efe9df", roughness: 0.95, side: THREE.DoubleSide });
    return new THREE.MeshStandardMaterial({ color: "#d0cbc3", roughness: 0.8 });
  }

  private sKarta(rolya: Rolya, opcii: THREE.MeshStandardMaterialParameters, bumpScale = 0.6): THREE.MeshStandardMaterial {
    const z = zayavka(RESERVEN, rolya, TAVAN);
    const kom = this.tx.vzemi(z.kluch, z.napravi);
    return new THREE.MeshStandardMaterial({ ...opcii, map: kom.map, bumpMap: kom.bump, bumpScale });
  }

  private dopalnitelni() {
    const d = (id: Dop, m: THREE.Material) => this.m.set(id, m);
    d("fasada", this.sKarta("obshto", { color: "#e6e1d8", roughness: 0.95 }));
    d("kapak", new THREE.MeshStandardMaterial({ color: "#cdc6bb", roughness: 0.95 }));
    // плътната шапка на стените в разрез (poché), както в архитектурен макет
    d("poshe", new THREE.MeshStandardMaterial({ color: "#2f3033", roughness: 0.9 }));
    d("ramka", new THREE.MeshStandardMaterial({ color: "#f3f2ef", roughness: 0.55 }));
    d("pervaz", new THREE.MeshStandardMaterial({ color: "#f1efea", roughness: 0.6 }));
    d("lajsna", new THREE.MeshStandardMaterial({ color: "#f6f3ec", roughness: 0.7 }));
    // LED лентата под тавана: само емисивен материал, без светлина.
    d("led", new THREE.MeshStandardMaterial({ color: "#fff1d9", emissive: "#ffd9a3", emissiveIntensity: 1.1, roughness: 0.5 }));
    d("vhodna", new THREE.MeshStandardMaterial({ color: "#4a4642", roughness: 0.62, metalness: 0.15 }));
    d("matrak", this.sKarta("tkan", { color: "#f3f1ec", roughness: 0.95 }, 1));
    d("cherno", new THREE.MeshStandardMaterial({ color: "#232426", roughness: 0.6 }));
    d("ekran", new THREE.MeshStandardMaterial({ color: "#0e0f11", roughness: 0.32 }));
    d("bialaTehnika", new THREE.MeshStandardMaterial({ color: "#f2f2ef", roughness: 0.42 }));
    d("lista", new THREE.MeshStandardMaterial({ color: "#ffffff", vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }));
    d("stablo", new THREE.MeshStandardMaterial({ color: "#6b5644", roughness: 0.9 }));
    d("saksiya", new THREE.MeshStandardMaterial({ color: "#cfc7bb", roughness: 0.85 }));
    d("pochva", new THREE.MeshStandardMaterial({ color: "#3a2e25", roughness: 1 }));
    // Крушката и абажурът светят съвсем слабо: лампата се чете, без сияние.
    d("krushka", new THREE.MeshStandardMaterial({ color: "#fbf3e4", emissive: "#ffe2b8", emissiveIntensity: 0.35, roughness: 0.6 }));
    d("abazhur", this.sKarta("tkan", { color: "#ece5d9", roughness: 0.95, side: THREE.DoubleSide, emissive: "#3a2f22", emissiveIntensity: 0.25 }, 0.8));
    d("knigi1", new THREE.MeshStandardMaterial({ color: "#8d8273", roughness: 0.85 }));
    d("knigi2", new THREE.MeshStandardMaterial({ color: "#5f6b70", roughness: 0.85 }));
    d("knigi3", new THREE.MeshStandardMaterial({ color: "#b9a88d", roughness: 0.85 }));
    d("fuga", new THREE.MeshStandardMaterial({ color: "#2e2b28", roughness: 0.9 }));
    d("granit", new THREE.MeshStandardMaterial({ color: "#56554f", roughness: 0.7 }));
    const kt = kotlonTekstura();
    this.postoyanni.push(kt);
    d("kotlon", new THREE.MeshStandardMaterial({ color: "#ffffff", map: kt, roughness: 0.3 }));
    d("inox", new THREE.MeshStandardMaterial({ color: "#c9cbcd", roughness: 0.38, metalness: 1 }));
    d("gumena", new THREE.MeshStandardMaterial({ color: "#3e3b37", roughness: 0.95 }));
    d("tamnoStaklo", new THREE.MeshStandardMaterial({ color: "#23272b", roughness: 0.25, transparent: true, opacity: 0.88 }));
    const ao = aoTekstura();
    const sn = senkaTekstura();
    this.postoyanni.push(ao, sn);
    d("ao", new THREE.MeshBasicMaterial({ color: "#000000", alphaMap: ao, transparent: true, opacity: 0.2, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    d("senka", new THREE.MeshBasicMaterial({ color: "#000000", alphaMap: sn, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  }
}
