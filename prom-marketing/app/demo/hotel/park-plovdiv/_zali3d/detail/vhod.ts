/* Мишка, пръсти и клавиатура върху платното. Кратко докосване = „ела тук“, влачене = оглеждане. */

export interface VhodCb {
  vlachi: (dx: number, dy: number) => void;
  /** true — приближаването е прието */
  zumirai: (k: number) => boolean;
  /** докосване в координати −1…1 */
  dokosni: (x: number, y: number) => void;
  /** мишката е над платното (null — излезе) */
  nad: (x: number, y: number) => void;
  klavish: (k: "lyavo" | "dyasno" | "napred" | "nazad") => void;
  nachalo: () => void;
}

const KL: Record<string, "lyavo" | "dyasno" | "napred" | "nazad"> = { ArrowLeft: "lyavo", ArrowRight: "dyasno", ArrowUp: "napred", ArrowDown: "nazad" };

export class Vhod {
  readonly tochki = new Map<number, { x: number; y: number }>();
  private shtipka = 0;
  private natisk: { x: number; y: number; t: number } | null = null;
  private otkachi: (() => void)[] = [];

  constructor(
    private c: HTMLCanvasElement,
    private cb: VhodCb,
  ) {
    this.vrazhi();
  }

  private razst() {
    const [a, b] = [...this.tochki.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  }

  private ndc(e: PointerEvent): [number, number] {
    const r = this.c.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2];
  }

  private vrazhi() {
    const { c, cb, tochki } = this;
    const sluzhi = <K extends keyof HTMLElementEventMap>(tip: K, fn: (e: HTMLElementEventMap[K]) => void, opc?: AddEventListenerOptions) => {
      c.addEventListener(tip, fn as EventListener, opc);
      this.otkachi.push(() => c.removeEventListener(tip, fn as EventListener, opc));
    };
    sluzhi("pointerdown", (e) => {
      if (e.pointerType === "mouse") {
        if (e.button !== 0) return;
        try {
          c.setPointerCapture(e.pointerId);
        } catch {
          /* вече пуснат */
        }
      }
      tochki.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this.natisk = tochki.size === 1 ? { x: e.clientX, y: e.clientY, t: e.timeStamp } : null;
      if (tochki.size === 2) this.shtipka = this.razst();
      cb.nachalo();
    });
    sluzhi("pointermove", (e) => {
      const p = tochki.get(e.pointerId);
      if (!p) {
        if (e.pointerType === "mouse") cb.nad(...this.ndc(e));
        return;
      }
      if (this.natisk && Math.hypot(e.clientX - this.natisk.x, e.clientY - this.natisk.y) > 7) this.natisk = null;
      // на телефон само хоризонтално: вертикалното е скрол на страницата
      if (tochki.size === 1 && !this.natisk) cb.vlachi(e.clientX - p.x, e.pointerType === "mouse" ? e.clientY - p.y : 0);
      p.x = e.clientX;
      p.y = e.clientY;
      if (tochki.size === 2) {
        const d = this.razst();
        if (this.shtipka > 0 && d > 0) cb.zumirai(this.shtipka / d);
        this.shtipka = d;
      }
    });
    const pusni = (e: PointerEvent) => {
      tochki.delete(e.pointerId);
      if (tochki.size < 2) this.shtipka = 0;
      if (e.type === "pointerup" && this.natisk && e.timeStamp - this.natisk.t < 450) cb.dokosni(...this.ndc(e));
      this.natisk = null;
      cb.nachalo();
    };
    sluzhi("pointerup", pusni);
    sluzhi("pointercancel", pusni);
    sluzhi("lostpointercapture", (e) => void tochki.delete(e.pointerId));
    sluzhi("pointerleave", () => cb.nad(9, 9));
    sluzhi(
      "wheel",
      (e) => {
        const dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
        if (cb.zumirai(Math.exp(Math.max(-120, Math.min(120, dy)) * 0.0015))) e.preventDefault();
      },
      { passive: false },
    );
    sluzhi("keydown", (e) => {
      const k = KL[e.key];
      if (!k) return;
      e.preventDefault();
      cb.klavish(k);
    });
  }

  osvobodi() {
    for (const f of this.otkachi) f();
    this.otkachi = [];
    this.tochki.clear();
  }
}
