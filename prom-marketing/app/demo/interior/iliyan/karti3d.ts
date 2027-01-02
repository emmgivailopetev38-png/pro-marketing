// От височинна карта (сивото платно на релефа) към нормална карта и карта на
// грапавостта. Така всеки материал има истински релеф под светлината: фугата
// е по-ниска и по-матова от плочката, порите на дървото хващат отблясък.
// Всичко е на <canvas>, без външни файлове.

import * as THREE from "three";
import { kanava } from "./platna";

export type Karti = { norm: THREE.CanvasTexture; grub: THREE.CanvasTexture };

// sila: колко е стръмен релефът; fugaPod: под тази височина (0–255) е фуга/цепка
// и е напълно матова; gladko: грапавостта на високото (0–1, делът от roughness).
export function kartiOtVisochina(bump: HTMLCanvasElement, maxPx: number, sila = 2, fugaPod = 70, gladko = 0.8): Karti {
  const k = Math.min(1, maxPx / Math.max(bump.width, bump.height));
  const W = Math.max(4, Math.round(bump.width * k));
  const H = Math.max(4, Math.round(bump.height * k));
  const [src, sctx] = kanava(W, H);
  sctx.drawImage(bump, 0, 0, W, H);
  const d = sctx.getImageData(0, 0, W, H).data;
  const [nc, nctx] = kanava(W, H);
  const [gc, gctx] = kanava(W, H);
  const ni = nctx.createImageData(W, H);
  const gi = gctx.createImageData(W, H);
  const h = (x: number, y: number) => d[(((y + H) % H) * W + ((x + W) % W)) * 4];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const dx = ((h(x + 1, y) - h(x - 1, y)) / 255) * sila;
      const dy = ((h(x, y + 1) - h(x, y - 1)) / 255) * sila;
      const l = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      const i = (y * W + x) * 4;
      ni.data[i] = (-dx * l * 0.5 + 0.5) * 255;
      ni.data[i + 1] = (dy * l * 0.5 + 0.5) * 255;
      ni.data[i + 2] = (l * 0.5 + 0.5) * 255;
      ni.data[i + 3] = 255;
      const v = d[i];
      const g = v < fugaPod ? 255 : Math.max(60, Math.min(255, 255 * gladko + (128 - v) * 0.45));
      gi.data[i] = gi.data[i + 1] = gi.data[i + 2] = g;
      gi.data[i + 3] = 255;
    }
  }
  nctx.putImageData(ni, 0, 0);
  gctx.putImageData(gi, 0, 0);
  void src;
  const t = (c: HTMLCanvasElement) => {
    const x = new THREE.CanvasTexture(c);
    x.wrapS = x.wrapT = THREE.RepeatWrapping;
    x.colorSpace = THREE.NoColorSpace;
    x.minFilter = THREE.LinearMipmapLinearFilter;
    x.generateMipmaps = true;
    return x;
  };
  return { norm: t(nc), grub: t(gc) };
}
