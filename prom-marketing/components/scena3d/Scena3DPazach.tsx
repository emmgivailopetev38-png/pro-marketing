"use client";
/* =====================================================================
   Scena3DPazach — един IntersectionObserver за всички 3D сцени.

   Сцената се движи само в кадър: тук слагаме data-v-kadar, когато е
   видима, и го махаме, когато излезе. data-s3-stroi идва с първото влизане
   и остава: макетът се строи веднъж. Отметката data-s3-nabl се слага чак с
   първия отговор на наблюдателя, за да не се прекъсне сцената, която вече се
   строи в първия екран. CSS-ът е в scena3d-osnova.css (без JS всичко си
   върви и нищо не остава празно). Всяка сцена рендира пазача, но наблюдателят е един.
   ===================================================================== */
import { useEffect } from "react";

let io: IntersectionObserver | null = null;
const nabludavani = new Set<Element>();

function skaniray() {
  if (typeof IntersectionObserver === "undefined") return;
  io ??= new IntersectionObserver(
    (zapisi) => {
      for (const z of zapisi) {
        z.target.toggleAttribute("data-v-kadar", z.isIntersecting);
        if (z.isIntersecting) z.target.setAttribute("data-s3-stroi", "");
        z.target.setAttribute("data-s3-nabl", "");
      }
    },
    { rootMargin: "80px 0px" },
  );
  document.querySelectorAll<HTMLElement>("[data-s3]").forEach((el) => {
    if (nabludavani.has(el)) return;
    nabludavani.add(el);
    io!.observe(el);
  });
}

/* При клиентска навигация махнатите сцени излизат от наблюдателя;
   без сцени на страницата той се изключва изцяло. */
function pochisti() {
  if (!io) return;
  for (const el of nabludavani) {
    if (!el.isConnected) {
      io.unobserve(el);
      nabludavani.delete(el);
    }
  }
  if (nabludavani.size === 0) {
    io.disconnect();
    io = null;
  }
}

export function Scena3DPazach() {
  useEffect(() => {
    skaniray();
    return () => {
      // След размонтирането елементът вече не е в DOM.
      setTimeout(pochisti, 0);
    };
  }, []);
  return null;
}
