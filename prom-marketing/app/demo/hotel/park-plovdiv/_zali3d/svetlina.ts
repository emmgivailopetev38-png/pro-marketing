/* Изпечената светлина: смята се веднъж на процесора за всяка голяма повърхност
   (под, стени, таван, фоайе) и става lightMap. Така топлите петна по ламперията,
   тъмните ъгли и дневната светлина струват нула на телефона. */

import * as THREE from "three";
import { oborudvane, VISOCHINA as H } from "./podredbi";
import { FOAYE, kaseti, lunichki, prozorci, STENA } from "./razmeri";
import type { ZalaKey } from "./tipove";

type V3 = [number, number, number];

interface Iztochnik {
  p: V3;
  /** накъде свети */
  n: V3;
  /** сила */
  i: number;
  /** степен на снопа: 1 = разсеяна плоскост, 20 = тесен конус */
  k: number;
  c: V3;
  /** по-далеч от това не се смята */
  r: number;
}

/** Кутията на помещението: от нея идват тъмните ъгли. */
interface Staya {
  a: V3;
  b: V3;
}

export interface Svyat {
  izt: Iztochnik[];
  staya: Staya;
  mashtab: number;
  okolo: V3;
}

/** Правоъгълник: начало, два ръба и нормала. */
export interface Pravo {
  o: V3;
  u: V3;
  v: V3;
  n: V3;
}

const TOPLO: V3 = [1, 0.88, 0.71];
const DEN: V3 = [0.9, 0.96, 1.04];

function tochka(p: V3, n: V3, sv: Svyat, izh: V3) {
  let r = 0;
  let g = 0;
  let b = 0;
  for (const s of sv.izt) {
    const dx = s.p[0] - p[0];
    const dy = s.p[1] - p[1];
    const dz = s.p[2] - p[2];
    const q = dx * dx + dy * dy + dz * dz;
    if (q > s.r * s.r) continue;
    const l = Math.sqrt(q) || 1e-3;
    const cp = (dx * n[0] + dy * n[1] + dz * n[2]) / l;
    if (cp <= 0) continue;
    const cs = -(dx * s.n[0] + dy * s.n[1] + dz * s.n[2]) / l;
    if (cs <= 0) continue;
    const kr = 1 - (l / s.r) ** 4;
    const e = ((s.i * cp * (s.k === 1 ? cs : cs ** s.k)) / Math.max(q, 0.03)) * kr;
    r += e * s.c[0];
    g += e * s.c[1];
    b += e * s.c[2];
  }
  // тъмнината в ъглите: колкото по-близо до друга стена, толкова по-малко небе се вижда
  let ao = 1;
  for (let i = 0; i < 3; i++) {
    if (Math.abs(n[i]) > 0.5) continue;
    ao *= 1 - 0.42 * Math.exp(-Math.max(0, p[i] - sv.staya.a[i]) / 0.3) - 0.12 * Math.exp(-Math.max(0, p[i] - sv.staya.a[i]) / 1.2);
    ao *= 1 - 0.42 * Math.exp(-Math.max(0, sv.staya.b[i] - p[i]) / 0.3) - 0.12 * Math.exp(-Math.max(0, sv.staya.b[i] - p[i]) / 1.2);
  }
  const m = sv.mashtab * (0.55 + 0.45 * ao);
  izh[0] = r * m + sv.okolo[0] * ao;
  izh[1] = g * m + sv.okolo[1] * ao;
  izh[2] = b * m + sv.okolo[2] * ao;
}

/** Изпича правоъгълника в текстура; stapka = метри на пиксел. */
export function izpechi(p: Pravo, sv: Svyat, stapka = 0.09) {
  const dl = (v: V3) => Math.hypot(v[0], v[1], v[2]);
  const w = Math.max(4, Math.min(256, Math.ceil(dl(p.u) / stapka)));
  const h = Math.max(4, Math.min(256, Math.ceil(dl(p.v) / stapka)));
  const data = new Uint16Array(w * h * 4);
  const izh: V3 = [0, 0, 0];
  const t: V3 = [0, 0, 0];
  const edno = THREE.DataUtils.toHalfFloat(1);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const a = (i + 0.5) / w;
      const b = (j + 0.5) / h;
      for (let k = 0; k < 3; k++) t[k] = p.o[k] + p.u[k] * a + p.v[k] * b + p.n[k] * 0.02;
      tochka(t, p.n, sv, izh);
      const q = (j * w + i) * 4;
      for (let k = 0; k < 3; k++) data[q + k] = THREE.DataUtils.toHalfFloat(izh[k]);
      data[q + 3] = edno;
    }
  const tx = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
  tx.minFilter = tx.magFilter = THREE.LinearFilter;
  tx.channel = 1;
  tx.needsUpdate = true;
  return tx;
}

