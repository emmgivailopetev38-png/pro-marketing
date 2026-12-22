/* Материалите на двете зали: с карти за цвят, релеф и грапавост. Матово, топло, без гланц. */

import * as THREE from "three";
import { flipList, nadpis, slaid, tabela } from "../teksturi";
import { boya, darvo, moket, plat, plochki } from "./karti";
import type { Kach } from "./forma";
import { MARKA } from "./marka";
import { kopie, type Karti } from "./smyatane";
import { stenaStaklo } from "./staklo";
import * as Z from "./znaci";

type Std = THREE.MeshStandardMaterialParameters;
type Fiz = THREE.MeshPhysicalMaterialParameters;

const mat = (p: Std) => new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, ...p });

/** Материал от карти; (mx, my) — колко метра покрива едно повторение. */
function pbr(k: Karti, mx: number, my: number, p: Fiz & { relef?: number; legnalo?: boolean } = {}) {
  const { relef = 1, legnalo = false, ...ost } = p;
  for (const t of [k.map, k.normalMap, k.roughnessMap]) {
    t.repeat.set(1 / mx, 1 / my);
    if (legnalo) t.rotation = Math.PI / 2;
  }
  const q = { map: k.map, normalMap: k.normalMap, roughnessMap: k.roughnessMap, roughness: 1, metalness: 0, normalScale: new THREE.Vector2(relef, relef), ...ost };
  return ost.sheen || ost.clearcoat ? new THREE.MeshPhysicalMaterial(q) : new THREE.MeshStandardMaterial(q);
}

const svet = (map: THREE.Texture | null, cvyat: string, sila: number) =>
  new THREE.MeshBasicMaterial({ map, color: new THREE.Color(cvyat).multiplyScalar(sila), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });

const tamni = (map: THREE.Texture, sila: number) =>
  new THREE.MeshBasicMaterial({ map, color: new THREE.Color(sila, sila, sila), blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneMinusSrcColorFactor, transparent: true, depthWrite: false, toneMapped: false });

/** Стъкло без пречупване: в средата прозрачно, по ръба плътно (както се вижда истинска чаша). */
function stakleno(sreda: number, rab: number, p: Std) {
  const m = mat({ transparent: true, depthWrite: false, ...p });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      "#include <opaque_fragment>",
      `float fr = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 2.2);
       diffuseColor.a = clamp(mix(${sreda.toFixed(3)}, ${rab.toFixed(3)}, fr) + dot(reflectedLight.directSpecular + reflectedLight.indirectSpecular, vec3(.33)) * .8, 0., 1.);
       #include <opaque_fragment>`,
    );
  };
  m.customProgramCacheKey = () => `staklo${sreda}|${rab}`;
  return m;
}

/** Сметнатите карти се пазят: връщането в другата зала е почти мигновено. На телефон — не, заради паметта. */
const KESH = new Map<string, Karti>();

/** При напускане на страницата: картите заемат над 100 MB. Живите материали държат свои копия. */
export function izchistiKesh() {
  for (const q of KESH.values()) for (const t of [q.map, q.normalMap, q.roughnessMap]) t.dispose();
  KESH.clear();
}

