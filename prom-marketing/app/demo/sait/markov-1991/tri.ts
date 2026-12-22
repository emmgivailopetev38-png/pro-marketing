/* Общото за трите 3D сцени: проверка дали телефонът ги може, зареждане на снимка, влачене с пръст. */

export function mozhe3D() {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const nav = navigator as Navigator & { deviceMemory?: number };
  if ((nav.hardwareConcurrency ?? 4) <= 2 || (nav.deviceMemory ?? 4) <= 1) return false;
  try {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl2") ?? c.getContext("webgl");
    gl?.getExtension("WEBGL_lose_context")?.loseContext(); // пробният контекст не остава да виси
    return !!gl;
  } catch {
    return false;
  }
}

export function zarediSnimka(src: string) {
  return new Promise<HTMLImageElement>((ok, greshka) => {
    const i = new Image();
    i.decoding = "async";
    i.onload = () => ok(i);
    i.onerror = greshka;
    i.src = src;
  });
}

/** Влачене с пръст/мишка само хоризонтално; вертикалното остава за скрола на страницата (touch-action: pan-y). */
export function vlachene(el: HTMLElement, priDvizhenie: (dx: number) => void, priKlik: (x: number, y: number) => void) {
  let start: { x: number; y: number; posl: number } | null = null;
  let dvizhi = 0;
  const dolu = (e: PointerEvent) => {
    start = { x: e.clientX, y: e.clientY, posl: e.clientX };
    dvizhi = 0;
  };
  const mesti = (e: PointerEvent) => {
    if (!start) return;
    const dx = e.clientX - start.posl;
    start.posl = e.clientX;
    dvizhi += Math.abs(dx);
    if (dx) priDvizhenie(dx);
  };
  const gore = (e: PointerEvent) => {
    if (start && dvizhi < 8 && Math.abs(e.clientY - start.y) < 8) {
      const r = el.getBoundingClientRect();
      priKlik(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    }
    start = null;
  };
  const otkaz = () => (start = null);
  el.addEventListener("pointerdown", dolu);
  el.addEventListener("pointermove", mesti);
  el.addEventListener("pointerup", gore);
  el.addEventListener("pointercancel", otkaz);
  el.addEventListener("pointerleave", otkaz);
  return () => {
    el.removeEventListener("pointerdown", dolu);
    el.removeEventListener("pointermove", mesti);
    el.removeEventListener("pointerup", gore);
    el.removeEventListener("pointercancel", otkaz);
    el.removeEventListener("pointerleave", otkaz);
  };
}
