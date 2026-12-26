// Материалите на сцената: по един MeshStandardMaterial на MatKlyuch (от проекта)
// плюс неизменните (фасада, PVC дограма, перваз…). При смяна на вариант
// материалите се обновяват на място: сменят се само цвят, карти и грапавост.
// Картите присъстват винаги (неутрална, когато няма шарка), за да не се
// прекомпилират шейдърите при всяка смяна. Всичко е матово: без гланц и сияние.

import { petnoTekstura, plamakTekstura } from "./ogan3d";
import { darvetaTekstura, kupolTekstura } from "./fon3d";
import * as THREE from "three";
import { TAVAN, type Vid } from "./danni";
import type { MatKlyuch, MaterialInfo } from "./tipove";
import { STILOVE, type StilId } from "./stil3d";
import { Teksturi, aoTekstura, kotlonTekstura, senkaTekstura, zayavka, type Rolya } from "./teksturi";
import { fon, kartina, siyanieTekstura, tochkaTekstura, treva } from "./teksturi2";

export type Dop =
  | "fasada"
  | "kapak"
  | "ramka"
  | "pervaz"
  | "vhodna"
  | "zemya"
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
  | "senka"
  | "led" // светеща LED лента
  | "plamak"
  | "zhar"
  | "siyanie" // меко топло сияние около LED (добавя се към картината)
  | "treva"
  | "nebe"
  | "kartina1"
  | "kartina2"
  | "kartina3"
  | "oblicovka" // каменната облицовка на камината
  | "tyul" // тънкото перде
  | "deking"
  | "iztrivalka"
  | "petno"
  | "darveta"
  | "kupol"
  | "pateka"
  | "tapiceria" // тапицерията на таблата и столовете
  | "svesht"
  | "tochka"; // „ела тук“ на пода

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

  // Връща true, ако нещо се е сменило.
  obnovi(materiali: Partial<Record<MatKlyuch, MaterialInfo>>, stilId: StilId = "klasika"): boolean {
    let promyana = false;
    const kozha = STILOVE[stilId].divan === "kozha";
    for (const k of VSICHKI_KLYUCHOVE) {
      const vid = materiali[k]?.vid ?? RESERVEN;
      const kluchVid = JSON.stringify(vid) + (k === "divan" && kozha ? "k" : "");
      const star = this.s.get(k);
      if (star && star.vid === kluchVid) continue;
      promyana = true;
      const mat = this.m.get(k) as THREE.MeshStandardMaterial;
      let novTex: string | null = null;
      const bez = BEZ_KARTA.has(k);
      if (!bez) {
        const rolya: Rolya = k === "divan" && kozha ? "kozha" : TEKSTIL.has(k) ? "tkan" : k === "kilim" ? "kilim" : "obshto";
        const z = zayavka(vid, rolya, TAVAN);
        novTex = z.kluch;
        const kom = this.tx.vzemi(z.kluch, z.napravi);
        const imashe = mat.map !== null;
        mat.map = kom.map;
        mat.normalMap = kom.norm ?? null;
        mat.roughnessMap = kom.grub ?? null;
        const ns = vid.tip === "plochka" || vid.tip === "parket" || vid.tip === "lamperia" ? 1 : TEKSTIL.has(k) || k === "kilim" ? 0.9 : 0.6;
        mat.normalScale.set(ns, ns);
        mat.color.set(kom.cvetna ? "#ffffff" : cvyatNaVid(vid));
        if (!imashe) mat.needsUpdate = true;
      } else {
        mat.color.set(cvyatNaVid(vid));
      }
      mat.roughness = grubNaVid(vid, k);
      mat.metalness = 0;
      if (k === "divan") {
        const f = mat as THREE.MeshPhysicalMaterial;
        f.roughness = kozha ? 0.74 : mat.roughness;
        f.sheen = kozha ? 0 : 0.6;
        f.clearcoat = 0;
        if (kozha) f.normalScale.set(1.25, 1.25);
        f.clearcoatRoughness = 0.55;
        f.needsUpdate = true;
      }
      if (k === "metalSmesitel" || k === "metalMebeli" || k === "uredi") {
        if (vid.tip === "metal") {
          mat.metalness = 1;
          mat.roughness = Math.max(0.3, vid.grub);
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
        mat.roughness = 0.16; // без остри искри от лампите по стъклата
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
    if (k === "divan") return new THREE.MeshPhysicalMaterial({ color: "#d0cbc3", roughness: 0.8, sheenColor: new THREE.Color("#fff4e6"), sheenRoughness: 0.6 });
    if (k === "zavesi") return new THREE.MeshStandardMaterial({ color: "#efe9df", roughness: 0.95, side: THREE.DoubleSide });
    return new THREE.MeshStandardMaterial({ color: "#d0cbc3", roughness: 0.8 });
  }

  private sKarta(rolya: Rolya, opcii: THREE.MeshStandardMaterialParameters, bumpScale = 0.6): THREE.MeshStandardMaterial {
    const z = zayavka(RESERVEN, rolya, TAVAN);
    const kom = this.tx.vzemi(z.kluch, z.napravi);
    return new THREE.MeshStandardMaterial({ ...opcii, map: kom.map, normalMap: kom.norm, roughnessMap: kom.grub, normalScale: new THREE.Vector2(bumpScale, bumpScale) });
  }

  private dopalnitelni() {
    const d = (id: Dop, m: THREE.Material) => this.m.set(id, m);

    d("kapak", new THREE.MeshStandardMaterial({ color: "#cdc6bb", roughness: 0.95 }));
    d("ramka", new THREE.MeshStandardMaterial({ color: "#f3f2ef", roughness: 0.55 }));
    d("pervaz", new THREE.MeshStandardMaterial({ color: "#f1efea", roughness: 0.6 }));
    d("vhodna", new THREE.MeshStandardMaterial({ color: "#4a4642", roughness: 0.62, metalness: 0.15 }));
    d("zemya", new THREE.MeshStandardMaterial({ color: "#e3ddd3", roughness: 1 }));
    d("matrak", this.sKarta("tkan", { color: "#f3f1ec", roughness: 0.95 }, 1));
    d("cherno", new THREE.MeshStandardMaterial({ color: "#232426", roughness: 0.6 }));
    d("ekran", new THREE.MeshStandardMaterial({ color: "#0e0f11", roughness: 0.32 }));
    d("bialaTehnika", new THREE.MeshStandardMaterial({ color: "#f2f2ef", roughness: 0.42 }));
    d("lista", new THREE.MeshStandardMaterial({ color: "#ffffff", vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }));
    d("stablo", new THREE.MeshStandardMaterial({ color: "#6b5644", roughness: 0.9 }));
    d("saksiya", new THREE.MeshStandardMaterial({ color: "#cfc7bb", roughness: 0.85 }));
    d("pochva", new THREE.MeshStandardMaterial({ color: "#3a2e25", roughness: 1 }));
    // Крушката и абажурът светят съвсем слабо: лампата се чете, без сияние.
    // Крушките светят топло (2700 K): само те минават прага на сиянието.
    d("krushka", new THREE.MeshStandardMaterial({ color: "#fbf3e4", emissive: "#ffd9a6", emissiveIntensity: 7, roughness: 0.6 }));
    d("abazhur", this.sKarta("tkan", { color: "#efe6d6", roughness: 0.95, side: THREE.DoubleSide, emissive: "#ffcf96", emissiveIntensity: 0.55 }, 0.8));
    d("led", new THREE.MeshStandardMaterial({ color: "#fff1dc", emissive: "#ffd6a0", emissiveIntensity: 2.2, roughness: 0.7 }));
    const pl = plamakTekstura();
    this.postoyanni.push(pl);
    d("plamak", new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffffff").multiplyScalar(1.5), map: pl, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    d("zhar", new THREE.MeshStandardMaterial({ color: "#2a1a12", emissive: "#ff5a1e", emissiveIntensity: 2.2, roughness: 1 }));
    const si = siyanieTekstura();
    const tr = treva();
    const fn = fon();
    const tc = tochkaTekstura();
    this.postoyanni.push(si, tr, fn, tc);
    d("siyanie", new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffc98a").multiplyScalar(0.85), map: si, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    d("treva", new THREE.MeshStandardMaterial({ vertexColors: true, color: "#5b6b45", map: tr, roughness: 1 }));
    d("nebe", new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffffff").multiplyScalar(1.3), map: fn, side: THREE.BackSide, fog: false }));
    for (const i of [1, 2, 3] as const) {
      const kt2 = kartina(i);
      this.postoyanni.push(kt2);
      d(`kartina${i}`, new THREE.MeshStandardMaterial({ color: "#ffffff", map: kt2, roughness: 0.7 }));
    }
    const ob = zayavka({ tip: "kamak", osnova: "#e6d9c3", zhilki: "#b9a888", grub: 0.9 }, "oblicovka", TAVAN);
    const obk = this.tx.vzemi(ob.kluch, ob.napravi);
    d("oblicovka", new THREE.MeshStandardMaterial({ color: "#ffffff", map: obk.map, normalMap: obk.norm, roughnessMap: obk.grub, normalScale: new THREE.Vector2(1.6, 1.6), roughness: 0.95 }));
    d("tyul", this.sKarta("tkan", { color: "#fbf8f2", roughness: 1, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false }, 0.4));
    const dk = zayavka({ tip: "parket", svetlo: "#9a7a58", osnova: "#84674a", tamno: "#5d4733", daskaSh: 0.14, daskaD: 2.4, grub: 0.85 }, "obshto", TAVAN);
    const dkk = this.tx.vzemi(dk.kluch, dk.napravi);
    // фасадата: дървена обшивка на хоризонтални дъски (ширината е примерна)
    const fs = zayavka({ tip: "parket", svetlo: "#cdb692", osnova: "#bba27c", tamno: "#8e7655", daskaSh: 0.14, daskaD: 3.2, grub: 0.8 }, "obshto", TAVAN);
    const fsk = this.tx.vzemi(fs.kluch, fs.napravi);
    d("fasada", new THREE.MeshStandardMaterial({ color: "#ffffff", map: fsk.map, normalMap: fsk.norm, roughnessMap: fsk.grub, normalScale: new THREE.Vector2(1.5, 1.5), roughness: 0.9 }));
    const pt = petnoTekstura();
    this.postoyanni.push(pt);
    d("petno", new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffc98a").multiplyScalar(0.7), map: pt, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    const kp = kupolTekstura();
    this.postoyanni.push(kp);
    d("kupol", new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffffff").multiplyScalar(1.3), map: kp, side: THREE.BackSide, fog: false }));
    const dv = darvetaTekstura();
    this.postoyanni.push(dv);
    d("darveta", new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffffff").multiplyScalar(1.05), map: dv, transparent: true, alphaTest: 0.5, side: THREE.BackSide, fog: false }));
    d("pateka", this.sKarta("obshto", { color: "#8f887c", roughness: 0.95 }, 1));
    d("iztrivalka", this.sKarta("kilim", { color: "#5d4a35", roughness: 1 }, 1));
    d("deking", new THREE.MeshStandardMaterial({ color: "#ffffff", map: dkk.map, normalMap: dkk.norm, roughnessMap: dkk.grub, roughness: 0.95 }));
    d("tapiceria", this.sKarta("tkan", { color: "#ddd2c0", roughness: 0.96 }, 0.9));
    d("svesht", new THREE.MeshStandardMaterial({ color: "#f3ead8", roughness: 0.6, emissive: "#ffb878", emissiveIntensity: 0.25 }));
    d("tochka", new THREE.MeshBasicMaterial({ color: "#ffffff", map: tc, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    d("knigi1", new THREE.MeshStandardMaterial({ color: "#8d8273", roughness: 0.85 }));
    d("knigi2", new THREE.MeshStandardMaterial({ color: "#5f6b70", roughness: 0.85 }));
    d("knigi3", new THREE.MeshStandardMaterial({ color: "#b9a88d", roughness: 0.85 }));
    d("fuga", new THREE.MeshStandardMaterial({ color: "#1c1a18", roughness: 0.95 }));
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
