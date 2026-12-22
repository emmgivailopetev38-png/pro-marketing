// „📏 Размери“ като на архитектурен чертеж: тънка линия, наклонени отсечки в
// краищата, издадени помощни линии и число до линията. Надписите са с постоянен
// размер на екрана и сами се разреждат: при застъпване остава по-важният
// (външните размери, после имената на стаите, после стените, накрая банята).

import * as THREE from "three";
import { SLOY_NADPISI } from "./pokoy";
import type { Pravo } from "./tipove";

export type RKota = { id: string; a: [number, number]; b: [number, number]; z: number; tekst: string; grupa: string };
export type REtiket = { id: string; tekst: string; poz: [number, number, number]; grupa: string };

type Zapis = {
  spr: THREE.Sprite;
  linii: THREE.Mesh | null;
  aspekt: number;
  px: number;
  vazhnost: number;
  sreda: THREE.Vector3;
  navan: boolean;
  dalzh: number;
};

const MASTILO = "#26282b";

function nadpis(tekst: string, vid: "kota" | "staia" | "deta"): { tex: THREE.CanvasTexture; aspekt: number } {
  const H = 72;
  const shrift = `${vid === "staia" ? 650 : 600} ${vid === "deta" ? 36 : 40}px "Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
  const c = document.createElement("canvas");
  const m = c.getContext("2d");
  if (!m) throw new Error("няма 2D контекст");
  m.font = shrift;
  const W = Math.ceil(m.measureText(tekst).width) + 40;
  c.width = W;
  c.height = H;
  m.font = shrift;
  m.fillStyle = vid === "staia" ? "rgba(34,36,39,0.93)" : "rgba(255,254,250,0.95)";
  m.beginPath();
  m.roundRect(3, 5, W - 6, H - 10, 12);
  m.fill();
  if (vid !== "staia") {
    m.strokeStyle = "rgba(38,40,43,0.22)";
    m.lineWidth = 2;
    m.stroke();
  }
  m.fillStyle = vid === "staia" ? "#fffdf8" : MASTILO;
  m.textAlign = "center";
  m.textBaseline = "middle";
  m.fillText(tekst, W / 2, H / 2 + 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = 4;
  return { tex: t, aspekt: W / H };
}

export class RazmeriArh {
  grupa = new THREE.Group();
  private zapisi: Zapis[] = [];
  private mastilo = new THREE.MeshBasicMaterial({ color: MASTILO, depthTest: false, depthWrite: false, transparent: true, toneMapped: false, side: THREE.DoubleSide });
  private kluch = "";
  private sredaKashta = new THREE.Vector2();
  private v = new THREE.Vector3();

  constructor() {
    this.grupa.visible = false;
  }

  postroi(koti: RKota[], etiketi: REtiket[], telefon: boolean): boolean {
    const kluch = JSON.stringify([koti, etiketi]);
    if (kluch === this.kluch) return false;
    this.kluch = kluch;
    this.izchisti();
    const vsX = koti.flatMap((k) => [k.a[0], k.b[0]]);
    const vsY = koti.flatMap((k) => [k.a[1], k.b[1]]);
    if (vsX.length) this.sredaKashta.set((Math.min(...vsX) + Math.max(...vsX)) / 2, (Math.min(...vsY) + Math.max(...vsY)) / 2);
    for (const k of koti) {
      const navan = k.grupa === "kashta";
      const dalzh = Math.hypot(k.b[0] - k.a[0], k.b[1] - k.a[1]);
      const { tex, aspekt } = nadpis(k.tekst, "kota");
      const sreda = new THREE.Vector3((k.a[0] + k.b[0]) / 2, k.z, (k.a[1] + k.b[1]) / 2);
      this.zapisi.push({ spr: this.sprait(tex, sreda), linii: this.liniya(k, navan), aspekt, px: (telefon ? 21 : 23) + (navan ? 2 : 0), vazhnost: navan ? 1000 + dalzh : (k.grupa === "stai" ? 100 : 40) + dalzh, sreda, navan, dalzh });
    }
    for (const e of etiketi) {
      const staia = e.grupa === "stai";
      const { tex, aspekt } = nadpis(e.tekst, staia ? "staia" : "deta");
      const sreda = new THREE.Vector3(e.poz[0], e.poz[2], e.poz[1]);
      this.zapisi.push({ spr: this.sprait(tex, sreda), linii: null, aspekt, px: staia ? (telefon ? 21 : 23) : 19, vazhnost: staia ? 500 : 20, sreda, navan: false, dalzh: 0 });
    }
    this.zapisi.sort((a, b) => b.vazhnost - a.vazhnost);
    return true;
  }

  private sprait(tex: THREE.CanvasTexture, p: THREE.Vector3): THREE.Sprite {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, depthWrite: false, transparent: true, sizeAttenuation: false, toneMapped: false }));
    s.position.copy(p);
    s.renderOrder = 31;
    s.layers.set(SLOY_NADPISI);
    this.grupa.add(s);
    return s;
  }

  // Линията е тясна лента (хоризонтална и вертикална), за да има дебелина при всеки ъгъл.
  private liniya(k: RKota, navan: boolean): THREE.Mesh {
    const w = navan ? 0.011 : 0.007;
    const p: number[] = [];
    const A = new THREE.Vector3(k.a[0], k.z, k.a[1]);
    const B = new THREE.Vector3(k.b[0], k.z, k.b[1]);
    const t = B.clone().sub(A).normalize();
    const n = new THREE.Vector3(-t.z, 0, t.x);
    const gore = new THREE.Vector3(0, 1, 0);
    const lenta = (a: THREE.Vector3, b: THREE.Vector3, s: THREE.Vector3, sh: number) => {
      const [a1, a2] = [a.clone().addScaledVector(s, sh), a.clone().addScaledVector(s, -sh)];
      const [b1, b2] = [b.clone().addScaledVector(s, sh), b.clone().addScaledVector(s, -sh)];
      for (const q of [a1, a2, b2, a1, b2, b1]) p.push(q.x, q.y, q.z);
    };
    const izd = navan ? 0.12 : 0.05;
    lenta(A.clone().addScaledVector(t, -izd), B.clone().addScaledVector(t, izd), n, w);
    lenta(A.clone().addScaledVector(t, -izd), B.clone().addScaledVector(t, izd), gore, w);
    const naklon = t.clone().add(n).normalize();
    const popr = t.clone().sub(n).normalize();
    const c = navan ? 0.15 : 0.085;
    for (const e of [A, B]) {
      lenta(e.clone().addScaledVector(naklon, -c), e.clone().addScaledVector(naklon, c), popr, w * 2.1);
      lenta(e.clone().addScaledVector(n, -c * 1.5), e.clone().addScaledVector(n, c * 1.5), t, w * 0.8);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    const m = new THREE.Mesh(g, this.mastilo);
    m.renderOrder = 30;
    m.layers.set(SLOY_NADPISI);
    m.frustumCulled = false;
    this.grupa.add(m);
    return m;
  }

  // Преди кадър: размерът на надписите, коя линия къде стои и кое остава видимо.
  podredi(kam: THREE.PerspectiveCamera, W: number, H: number, staia: Pravo[] | null, visochina: number) {
    if (!this.grupa.visible) return;
    const k = (2 * Math.tan((kam.fov * Math.PI) / 360)) / Math.max(1, H);
    kam.updateMatrixWorld();
    const kx = kam.position.x - this.sredaKashta.x;
    const kz = kam.position.z - this.sredaKashta.y;
    const zaeti: [number, number, number, number][] = [];
    for (const z of this.zapisi) {
      const { spr, linii } = z;
      spr.scale.set(z.px * k * z.aspekt, z.px * k, 1);
      let y = z.sreda.y;
      if (z.navan) {
        // далечният външен размер се качва на височината на стените, близкият лежи на терена
        const daleche = (z.sreda.x - this.sredaKashta.x) * kx + (z.sreda.z - this.sredaKashta.y) * kz < 0;
        y = daleche ? visochina : 0.02;
        if (linii) linii.position.y = y - z.sreda.y;
      }
      spr.position.y = y;
      let vid = true;
      if (staia) vid = !z.navan && (z.dalzh === 0 ? z.vazhnost >= 500 : z.dalzh > 0.6) && staia.some((r) => z.sreda.x >= r.x0 - 0.12 && z.sreda.x <= r.x1 + 0.12 && z.sreda.z >= r.y0 - 0.12 && z.sreda.z <= r.y1 + 0.12);
      this.v.set(z.sreda.x, y, z.sreda.z).applyMatrix4(kam.matrixWorldInverse);
      if (this.v.z > (staia ? -0.9 : -0.1)) vid = false;
      this.v.applyMatrix4(kam.projectionMatrix);
      const sx = ((this.v.x + 1) / 2) * W;
      const sy = ((1 - this.v.y) / 2) * H;
      const hw = (z.px * z.aspekt) / 2 + 3;
      const hh = z.px / 2 + 2;
      if (vid && zaeti.some((q) => sx - hw < q[2] && sx + hw > q[0] && sy - hh < q[3] && sy + hh > q[1])) vid = false;
      if (vid) zaeti.push([sx - hw, sy - hh, sx + hw, sy + hh]);
      spr.visible = vid;
      if (linii) linii.visible = vid;
    }
  }

  private izchisti() {
    for (const { spr, linii } of this.zapisi) {
      spr.material.map?.dispose();
      spr.material.dispose();
      this.grupa.remove(spr);
      if (linii) {
        linii.geometry.dispose();
        this.grupa.remove(linii);
      }
    }
    this.zapisi = [];
  }

  osvobodi() {
    this.izchisti();
    this.mastilo.dispose();
  }
}
