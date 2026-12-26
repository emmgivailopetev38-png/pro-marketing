// Входът на 3D сцената (влачене, щипане, колелце, клавиши) и снимката в JPEG
// с надписа „🤖 AI дизайн · примерно“ в долния десен ъгъл.

import type { Posoka } from "./kamera3d";

const KLAVISHI: Record<string, Posoka> = {
  ArrowUp: "napred",
  KeyW: "napred",
  ArrowDown: "nazad",
  KeyS: "nazad",
  ArrowLeft: "lyavo",
  KeyA: "lyavo",
  ArrowRight: "dyasno",
  KeyD: "dyasno",
};

export type VhodCel = {
  vlachi: (dx: number, dy: number) => void;
  zumirai: (k: number) => boolean;
  drzhi: (p: Posoka, on: boolean) => void;
  pusniVsichko: () => void;
  poiskai: () => void;
  zagubi: () => void;
  dokosni?: (x: number, y: number) => void; // кратко докосване без влачене
};

export class Vhod {
  private tochki = new Map<number, { x: number; y: number }>();
  private shtipka = 0;
  private nachalo: { x: number; y: number; t: number; pat: number } | null = null;
  private otkachi: (() => void)[] = [];

  constructor(c: HTMLCanvasElement, cel: VhodCel) {
    const sluzhi = <K extends keyof HTMLElementEventMap>(tip: K, fn: (e: HTMLElementEventMap[K]) => void, opc?: AddEventListenerOptions) => {
      c.addEventListener(tip, fn as EventListener, opc);
      this.otkachi.push(() => c.removeEventListener(tip, fn as EventListener, opc));
    };
    const razst = () => {
      const [a, b] = [...this.tochki.values()];
      return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
    };
    sluzhi("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      c.focus({ preventScroll: true });
      try {
        c.setPointerCapture(e.pointerId);
      } catch {
        /* показалецът вече е пуснат */
      }
      this.tochki.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this.nachalo = this.tochki.size === 1 ? { x: e.clientX, y: e.clientY, t: e.timeStamp, pat: 0 } : null;
      if (this.tochki.size === 2) this.shtipka = razst();
      cel.poiskai();
    });
    sluzhi("pointermove", (e) => {
      const p = this.tochki.get(e.pointerId);
      if (!p) return;
      if (this.nachalo) this.nachalo.pat += Math.abs(e.clientX - p.x) + Math.abs(e.clientY - p.y);
      if (this.tochki.size === 1) cel.vlachi(e.clientX - p.x, e.clientY - p.y);
      p.x = e.clientX;
      p.y = e.clientY;
      if (this.tochki.size === 2) {
        const d = razst();
        if (this.shtipka > 0 && d > 0) cel.zumirai(this.shtipka / d);
        this.shtipka = d;
      }
      cel.poiskai();
    });
    const pusni = (e: PointerEvent) => {
      const n = this.nachalo;
      if (e.type === "pointerup" && n && this.tochki.has(e.pointerId) && n.pat < 8 && e.timeStamp - n.t < 450) cel.dokosni?.(e.clientX, e.clientY);
      if (this.tochki.has(e.pointerId)) this.nachalo = null;
      this.tochki.delete(e.pointerId);
      if (this.tochki.size < 2) this.shtipka = 0;
      cel.poiskai();
    };
    sluzhi("pointerup", pusni);
    sluzhi("pointercancel", pusni);
    sluzhi("lostpointercapture", pusni);
    sluzhi(
      "wheel",
      (e) => {
        const dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
        if (cel.zumirai(Math.exp(Math.max(-120, Math.min(120, dy)) * 0.0015))) {
          e.preventDefault();
          cel.poiskai();
        }
      },
      { passive: false },
    );
    sluzhi("keydown", (e) => {
      const p = KLAVISHI[e.code];
      if (!p) return;
      e.preventDefault();
      if (!e.repeat) cel.drzhi(p, true);
    });
    sluzhi("keyup", (e) => {
      const p = KLAVISHI[e.code];
      if (p) cel.drzhi(p, false);
    });
    sluzhi("blur", () => cel.pusniVsichko());
    const izguben = (e: Event) => {
      e.preventDefault();
      cel.zagubi();
    };
    c.addEventListener("webglcontextlost", izguben);
    this.otkachi.push(() => c.removeEventListener("webglcontextlost", izguben));
  }

  // Докато пръст или мишка са натиснати, кадрите продължават.
  get vlachat() {
    return this.tochki.size > 0;
  }

  osvobodi() {
    for (const f of this.otkachi) f();
    this.otkachi = [];
    this.tochki.clear();
  }
}

// Снимка от платното: JPEG до 1600 px ширина с надпис долу вдясно.
export function jpeg(src: HTMLCanvasElement): string {
  const w = Math.min(1600, src.width);
  const h = Math.round((src.height * w) / src.width);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("няма 2D контекст");
  ctx.drawImage(src, 0, 0, w, h);
  const fs = Math.max(13, Math.round(w * 0.016));
  ctx.font = `600 ${fs}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
  const tekst = "🤖 AI дизайн · примерно";
  const tw = ctx.measureText(tekst).width;
  const px = fs * 0.8;
  const ph = fs * 1.9;
  const x = w - fs - tw - 2 * px;
  const y = h - fs - ph;
  const r = ph / 2;
  ctx.fillStyle = "rgba(255,253,249,0.9)";
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + tw + 2 * px - r, y);
  ctx.arc(x + tw + 2 * px - r, y + r, r, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(x + r, y + ph);
  ctx.arc(x + r, y + r, r, Math.PI / 2, (Math.PI * 3) / 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#26282b";
  ctx.textBaseline = "middle";
  ctx.fillText(tekst, x + px, y + ph / 2 + 1);
  return c.toDataURL("image/jpeg", 0.9);
}
