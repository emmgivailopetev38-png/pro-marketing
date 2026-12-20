"use client";
/* =====================================================================
   ZhivoEfekti — един слушател за 3D наклона на картите (20.12.2026).

   Вместо всяка карта да става клиентски компонент, картите носят
   `data-zh-tilt="<градуси>"`, а тук един делегиран pointermove на document
   записва CSS променливите на картата под мишката:
     --zh-rx / --zh-ry  наклонът (deg)
     --zh-mx / --zh-my  къде е мишката (%), за отблясъка
     --zh-x  / --zh-y   -1..1, за паралакс на вътрешни слоеве
   Самият вид (perspective, отблясък, паралакс) е в app/v2/zhivo.css.

   Само мишка (pointer: fine), само без prefers-reduced-motion. Картата с
   пусната видео или с фокус в поле (data-zh-tilt-fokus="spri") стои права —
   иначе се клати, докато човек гледа или пише. Рендира нищо.
   ===================================================================== */
import { useEffect } from "react";


function nulirai(el: HTMLElement) {
  el.style.setProperty("--zh-rx", "0deg");
  el.style.setProperty("--zh-ry", "0deg");
  el.style.setProperty("--zh-x", "0");
  el.style.setProperty("--zh-y", "0");
  el.removeAttribute("data-zh-nad");
}

function trqbvaPravo(el: HTMLElement): boolean {
  const v = el.querySelector("video");
  if (v && !v.paused) return true;
  if (el.dataset.zhTiltFokus === "spri" && el.contains(document.activeElement) && document.activeElement !== document.body) {
    const tag = document.activeElement?.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
  }
  return false;
}

export function ZhivoEfekti() {
  useEffect(() => {
    const mq = window.matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)");
    let aktivna: HTMLElement | null = null;
    let raf = 0;
    let posleden: PointerEvent | null = null;

    const kadar = () => {
      raf = 0;
      const e = posleden;
      if (!e) return;
      const cel = (e.target as Element | null)?.closest?.<HTMLElement>("[data-zh-tilt]") ?? null;
      if (aktivna && aktivna !== cel) nulirai(aktivna);
      aktivna = cel;
      if (!cel) return;
      if (trqbvaPravo(cel)) {
        nulirai(cel);
        return;
      }
      const r = cel.getBoundingClientRect();
      const px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      const py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
      const max = Number(cel.dataset.zhTilt) || 6;
      cel.style.setProperty("--zh-rx", `${((0.5 - py) * max * 2).toFixed(2)}deg`);
      cel.style.setProperty("--zh-ry", `${((px - 0.5) * max * 2).toFixed(2)}deg`);
      cel.style.setProperty("--zh-mx", `${(px * 100).toFixed(1)}%`);
      cel.style.setProperty("--zh-my", `${(py * 100).toFixed(1)}%`);
      cel.style.setProperty("--zh-x", (px * 2 - 1).toFixed(3));
      cel.style.setProperty("--zh-y", (py * 2 - 1).toFixed(3));
      cel.setAttribute("data-zh-nad", "");
    };

    const onMove = (e: PointerEvent) => {
      if (!mq.matches || e.pointerType !== "mouse") return;
      posleden = e;
      if (!raf) raf = requestAnimationFrame(kadar);
    };
    const onOut = (e: PointerEvent) => {
      if (!e.relatedTarget && aktivna) {
        nulirai(aktivna);
        aktivna = null;
      }
    };
    // Фокус в поле → формата се изправя веднага.
    const onFocus = () => {
      if (aktivna && trqbvaPravo(aktivna)) nulirai(aktivna);
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerout", onOut, { passive: true });
    document.addEventListener("focusin", onFocus);
    return () => {
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerout", onOut);
      document.removeEventListener("focusin", onFocus);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return null;
}
