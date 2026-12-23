"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";

/* Малките куки: намалено движение, телефон или компютър, видени екрани, поява при превъртане. */

function useMedia(q: string): boolean {
  const abonirai = useCallback(
    (cb: () => void) => {
      const m = window.matchMedia(q);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    [q],
  );
  return useSyncExternalStore(abonirai, () => window.matchMedia(q).matches, () => false);
}

/** Човекът е включил „Намали движението“: всичко се показва готово, без чакане. */
export const useMalkoDvizhenie = () => useMedia("(prefers-reduced-motion: reduce)");
export const useNaTelefon = () => useMedia("(max-width: 899px)");

/** Отметките ✓ на видяното (само в паметта на страницата). */
export function useVideni(parvo: string) {
  const [videni, setVideni] = useState<string[]>([parvo]);
  const vidyah = useCallback((id: string) => setVideni((v) => (v.includes(id) ? v : [...v, id])), []);
  const nanovo = useCallback(() => setVideni([parvo]), [parvo]);
  return { videni, vidyah, nanovo };
}

/** Поява при превъртане. Без JS и при намалено движение всичко стои показано; крие се само това, което още е под екрана. */
export function usePoyava<T extends HTMLElement>(): RefObject<T | null> {
  const ref = useRef<T>(null);
  const malko = useMalkoDvizhenie();
  useEffect(() => {
    const el = ref.current;
    if (!el || malko || !("IntersectionObserver" in window)) return;
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    el.dataset.poyava = "chaka";
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        el.dataset.poyava = "ide";
        io.disconnect();
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      delete el.dataset.poyava;
    };
  }, [malko]);
  return ref;
}

/** Колко реда са излезли: с „Пише…“ преди всеки. `veche` показва всичко веднага. */
export function useRedPoRed(obshto: number, pauza = 750) {
  const malko = useMalkoDvizhenie();
  const [n, setN] = useState(0);
  const pokazani = malko ? obshto : Math.min(n, obshto);
  useEffect(() => {
    if (malko || n >= obshto) return;
    const t = window.setTimeout(() => setN((x) => x + 1), n === 0 ? 600 : pauza);
    return () => window.clearTimeout(t);
  }, [n, obshto, pauza, malko]);
  return { pokazani, vsichko: pokazani >= obshto, pokazhi: () => setN(obshto) };
}
