"use client";
/* =====================================================================
   Scena3DPazach — един IntersectionObserver за всички 3D сцени.

   Сцената се движи само в кадър: тук слагаме data-v-kadar, когато е
   видима, и го махаме, когато излезе. CSS-ът спира анимациите на сцените
   с data-s3-nabl без data-v-kadar (без JS всичко си върви — нищо не
   остава празно). Всяка сцена рендира пазача, но наблюдателят е един.
   ===================================================================== */
import { useEffect } from "react";

let io: IntersectionObserver | null = null;

function skaniray() {
  if (typeof IntersectionObserver === "undefined") return;
  io ??= new IntersectionObserver(
    (zapisi) => {
      for (const z of zapisi) z.target.toggleAttribute("data-v-kadar", z.isIntersecting);
    },
    { rootMargin: "80px 0px" },
  );
  document.querySelectorAll<HTMLElement>("[data-s3]:not([data-s3-nabl])").forEach((el) => {
    el.setAttribute("data-s3-nabl", "");
    io!.observe(el);
  });
}

export function Scena3DPazach() {
  useEffect(() => {
    skaniray();
  }, []);
  return null;
}
