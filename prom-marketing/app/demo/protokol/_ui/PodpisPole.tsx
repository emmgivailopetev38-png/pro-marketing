"use client";

import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import st from "./protokol.module.css";

/**
 * Поле за подпис с пръст (или мишка): гладка линия през средите на точките,
 * по-тънка при бързо движение — като химикал. Пази чертите като относителни
 * координати, така че подписът оцелява при завъртане на телефона.
 */

export type PodpisPoleApi = {
  izchisti: () => void;
  prazno: () => boolean;
  /** Изрязан PNG (прозрачен фон) или null, ако няма подпис. */
  kamPng: () => string | null;
  /** Кога е вдигнат пръстът за последно (ms от епохата). */
  posledno: () => number | null;
};

type Tochka = { x: number; y: number; t: number };

const MASTILO = "#13306b";
const BAZA = 2.7;

function debelina(skorost: number): number {
  return Math.max(BAZA * 0.55, Math.min(BAZA * 1.3, BAZA * (1.3 - skorost * 0.38)));
}

function risuvai(ctx: CanvasRenderingContext2D, linii: Tochka[][], w: number, h: number) {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = MASTILO;
  ctx.fillStyle = MASTILO;
  for (const l of linii) {
    if (l.length === 0) continue;
    if (l.length === 1) {
      ctx.beginPath();
      ctx.arc(l[0].x * w, l[0].y * h, BAZA * 0.7, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    let shirina = BAZA;
    for (let i = 1; i < l.length; i++) {
      const a = l[i - 1];
      const b = l[i];
      const ax = a.x * w;
      const ay = a.y * h;
      const bx = b.x * w;
      const by = b.y * h;
      const skorost = Math.hypot(bx - ax, by - ay) / Math.max(1, b.t - a.t);
      shirina = shirina * 0.65 + debelina(skorost) * 0.35;
      const nachalo = i >= 2 ? { x: ((l[i - 2].x + a.x) / 2) * w, y: ((l[i - 2].y + a.y) / 2) * h } : { x: ax, y: ay };
      const krai = { x: (ax + bx) / 2, y: (ay + by) / 2 };
      ctx.beginPath();
      ctx.lineWidth = shirina;
      ctx.moveTo(nachalo.x, nachalo.y);
      ctx.quadraticCurveTo(ax, ay, krai.x, krai.y);
      if (i === l.length - 1) ctx.lineTo(bx, by);
      ctx.stroke();
    }
  }
}

export function PodpisPole({
  ref,
  visochina = 190,
  podskazka = "Подпишете се тук",
  etiket,
  onPromqna,
}: {
  ref?: Ref<PodpisPoleApi>;
  visochina?: number;
  podskazka?: string;
  etiket: string;
  onPromqna?: (s: { prazno: boolean; posledno: number | null }) => void;
}) {
  const ramka = useRef<HTMLDivElement>(null);
  const platno = useRef<HTMLCanvasElement>(null);
  const linii = useRef<Tochka[][]>([]);
  const tekushta = useRef<Tochka[] | null>(null);
  const posledno = useRef<number | null>(null);
  const razmer = useRef({ w: 300, h: visochina });
  const kadar = useRef<number | null>(null);
  const [prazno, setPrazno] = useState(true);

  const prerisuvai = useCallback(() => {
    kadar.current = null;
    const c = platno.current;
    if (!c) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const { w, h } = razmer.current;
    const W = Math.round(w * dpr);
    const H = Math.round(h * dpr);
    if (c.width !== W || c.height !== H) {
      c.width = W;
      c.height = H;
    }
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    risuvai(ctx, tekushta.current ? [...linii.current, tekushta.current] : linii.current, w, h);
  }, []);

  const zaKadar = useCallback(() => {
    if (kadar.current == null) kadar.current = window.requestAnimationFrame(prerisuvai);
  }, [prerisuvai]);

  useEffect(() => {
    const el = ramka.current;
    if (!el) return;
    const izmeri = () => {
      razmer.current = { w: Math.max(1, el.clientWidth), h: visochina };
      prerisuvai();
    };
    izmeri();
    const ro = new ResizeObserver(izmeri);
    ro.observe(el);
    return () => {
      ro.disconnect();
      if (kadar.current != null) window.cancelAnimationFrame(kadar.current);
    };
  }, [visochina, prerisuvai]);

  const tochka = (e: { clientX: number; clientY: number }): Tochka => {
    const r = platno.current!.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height, t: performance.now() };
  };

  const izchisti = useCallback(() => {
    linii.current = [];
    tekushta.current = null;
    posledno.current = null;
    setPrazno(true);
    onPromqna?.({ prazno: true, posledno: null });
    prerisuvai();
  }, [onPromqna, prerisuvai]);

  const kamPng = useCallback((): string | null => {
    const vsichki = linii.current.flat();
    if (!vsichki.length) return null;
    const { w, h } = razmer.current;
    const xs = vsichki.map((p) => p.x * w);
    const ys = vsichki.map((p) => p.y * h);
    const pad = BAZA * 3;
    const x0 = Math.max(0, Math.min(...xs) - pad);
    const y0 = Math.max(0, Math.min(...ys) - pad);
    const x1 = Math.min(w, Math.max(...xs) + pad);
    const y1 = Math.min(h, Math.max(...ys) + pad);
    const bw = Math.max(1, x1 - x0);
    const bh = Math.max(1, y1 - y0);
    const k = Math.min(3, 900 / bw, 320 / bh);
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(bw * k));
    c.height = Math.max(1, Math.round(bh * k));
    const ctx = c.getContext("2d");
    if (!ctx) return null;
    ctx.setTransform(k, 0, 0, k, -x0 * k, -y0 * k);
    risuvai(ctx, linii.current, w, h);
    return c.toDataURL("image/png");
  }, []);

  useImperativeHandle(
    ref,
    () => ({ izchisti, prazno: () => linii.current.length === 0, kamPng, posledno: () => posledno.current }),
    [izchisti, kamPng]
  );

  const kraiNaChertata = () => {
    if (!tekushta.current) return;
    linii.current.push(tekushta.current);
    tekushta.current = null;
    posledno.current = Date.now();
    setPrazno(false);
    onPromqna?.({ prazno: false, posledno: posledno.current });
    zaKadar();
  };

  return (
    <div>
      <div ref={ramka} className={st.podpisRamka} style={{ height: visochina }}>
        <div className={st.podpisLiniya} />
        <span className={st.podpisX} aria-hidden="true">
          ×
        </span>
        {prazno ? <div className={st.podpisPodskazka}>{podskazka}</div> : null}
        <canvas
          ref={platno}
          className={st.podpisPlatno}
          style={{ height: visochina, position: "relative" }}
          role="img"
          aria-label={etiket}
          onPointerDown={(e) => {
            e.preventDefault();
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {}
            tekushta.current = [tochka(e)];
            zaKadar();
          }}
          onPointerMove={(e) => {
            if (!tekushta.current) return;
            const native = e.nativeEvent as PointerEvent & { getCoalescedEvents?: () => PointerEvent[] };
            const subitia = native.getCoalescedEvents?.() ?? [native];
            for (const s of subitia.length ? subitia : [native]) {
              const t = tochka(s);
              const p = tekushta.current[tekushta.current.length - 1];
              const { w, h } = razmer.current;
              if (Math.hypot((t.x - p.x) * w, (t.y - p.y) * h) >= 0.8) tekushta.current.push(t);
            }
            zaKadar();
          }}
          onPointerUp={kraiNaChertata}
          onPointerCancel={kraiNaChertata}
          onLostPointerCapture={kraiNaChertata}
        />
      </div>
      <div className={st.podpisDeystvia}>
        <span className={st.malko}>{prazno ? "С пръст, както на хартия." : "Готово. Ако не е добре, изчистете."}</span>
        <button type="button" className={`${st.btn} ${st.btnVtori} ${st.btnMalak}`} onClick={izchisti} disabled={prazno}>
          Изчисти
        </button>
      </div>
    </div>
  );
}
