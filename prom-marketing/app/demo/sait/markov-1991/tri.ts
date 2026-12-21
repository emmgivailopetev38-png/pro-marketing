import * as THREE from "three";

/* Общото за трите 3D сцени: проверка дали телефонът ги може, рендер, текстури от истинските снимки. */

export function mozhe3D() {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const nav = navigator as Navigator & { deviceMemory?: number };
  if ((nav.hardwareConcurrency ?? 4) <= 2 || (nav.deviceMemory ?? 4) <= 1) return false;
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export function napraviRender(kont: HTMLElement) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  r.setSize(kont.clientWidth, kont.clientHeight);
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.05;
  r.domElement.style.touchAction = "pan-y";
  r.domElement.style.display = "block";
  kont.appendChild(r.domElement);
  return r;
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

/** Картичка от витрината: снимката отгоре, кремав етикет с името и цената отдолу. */
export function kartichka(snimka: HTMLImageElement | null, ime: string, cena: string) {
  const W = 512;
  const H = 440;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  g.fillStyle = "#120a12";
  g.fillRect(0, 0, W, H);
  if (snimka) {
    const h = 330;
    const k = Math.max(W / snimka.width, h / snimka.height);
    const sw = W / k;
    const sh = h / k;
    g.drawImage(snimka, (snimka.width - sw) / 2, (snimka.height - sh) / 2, sw, sh, 0, 0, W, h);
  }
  g.fillStyle = "#efe2c6";
  g.fillRect(0, 316, W, 124);
  g.fillStyle = "#231417";
  g.font = "700 46px system-ui, sans-serif";
  g.fillText(ime.length > 18 ? ime.slice(0, 17) + "…" : ime, 22, 366);
  g.fillStyle = "#b8262c";
  g.font = "800 52px system-ui, sans-serif";
  g.fillText(cena, 22, 424);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function nadpis(tekst: string, cvyat = "#fff3dc", razmer = 44) {
  const c = document.createElement("canvas");
  const g = c.getContext("2d")!;
  g.font = `600 ${razmer}px system-ui, sans-serif`;
  const w = Math.ceil(g.measureText(tekst).width) + 28;
  c.width = w;
  c.height = razmer + 24;
  g.font = `600 ${razmer}px system-ui, sans-serif`;
  g.fillStyle = "rgba(20,12,21,0.82)";
  g.beginPath();
  g.roundRect(0, 0, w, c.height, 12);
  g.fill();
  g.fillStyle = cvyat;
  g.textBaseline = "middle";
  g.fillText(tekst, 14, c.height / 2 + 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true });
  const s = new THREE.Sprite(m);
  s.renderOrder = 10;
  return { s, aspekt: w / c.height };
}

export function osvobodi(o: THREE.Object3D) {
  o.traverse((x) => {
    const m = x as THREE.Mesh;
    m.geometry?.dispose();
    const mat = m.material as THREE.Material | THREE.Material[] | undefined;
    for (const mm of Array.isArray(mat) ? mat : mat ? [mat] : []) {
      (mm as THREE.MeshStandardMaterial).map?.dispose();
      mm.dispose();
    }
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
