/* Материалите на двете зали — матови, топли, като на снимките. */

import * as THREE from "three";
import type { ZalaKey } from "./tipove";
import * as T from "./teksturi";

type Std = THREE.MeshStandardMaterialParameters;

const mat = (p: Std) => new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, ...p });

/** Текстура с повторение: колко метра покрива едно повторение. */
function mashtab(t: THREE.Texture, m: number) {
  t.repeat.set(1 / m, 1 / m);
  return t;
}

export function napraviMateriali(zala: ZalaKey, ime: string) {
  const evropa = zala === "evropa";
  const lam = mashtab(T.lamperia(evropa ? "#a4673b" : "#b07a4c", evropa ? 3 : 5), 1);
  const lamTamna = mashtab(T.lamperia("#6b4429", 9), 1);
  const pod = mashtab(T.parket(evropa ? "#cbb291" : "#7a5338", evropa ? 21 : 23), 1.6);
  return {
    lamperia: mat({ map: lam, roughness: 0.72 }),
    vrata: mat({ map: lamTamna, roughness: 0.6 }),
    pod: mat({ map: pod, roughness: 0.62 }),
    kilim: mat({ map: mashtab(T.kilim("#b9a78d", 31), 0.8), roughness: 0.98 }),
    tavan: mat({ color: "#f4f2ee", roughness: 0.95, emissive: new THREE.Color("#f1ede6"), emissiveIntensity: 0.55 }),
    led: new THREE.MeshBasicMaterial({ color: "#fffaf0" }),
    staklo: mat({ map: T.matStaklo(), roughness: 0.35, emissive: new THREE.Color("#c9cfd0"), emissiveIntensity: 0.35 }),
    sivPanel: mat({ map: mashtab(T.sivPanel(), 1.2), roughness: 0.7 }),
    zavesa: mat({ map: T.zavesa(), roughness: 0.95, side: THREE.DoubleSide }),
    prozorec: new THREE.MeshBasicMaterial({ map: T.prozorec(41), color: "#f2f2f0" }),
    ramkaProzorec: mat({ color: "#e8e6e2", roughness: 0.5 }),
    klimatik: mat({ color: "#f1f1ef", roughness: 0.55 }),
    ekran: mat({ color: "#f3f2ee", roughness: 0.92 }),
    ramkaEkran: mat({ color: "#2b2c2e", roughness: 0.5 }),
    tablo: mat({ color: "#3c3f43", roughness: 0.85 }),
    tribuna: mat({ map: lamTamna.clone(), roughness: 0.6 }),
    tribunaLice: mat({ map: T.tribunaLice("#6b4429"), roughness: 0.6 }),
    zlato: mat({ color: "#d1a54b", metalness: 0.85, roughness: 0.32 }),
    // мебелите
    stolTap: mat({ color: evropa ? "#2a2b2e" : "#74777c", roughness: 0.92 }),
    stolMet: mat({ color: "#18191b", metalness: 0.55, roughness: 0.45 }),
    plot: mat({ map: mashtab(T.lamperia(evropa ? "#8e7560" : "#b59878", 13), 1.4), roughness: 0.55 }),
    ramkaMasa: mat({ color: evropa ? "#4a3d35" : "#4b4b4e", roughness: 0.7 }),
    senka: new THREE.MeshBasicMaterial({ map: T.senka(), color: "#000000", transparent: true, opacity: 0.38, depthWrite: false }),
    ao: new THREE.MeshBasicMaterial({ map: T.aoLenta(), color: "#000000", transparent: true, opacity: 0.22, depthWrite: false }),
    // фоайето
    fStena: mat({ color: "#e9e0d1", roughness: 0.92 }),
    fTavan: mat({ color: "#f2eee7", roughness: 0.95, emissive: new THREE.Color("#efe9df"), emissiveIntensity: 0.5 }),
    fPod: mat({ map: mashtab(T.kamak(51), 1.2), roughness: 0.42 }),
    tabela: mat({ map: T.tabela(ime), roughness: 0.5, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.06 }),
    saksiya: mat({ color: "#3b3936", roughness: 0.6 }),
    lista: mat({ color: "#4f6b3c", roughness: 0.85, flatShading: true }),
    // екстрите
    cherno: mat({ color: "#1d1e20", roughness: 0.5 }),
    stomana: mat({ color: "#9a9ea3", metalness: 0.8, roughness: 0.3 }),
    byalo: mat({ color: "#f7f6f2", roughness: 0.6 }),
    pokrivka: mat({ color: "#fbfaf6", roughness: 0.95 }),
    flipList: mat({ map: T.flipList(), roughness: 0.9 }),
    lach: new THREE.MeshBasicMaterial({ color: "#fff6e0", transparent: true, opacity: 0.07, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }),
    slaid: (() => {
      const s = T.slaid(ime);
      return mat({ map: s, emissiveMap: s, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.85, roughness: 0.9 });
    })(),
  };
}

export type Materiali = ReturnType<typeof napraviMateriali>;

/** Освобождава материалите и всички текстури в тях. */
export function osvobodiMateriali(m: Materiali) {
  for (const x of Object.values(m)) {
    const mm = x as THREE.Material & { map?: THREE.Texture | null; emissiveMap?: THREE.Texture | null };
    mm.map?.dispose();
    mm.emissiveMap?.dispose();
    mm.dispose();
  }
}
