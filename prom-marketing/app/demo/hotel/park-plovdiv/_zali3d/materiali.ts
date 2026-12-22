/* Материалите на двете зали: физически вярни (грапавост, метал, релеф), в топлите
   цветове от снимките. „v“ = носи вертексен цвят (релефът със затъмнени страни). */

import * as THREE from "three";
import { dab, mazilka, moket, plochi, ribenaKost, tkan } from "./darvo";
import * as K from "./kartini";
import type { ZalaKey } from "./tipove";
import { oborudvane } from "./podredbi";
import * as T from "./teksturi";

type Std = THREE.MeshStandardMaterialParameters;

const mat = (p: Std) => new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, ...p });
const v = (p: Std) => mat({ vertexColors: true, ...p });

/** Каквото е зад стъклата, се вижда само отвътре: погледнато отгоре, би стърчало край залата. */
function samoOtvatre<M extends THREE.Material>(m: M): M {
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace("void main() {", "void main() {\n  if ( cameraPosition.y > 3.4 ) discard;");
  };
  m.customProgramCacheKey = () => "samo-otvatre";
  return m;
}

/** Текстура с повторение: колко метра покрива едно повторение. */
function mashtab(t: THREE.Texture, u: number, w = u) {
  t.repeat.set(1 / u, 1 / w);
  return t;
}