/** Нагласява силата така, че средата на пода да е толкова светла. */
function nagodi(sv: Svyat, y: number, cel: number) {
  const izh: V3 = [0, 0, 0];
  const { a, b } = sv.staya;
  const ok = sv.okolo;
  sv.okolo = [0, 0, 0];
  sv.mashtab = 1;
  let s = 0;
  let n = 0;
  for (let i = 1; i < 6; i++)
    for (let j = 1; j < 6; j++) {
      tochka([a[0] + ((b[0] - a[0]) * i) / 6, y + 0.02, a[2] + ((b[2] - a[2]) * j) / 6], [0, 1, 0], sv, izh);
      s += izh[1];
      n++;
    }
  sv.mashtab = cel / Math.max(1e-6, s / n);
  sv.okolo = ok;
  return sv;
}

/** Осветлението на залата: линиите в касетите, луничките по борда и прозорците. */
export function svyatZala(zala: ZalaKey): Svyat {
  const o = oborudvane(zala);
  const izt: Iztochnik[] = [];
  for (const k of kaseti(zala)) {
    const n = 5;
    for (let i = 0; i < n; i++) izt.push({ p: [k.x + (((i + 0.5) / n - 0.5) * k.w * 3) / 4, H + 0.1, k.z], n: [0, -1, 0], i: 1 / n, k: 1, c: TOPLO, r: 14 });
  }
  for (const l of lunichki(zala)) izt.push({ p: [l.x, H, l.z], n: [0, -1, 0], i: 0.62, k: 7, c: TOPLO, r: 5 });
  for (const z of prozorci(zala))
    for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) izt.push({ p: [0.05, 0.45 + j * 0.7, z + (i - 0.5) * 0.7], n: [1, 0, 0], i: 0.34, k: 1, c: DEN, r: 12 });
  return nagodi({ izt, staya: { a: [0, 0, 0], b: [o.sh, H, o.d] }, mashtab: 1, okolo: o.golyama ? [0.34, 0.315, 0.28] : [0.36, 0.345, 0.325] }, 0, o.golyama ? 0.62 : 0.6);
}

/** Осветлението на фоайето: лунички и двата аплика до вратата. */
export function svyatFoaye(zala: ZalaKey, fx0: number, fw: number, fh: number, lampi: { x: number; z: number }[], aplici: V3[]): Svyat {
  const o = oborudvane(zala);
  const izt: Iztochnik[] = lampi.map((l) => ({ p: [l.x, fh, l.z], n: [0, -1, 0], i: 1, k: 3, c: TOPLO, r: 9 }));
  for (const p of aplici) for (const n of [[0, 1, 0], [0, -1, 0]] as V3[]) izt.push({ p, n, i: 0.35, k: 2, c: TOPLO, r: 3 });
  const z0 = o.d + STENA;
  return nagodi({ izt, staya: { a: [fx0, 0, z0], b: [fx0 + fw, fh, z0 + FOAYE] }, mashtab: 1, okolo: [0.34, 0.315, 0.28] }, 0, 0.55);
}

/** Материалът на голяма повърхност: разсеяната светлина идва само от изпеченото,
    от средата остават отраженията. */
export function sasSvetlina<M extends THREE.MeshStandardMaterial>(m: M, lm: THREE.Texture, k = 1): M {
  const c = m.clone() as M;
  c.lightMap = lm;
  c.lightMapIntensity = Math.PI * k;
  const staro = m.onBeforeCompile;
  c.onBeforeCompile = (sh, r) => {
    staro?.call(m, sh, r);
    sh.fragmentShader = sh.fragmentShader.replace(
      "#include <lights_fragment_maps>",
      THREE.ShaderChunk.lights_fragment_maps.replace("iblIrradiance += getIBLIrradiance( geometryNormal );", ""),
    );
  };
  c.customProgramCacheKey = () => "izpecheno";
  c.addEventListener("dispose", () => lm.dispose());
  return c;
}

/** uv1 за lightMap-а: мястото на всяка точка върху правоъгълника. */
export function uvSvetlina(g: THREE.BufferGeometry, p: Pravo) {
  const poz = g.attributes.position;
  const uv = new Float32Array(poz.count * 2);
  const lu = p.u[0] ** 2 + p.u[1] ** 2 + p.u[2] ** 2;
  const lv = p.v[0] ** 2 + p.v[1] ** 2 + p.v[2] ** 2;
  for (let i = 0; i < poz.count; i++) {
    const x = poz.getX(i) - p.o[0];
    const y = poz.getY(i) - p.o[1];
    const z = poz.getZ(i) - p.o[2];
    uv[i * 2] = (x * p.u[0] + y * p.u[1] + z * p.u[2]) / lu;
    uv[i * 2 + 1] = (x * p.v[0] + y * p.v[1] + z * p.v[2]) / lv;
  }
  g.setAttribute("uv1", new THREE.BufferAttribute(uv, 2));
  return g;
}
