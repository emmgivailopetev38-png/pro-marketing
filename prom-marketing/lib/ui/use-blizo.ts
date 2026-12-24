"use client";

/* true, щом елементът наближи екрана (24.12.2026, скорост): <video poster> няма
   вградено отлагане и всички плакати се теглеха още при зареждане (/portfolio 1,4 MB). */

import { useEffect, useState, type RefObject } from "react";

export function useBlizo(ref: RefObject<Element | null>): boolean {
  const [blizo, setBlizo] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const nabl = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        setBlizo(true);
        nabl.disconnect();
      },
      // scrollMargin важи за редовете, които се плъзгат настрани (.pb-red на телефон)
      { rootMargin: "600px 0px", scrollMargin: "0px 400px" } as IntersectionObserverInit,
    );
    nabl.observe(el);
    return () => nabl.disconnect();
  }, [ref]);

  return blizo;
}
