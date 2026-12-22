/* Контактните сенки: един лист върху пода, на който всеки стол и маса слага мекия си
   отпечатък (тъмно под краката, по-светло под седалката). Рисува се на canvas само
   когато мебелите се движат, затова не струва нищо при въртене. */

import * as THREE from "three";

const PX = 78;

interface Pechat {
  c: HTMLCanvasElement;
  w: number;
  d: number;
}

function platno(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = Math.max(2, Math.ceil(w));
  c.height = Math.max(2, Math.ceil(h));
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("няма 2D контекст");
  return { c, ctx };
}

/** Размит правоъгълник: рисува се извън платното и на него пада само сянката му. */
function meko(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, razm: number, alfa: number) {
  ctx.save();
  ctx.shadowColor = `rgba(0,0,0,${alfa})`;
  ctx.shadowBlur = razm;
  ctx.shadowOffsetX = 5000;
  ctx.fillStyle = "#000";
  ctx.fillRect(x - 5000, y, w, h);
  ctx.restore();
}

const POLE = 0.22;

export function pechatStol(mek: boolean): Pechat {
  const L = 0.5 + 2 * POLE;
  const { c, ctx } = platno(L * PX, L * PX);
  const m = (v: number) => (v + L / 2) * PX;
  meko(ctx, m(-0.21), m(-0.2), 0.42 * PX, 0.42 * PX, 17, 0.62);
  meko(ctx, m(-0.16), m(-0.13), 0.32 * PX, 0.32 * PX, 9, 0.3);
  if (mek) for (const s of [-1, 1]) meko(ctx, m(s * 0.215 - 0.012), m(-0.21), 0.024 * PX, 0.43 * PX, 4, 0.75);
  else for (const s of [-1, 1]) for (const z of [-0.22, 0.235]) meko(ctx, m(s * 0.221 - 0.018), m(z - 0.018), 0.036 * PX, 0.036 * PX, 4, 0.9);
  return { c, w: L, d: L };
}

export function pechatMasa(sh: number, d: number, panelna: boolean): Pechat {
  const W = sh + 2 * POLE;
  const D = d + 2 * POLE;
  const { c, ctx } = platno(W * PX, D * PX);
  const x = (v: number) => (v + W / 2) * PX;
  const z = (v: number) => (v + D / 2) * PX;
  meko(ctx, x(-sh / 2 + 0.04), z(-d / 2 + 0.04), (sh - 0.08) * PX, (d - 0.08) * PX, 20, 0.6);
  meko(ctx, x(-sh / 2 + 0.12), z(-d / 2 + 0.12), (sh - 0.24) * PX, (d - 0.24) * PX, 10, 0.25);
  for (const s of [-1, 1]) {
    if (panelna) meko(ctx, x(s * (sh / 2 - 0.07) - 0.03), z(-d / 2 + 0.03), 0.06 * PX, (d - 0.06) * PX, 5, 0.8);
    else for (const q of [-1, 1]) meko(ctx, x(s * (sh / 2 - 0.05) - 0.022), z(q * (d / 2 - 0.035) - 0.022), 0.044 * PX, 0.044 * PX, 4, 0.9);
  }
  return { c, w: W, d: D };
}

export class ListSenki {
  readonly mrezha: THREE.Mesh;
  private c: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private t: THREE.CanvasTexture;

  constructor(
    private sh: number,
    private d: number,
    y: number,
  ) {
    const p = platno(sh * PX, d * PX);
    this.c = p.c;
    this.ctx = p.ctx;
    this.t = new THREE.CanvasTexture(this.c);
    this.t.anisotropy = 8;
    const g = new THREE.PlaneGeometry(sh, d);
    g.rotateX(-Math.PI / 2);
    g.translate(sh / 2, y, d / 2);
    this.mrezha = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: this.t, transparent: true, opacity: 0.82, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    this.mrezha.renderOrder = 1;
    this.mrezha.userData.bezAO = true;
  }

  izchisti() {
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.clearRect(0, 0, this.c.width, this.c.height);
  }

  /** Слага отпечатъка: k = колко е пораснал предметът (0…1). */
  slozhi(p: Pechat, x: number, z: number, ugal: number, k: number) {
    if (k < 0.02) return;
    const c = this.ctx;
    const co = Math.cos(ugal) * k * PX;
    const si = Math.sin(ugal) * k * PX;
    c.setTransform(co, -si, si, co, x * PX, z * PX);
    c.globalAlpha = k;
    c.drawImage(p.c, -p.w / 2, -p.d / 2, p.w, p.d);
    c.globalAlpha = 1;
  }

  gotovo() {
    this.t.needsUpdate = true;
  }

  osvobodi() {
    this.mrezha.geometry.dispose();
    (this.mrezha.material as THREE.Material).dispose();
    this.t.dispose();
  }
}
