/* Смятането на картите на порции. Материалът тръгва веднага с груба карта (няколко десетки
   пиксела от същата функция), а пълната се смята по малко на кадър и я заменя — без да спира нишката. */

import * as THREE from "three";

export interface Karti {
  map: THREE.DataTexture;
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
  /** остатъкът от работата; null — картата е пълна */
  rabota: Generator<void, void> | null;
  /** всички копия с друго завъртане/мащаб — делят едни и същи данни */
  kopia: Karti[];
  izvor?: Karti;
}

/** o = [r, g, b (0–255 sRGB), височина 0–1, грапавост 0–1] */
type Piksel = (u: number, v: number, o: Float32Array) => void;
type Bait = Uint8Array<ArrayBuffer>;

function tex(d: Bait, w: number, h: number, srgb: boolean) {
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

/** Смята трите карти ред по ред; на всеки ред може да се спре. */
function* smetni(w: number, h: number, sila: number, fn: Piksel): Generator<void, [Bait, Bait, Bait]> {
  const cv = new Uint8Array(w * h * 4);
  const gr = new Uint8Array(w * h * 4);
  const nm = new Uint8Array(w * h * 4);
  const vis = new Float32Array(w * h);
  const o = new Float32Array(5);
  for (let y = 0, i = 0; y < h; y++) {
    for (let x = 0; x < w; x++, i++) {
      fn((x + 0.5) / w, (y + 0.5) / h, o);
      const j = i * 4;
      for (let c = 0; c < 3; c++) cv[j + c] = Math.max(0, Math.min(255, o[c]));
      cv[j + 3] = 255;
      vis[i] = o[3];
      gr[j + 1] = Math.max(0, Math.min(255, o[4] * 255));
      gr[j + 3] = 255;
    }
    yield;
  }
  for (let y = 0, i = 0; y < h; y++) {
    const g = ((y + h - 1) % h) * w;
    const d = ((y + 1) % h) * w;
    for (let x = 0; x < w; x++, i++) {
      const dx = (vis[y * w + ((x + w - 1) % w)] - vis[y * w + ((x + 1) % w)]) * sila;
      const dy = (vis[g + x] - vis[d + x]) * sila;
      const k = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      const j = i * 4;
      nm[j] = (dx * k * 0.5 + 0.5) * 255;
      nm[j + 1] = (dy * k * 0.5 + 0.5) * 255;
      nm[j + 2] = (k * 0.5 + 0.5) * 255;
      nm[j + 3] = 255;
    }
    if (!(y & 7)) yield;
  }
  return [cv, nm, gr];
}

const IME = ["map", "normalMap", "roughnessMap"] as const;

/** sila = колко „дълбок“ е релефът (наклон при пълна разлика между два пиксела). */
export function karti(w: number, h: number, sila: number, fn: Piksel): Karti {
  // грубата: 1/16 от размера, без релеф
  const gw = Math.max(16, w >> 4);
  const gh = Math.max(16, h >> 4);
  const g = smetni(gw, gh, 0, fn);
  let r = g.next();
  while (!r.done) r = g.next();
  const [cv, nm, gr] = r.value;
  const k: Karti = { map: tex(cv, gw, gh, true), normalMap: tex(nm, gw, gh, false), roughnessMap: tex(gr, gw, gh, false), rabota: null, kopia: [] };
  k.rabota = (function* () {
    const danni = yield* smetni(w, h, sila, fn);
    IME.forEach((ime, i) => {
      for (const q of [k, ...k.kopia]) {
        const t = q[ime];
        // новият размер иска нова памет във видеокартата
        t.dispose();
        t.image = { data: danni[i], width: w, height: h };
        t.needsUpdate = true;
      }
    });
    k.rabota = null;
    k.kopia = [];
  })();
  return k;
}

/** Същите карти, друго завъртане/мащаб — без да се смятат пак. */
export function kopie(k: Karti): Karti {
  const izvor = k.izvor ?? k;
  const q: Karti = { map: k.map.clone(), normalMap: k.normalMap.clone(), roughnessMap: k.roughnessMap.clone(), rabota: null, kopia: [], izvor };
  if (izvor.rabota) izvor.kopia.push(q);
  return q;
}