export function napraviMateriali(zala: ZalaKey, ime: string) {
  const golyama = oborudvane(zala).golyama;
  const dabSvetal = mashtab(dab(golyama ? "#b48c60" : "#a47e57", golyama ? 3 : 5, 0.6), 0.9, 1.8);
  const orech = mashtab(dab("#6d4a32", 9), 0.9, 1.8);
  const venge = mashtab(dab("#57423a", 17, 0.7), 0.9, 1.8);
  const kamak = plochi(golyama ? "#76594a" : "#d9cfbf", 21, golyama ? 0.6 : 0.4);
  mashtab(kamak.map, 2.4);
  mashtab(kamak.rough, 2.4);
  const svetal = plochi("#cdbfa8", 33, 0.2);
  mashtab(svetal.map, 2.4);
  mashtab(svetal.rough, 2.4);
  const fk = plochi("#d8ccb8", 51, 0.18);
  mashtab(fk.map, 2.4);
  mashtab(fk.rough, 2.4);
  const kost = mashtab(ribenaKost("#9a6c44", 23), 1.1);
  kost.rotation = Math.PI / 4;
  const tk = mashtab(tkan(3), 0.09);
  const gips = mashtab(mazilka("#f1ede6", 4), 1.2);
  const plat = mashtab(tkan(8), 0.07);
  return {
    // ── стените и обшивките ──
    lamperia: v({ map: dabSvetal, bumpMap: dabSvetal, bumpScale: 0.6, roughness: 0.5 }),
    lamperiaTamna: v({ map: orech, bumpMap: orech, bumpScale: 0.5, roughness: 0.48 }),
    pervaz: v({ map: venge, roughness: 0.5 }),
    kasa: v({ map: orech, roughness: 0.45 }),
    tabla: v({ map: orech, bumpMap: orech, bumpScale: 0.5, roughness: 0.45 }),
    gips: v({ map: gips, roughness: 0.92 }),
    sivPanel: v({ color: "#5a5e64", roughness: 0.62 }),
    tabloPanel: v({ color: "#4c5157", roughness: 0.7 }),
    reshetka: v({ color: "#b9bbbd", metalness: 0.4, roughness: 0.5 }),
    vrata: mat({ map: orech, bumpMap: orech, bumpScale: 0.5, roughness: 0.42 }),
    // ── подовете ──
    pod: golyama ? mat({ map: kamak.map, roughnessMap: kamak.rough, roughness: 0.42 }) : mat({ map: kost, bumpMap: kost, bumpScale: 0.35, roughness: 0.4 }),
    podSvetal: mat({ map: svetal.map, roughnessMap: svetal.rough, roughness: 0.44 }),
    kilim: mat({ map: mashtab(moket("#4b4743", "rgba(196,170,128,0.34)", 31), 1), roughness: 0.98 }),
    podium: mat({ map: mashtab(moket("#3a3230", "rgba(120,100,80,0.12)", 37), 1), roughness: 0.98 }),
    fPod: mat({ map: fk.map, roughnessMap: fk.rough, roughness: 0.3 }),
    // ── таванът ──
    tavan: mat({ color: "#f3f0ea", roughness: 0.95 }),
    kasetaSvetlina: new THREE.MeshBasicMaterial({ vertexColors: true, color: "#f4f0e8" }),
    led: new THREE.MeshBasicMaterial({ color: new THREE.Color(5.2, 4.55, 3.55) }),
    aluminii: mat({ color: "#c9cbce", metalness: 0.85, roughness: 0.36 }),
    // ── стъкло, прозорци, завеси ──
    staklo: mat({ color: "#dfe9ea", roughness: 0.05, metalness: 0, transparent: true, opacity: 0.1, depthWrite: false }),
    matirano: mat({ color: "#dfe6e4", roughness: 0.55, transparent: true, opacity: 0.74, depthWrite: false, side: THREE.DoubleSide }),
    koridor: samoOtvatre(new THREE.MeshBasicMaterial({ map: K.koridor(), color: "#b9b2a8" })),
    koridorPod: samoOtvatre(new THREE.MeshBasicMaterial({ color: "#5c4a3b" })),
    koridorTavan: samoOtvatre(new THREE.MeshBasicMaterial({ color: "#a89c8c" })),
    gledka: samoOtvatre(new THREE.MeshBasicMaterial({ map: K.gledka(41), color: new THREE.Color(1.9, 1.9, 1.85) })),
    ramkaProzorec: mat({ color: "#e9e7e2", roughness: 0.42 }),
    zavesa: v({ map: plat, color: "#77757c", roughness: 0.96, side: THREE.DoubleSide }),
    tyul: new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.25, 1.24, 1.2), transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false }),
    // ── екранът и трибуната ──
    ekran: mat({ color: "#eeece6", roughness: 0.94, emissive: new THREE.Color("#fff6ea"), emissiveIntensity: 0.16 }),
    ramkaEkran: mat({ color: "#1b1c1e", roughness: 0.42 }),
    tribuna: mat({ map: venge, bumpMap: venge, bumpScale: 0.5, roughness: 0.42 }),
    tribunaLice: mat({ map: T.tribunaLice("#57423a"), roughness: 0.42 }),
    zlato: mat({ color: "#d6ac55", metalness: 0.95, roughness: 0.26 }),
    mesing: mat({ color: "#b98f4a", metalness: 0.95, roughness: 0.32 }),
    // ── мебелите ──
    stolTap: mat({ map: tk, bumpMap: tk, bumpScale: 0.5, color: golyama ? "#45474d" : "#93949a", roughness: 0.9 }),
    stolMet: mat({ color: "#1d1e21", metalness: 0.75, roughness: 0.34 }),
    plot: mat({ map: mashtab(dab(golyama ? "#a58460" : "#c2a27a", 13, 0.8), 0.9, 1.8), roughness: 0.4 }),
    ramkaMasa: golyama ? mat({ map: venge, roughness: 0.5 }) : mat({ color: "#26272a", metalness: 0.6, roughness: 0.42 }),
    voda: mat({ color: "#d5ebf5", roughness: 0.06, transparent: true, opacity: 0.42, depthWrite: false }),
    sinyo: mat({ color: "#1f55b5", roughness: 0.4 }),
    papka: mat({ color: "#2c2522", roughness: 0.52 }),
    list: mat({ color: "#f6f3ec", roughness: 0.9 }),
    senka: new THREE.MeshBasicMaterial({ map: T.senka(), color: "#000000", transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    ao: new THREE.MeshBasicMaterial({ map: T.aoLenta(), color: "#000000", transparent: true, opacity: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    // ── фоайето ──
    fStena: v({ map: mashtab(mazilka("#e8dcc8", 6), 1.2), roughness: 0.93 }),
    tabela: mat({ map: T.tabela(ime), roughness: 0.4, emissive: new THREE.Color("#ffffff"), emissiveMap: null, emissiveIntensity: 0.02 }),
    saksiya: mat({ color: "#3a3835", roughness: 0.45 }),
    prast: mat({ color: "#2b211a", roughness: 1 }),
    lista: mat({ color: "#4c7038", roughness: 0.62, side: THREE.DoubleSide }),
    kartina: mat({ map: K.kartina(), roughness: 0.75 }),
    // ── макетът отвън ──
    razrez: new THREE.MeshBasicMaterial({ color: "#2b2623" }),
    razrezSvetal: new THREE.MeshBasicMaterial({ color: "#b9cdd2" }),
    senkaMaket: new THREE.MeshBasicMaterial({ map: K.senkaMaket(), color: "#3a2a1a", transparent: true, opacity: 0.55, depthWrite: false }),
    // ── екстрите ──
    cherno: mat({ color: "#17181a", roughness: 0.45 }),
    stomana: mat({ color: "#b4b8bc", metalness: 0.92, roughness: 0.24 }),
    byalo: mat({ color: "#f4f2ed", roughness: 0.5 }),
    pokrivka: v({ map: plat, color: "#f7f3ea", roughness: 0.95, side: THREE.DoubleSide }),
    kafe: mat({ color: "#2a150b", roughness: 0.15 }),
    sladki: mat({ color: "#c98a45", roughness: 0.7 }),
    flipList: mat({ map: T.flipList(), roughness: 0.9 }),
    lach: new THREE.MeshBasicMaterial({ color: "#fff2d8", vertexColors: true, transparent: true, opacity: 0.09, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }),
    slaid: (() => {
      const s = T.slaid(ime);
      return mat({ color: "#000000", emissiveMap: s, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 1.25, roughness: 0.9 });
    })(),
  };
}

export type Materiali = ReturnType<typeof napraviMateriali>;

/** Освобождава материалите и всички текстури в тях. */
export function osvobodiMateriali(m: Materiali) {
  for (const x of Object.values(m)) {
    const mm = x as THREE.MeshStandardMaterial;
    for (const t of [mm.map, mm.emissiveMap, mm.bumpMap, mm.roughnessMap]) t?.dispose();
    mm.dispose();
  }
}