export function napraviMat(golyama: boolean, ime: string, k: Kach) {
  /** картите, които още се смятат — в реда, в който се виждат при влизане */
  const chakat: { kl: string; q: Karti }[] = [];
  const pazi = (kl: string, fn: () => Karti) => {
    let q = k.fino ? KESH.get(kl) : undefined;
    if (!q) q = fn();
    if (q.rabota) chakat.push({ kl, q });
    if (!k.fino) return q;
    KESH.set(kl, q);
    return kopie(q);
  };
  const W = k.fino ? 2048 : 1024;
  const H = k.fino ? 1024 : 512;
  const S = k.fino ? 512 : 256;

  const lamK = pazi(`lamK${golyama}`, () => darvo({ w: W, h: H, mx: 2.6, my: 3.2, svetlo: golyama ? "#c0946a" : "#b8916f", tamno: golyama ? "#7f573b" : "#795a44", dski: [19, 12, 23, 9, 16, 21, 11, 24, 14, 20, 17, 22, 10, 18], prav: 0.25, seed: golyama ? 3 : 5 }));
  const rebraK = pazi(`rebraK${golyama}`, () => darvo({ w: S * 2, h: S, mx: 0.8, my: 3.2, svetlo: golyama ? "#b2865d" : "#a88263", tamno: golyama ? "#6f4b33" : "#6b4f3c", dski: [1], prav: 0.6, seed: 31 }));
  const vrataK = pazi("vrataK", () => darvo({ w: S * 2, h: S, mx: 0.9, my: 2.4, svetlo: "#5b3b28", tamno: "#2f1c12", dski: [1], prav: 0.35, seed: 9, gr: 0.5 }));
  const plotK = pazi(`plotK${golyama}`, () => darvo({ w: S * 2, h: S, mx: 0.9, my: 1.9, svetlo: golyama ? "#93735a" : "#bfa687", tamno: golyama ? "#6f5442" : "#8d7355", dski: [1], prav: 0.55, seed: 13, gr: 0.5 }));
  const korpusK = pazi("korpusK", () => darvo({ w: S * 2, h: S, mx: 0.8, my: 1.7, svetlo: "#5d4a42", tamno: "#372a26", dski: [1], prav: 0.9, seed: 17, gr: 0.56 }));
  const shiferK = pazi("shiferK", () => boya(S, "#4b5058", "darvo", 5));
  const mazK = pazi("mazK", () => boya(S, "#f3f0ea", "mazilka", 8));
  const podK = pazi(`podK${golyama}`, () => plochki({ w: k.fino ? 1280 : 768, broi: 5, cvyat: golyama ? "#836549" : "#655049", petna: golyama ? "#5c4431" : "#41332d", fuga: golyama ? "#4a372b" : "#332620", seed: 21, gr: 0.55 }));
  const kremK = pazi("kremK", () => plochki({ w: W / 2, broi: 3, cvyat: "#ded1b8", petna: "#c3b090", fuga: "#94866f", seed: 22, gr: 0.52 }));
  const moketK = pazi(`moketK${golyama}`, () => moket(golyama ? 16 : W / 2, "#6a6c72", "#83858b", 3));
  const stolK = pazi(`stolK${golyama}`, () => (golyama ? plat(S, 28, "#2b2c30", 0.5, 4) : plat(S, 34, "#76777b", 0.6, 6, 1.1)));
  const zavK = pazi(`zavK${golyama}`, () => plat(golyama ? 16 : S, 40, "#77747a", 0.28, 8, 0.8));
  const lenK = pazi("lenK", () => plat(S, 44, "#f4f1ea", 0.08, 9, 0.6));
  const nd = nadpis("Екран");
  const zlatoZnak = Z.znakTex();
  const slaidT = slaid(ime, MARKA.hotel);
  slaidT.anisotropy = 8;

  // първо фоайето (там започва входът), после стените и подът на залата
  const RED = ["kremK", "vrataK", "mazK", "lamK", "podK", "moketK", "stolK"];
  const red = (kl: string) => (RED.findIndex((x) => kl.startsWith(x)) + RED.length + 1) % (RED.length + 1);
  chakat.sort((a, b) => red(a.kl) - red(b.kl));

  return {
    lamperia: pbr(lamK, 2.6, 3.2, { relef: 0.9 }),
    rebra: pbr(rebraK, 0.8, 3.2, { relef: 0.8 }),
    vrata: pbr(vrataK, 0.9, 2.4, { relef: 0.7 }),
    shifer: pbr(shiferK, 0.55, 0.55, { relef: 0.55 }),
    pod: pbr(podK, 3, 3, { relef: 0.9 }),
    podKrem: pbr(kremK, 1.8, 1.8, { relef: 0.9 }),
    fPod: pbr(kopie(kremK), 1.8, 1.8, { relef: 0.9 }),
    moket: pbr(moketK, 1.2, 1.2, { relef: 0.9 }),
    tavan: pbr(mazK, 1.2, 1.2, { relef: 0.35 }),
    stena: pbr(kopie(mazK), 0.9, 0.9, { relef: 0.6, color: new THREE.Color("#f0e4d2") }),
    byalaBoya: mat({ color: "#efece5", roughness: 0.55 }),
    perv: mat({ color: "#201d1c", roughness: 0.55 }),
    plot: pbr(plotK, 0.9, 1.9, { relef: 0.5, legnalo: true }),
    korpus: pbr(korpusK, 0.8, 1.7, { relef: 0.6, legnalo: true }),
    korpusPrav: pbr(kopie(korpusK), 0.8, 1.7, { relef: 0.6 }),
    // метали
    stomana: mat({ color: "#b9bcc0", metalness: 1, roughness: 0.34 }),
    chernMetal: mat({ color: "#26272a", roughness: 0.5 }),
    mesing: mat({ color: "#b98f4c", metalness: 1, roughness: 0.38 }),
    cherno: mat({ color: "#1f2022", roughness: 0.48 }),
    byalo: mat({ color: "#ebeae6", roughness: 0.42 }),
    // тъкани
    stolPlat: pbr(stolK, 0.07, 0.07, { relef: 0.9, sheen: 0.35, sheenRoughness: 0.7, sheenColor: new THREE.Color(golyama ? "#4a4c52" : "#a4a6ab") }),
    zavesa: pbr(zavK, 0.12, 0.12, { relef: 0.7, side: THREE.DoubleSide, sheen: 0.3, sheenRoughness: 0.8, sheenColor: new THREE.Color("#a09da6") }),
    pokrivka: pbr(lenK, 0.11, 0.11, { relef: 0.5, side: THREE.DoubleSide, sheen: 0.25, sheenRoughness: 0.7, sheenColor: new THREE.Color("#ffffff") }),
    perde: mat({ color: "#fbfaf6", roughness: 0.95, transparent: true, opacity: 0.5, side: THREE.DoubleSide, emissive: new THREE.Color("#eef3f6"), emissiveIntensity: 0.75, depthWrite: false }),
    // стъкло
    staklo: stakleno(0.07, 0.35, { color: "#aebdb6", roughness: 0.04, depthWrite: false, side: THREE.DoubleSide }),
    chasha: stakleno(0.05, 0.85, { color: "#c4d2d8", roughness: 0.04, envMapIntensity: 1.6, side: THREE.DoubleSide }),
    butilka: stakleno(0.16, 0.85, { color: "#a9cbe4", roughness: 0.07, envMapIntensity: 1.6 }),
    voda: mat({ color: "#dcebf2", roughness: 0.04, transparent: true, opacity: 0.35, depthWrite: false }),
    folio: mat({ map: Z.folio(k.fino ? 2048 : 1024), roughness: 0.55, transparent: true, depthWrite: false, side: THREE.DoubleSide }),
    stakloStena: stenaStaklo(),
    rabStaklo: mat({ color: "#a9beb2", roughness: 0.25 }),
    alum: mat({ color: "#a8abaf", metalness: 1, roughness: 0.42 }),
    koridor: pbr(kopie(mazK), 0.9, 0.9, { relef: 0.6, color: new THREE.Color("#8d8477") }),
    koridorPod: pbr(kopie(kremK), 1.8, 1.8, { relef: 0.9, color: new THREE.Color("#8f887c") }),
    // маса
    porcelan: mat({ color: "#f5f3ee", roughness: 0.22 }),
    kafe: mat({ color: "#2b1509", roughness: 0.25 }),
    etiket: mat({ color: "#2c5fa8", roughness: 0.5 }),
    kapachka: mat({ color: "#2458a6", roughness: 0.45 }),
    papka: mat({ map: Z.papka(golyama ? "papka" : "list"), roughness: golyama ? 0.42 : 0.9 }),
    himikal: mat({ color: "#1f3f8c", roughness: 0.35 }),
    cvetya: mat({ vertexColors: true, roughness: 0.78, side: THREE.DoubleSide }),
    hrana: mat({ vertexColors: true, roughness: 0.62 }),
    // екран, техника
    ekran: mat({ color: "#e9e8e3", roughness: 0.9 }),
    slaid: mat({ color: "#000000", emissiveMap: slaidT, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 1.25, roughness: 0.95 }),
    flipList: mat({ map: flipList(), roughness: 0.92, side: THREE.DoubleSide }),
    lach: new THREE.MeshBasicMaterial({ color: "#fff6e0", transparent: true, opacity: 0.011, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }),
    izhod: new THREE.MeshBasicMaterial({ map: Z.izhod(), color: new THREE.Color(1.25, 1.25, 1.25) }),
    tabela: mat({ map: tabela(ime), roughness: 0.45 }),
    znak: mat({ map: zlatoZnak, transparent: true, alphaTest: 0.35, metalness: 0.75, roughness: 0.32 }),
    kartina: mat({ map: Z.kartina(4), roughness: 0.8 }),
    etiketEkran: new THREE.MeshBasicMaterial({ map: nd.t, transparent: true, depthWrite: false }),
    // светлина
    led: new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff1dc").multiplyScalar(5) }),
    abazhur: mat({ color: "#f7ead2", roughness: 0.9, emissive: new THREE.Color("#ffcf94"), emissiveIntensity: 1.5, side: THREE.DoubleSide }),
    navan: new THREE.MeshBasicMaterial({ map: Z.gradina(41), color: new THREE.Color("#ffffff").multiplyScalar(2.6) }),
    ivica: svet(Z.siyanie("lenta"), "#ffbf7d", 0.55),
    konus: svet(Z.siyanie("konus"), "#ffc88e", 0.5),
    krag: svet(Z.siyanie("krag"), "#ffe9cc", 0.42),
    // тъмнина (умножава отдолу): в ъглите и под мебелите във фоайето
    ao: tamni(Z.siyanie("lenta"), 0.34),
    petno: tamni(Z.siyanie("krag"), 0.75),
    listo: mat({ color: "#44603a", roughness: 0.6, side: THREE.DoubleSide }),
    saksiya: mat({ color: "#55524d", roughness: 0.75 }),
    prast: mat({ color: "#2a1d14", roughness: 1 }),
    nadpisAspekt: nd.aspekt,
    hotel: MARKA.hotel,
    chakat: chakat.map((x) => x.q),
  };
}

export type MatD = ReturnType<typeof napraviMat>;

const materiali = (m: MatD) => Object.values(m).filter((x): x is THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial | THREE.MeshBasicMaterial => x instanceof THREE.Material);

/** Подовете носят една обща карта на контактните сенки. */
export const podove = (m: MatD) => [m.pod, m.podKrem, m.moket] as THREE.MeshStandardMaterial[];

export function osvobodiMat(m: MatD) {
  for (const x of materiali(m)) {
    for (const v of Object.values(x)) if (v instanceof THREE.Texture) v.dispose();
    x.dispose();
  }
}
