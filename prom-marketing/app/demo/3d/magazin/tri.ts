import * as THREE from "three";
import type { Vid } from "./danni";

/* Общото за трите 3D сцени: проверка дали устройството ги може, рендер, нарисуваните картички, влачене. */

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

export function napraviRender(kont: HTMLElement) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  r.setSize(kont.clientWidth, kont.clientHeight);
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.05;
  r.domElement.style.touchAction = "pan-y";
  r.domElement.style.display = "block";
  r.domElement.style.maxWidth = "100%";
  kont.appendChild(r.domElement);
  return r;
}

/** Прост генератор на „случайни“ числа, за да е рисунката една и съща всеки път. */
function zarno(s: number) {
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function svetlo(hex: string, k: number) {
  const c = new THREE.Color(hex);
  c.lerp(new THREE.Color("#fff1e0"), k);
  return `#${c.getHexString()}`;
}

/** Рисува продукта върху дъска: салам на шайби, наденица, парче месо, кюфтета, пастърма или сланина. */
export function risuvai(g: CanvasRenderingContext2D, vid: Vid, cvyat: string, W: number, H: number, seme = 7) {
  const rnd = zarno(seme);
  const dyska = g.createLinearGradient(0, 0, W, H);
  dyska.addColorStop(0, "#7a5233");
  dyska.addColorStop(1, "#4e321f");
  g.fillStyle = dyska;
  g.fillRect(0, 0, W, H);
  g.strokeStyle = "rgba(0,0,0,0.12)";
  g.lineWidth = 2;
  for (let y = 12; y < H; y += 22) {
    g.beginPath();
    g.moveTo(0, y + rnd() * 6);
    g.bezierCurveTo(W * 0.3, y - 6, W * 0.6, y + 8, W, y + rnd() * 6);
    g.stroke();
  }
  g.save();
  g.shadowColor = "rgba(0,0,0,0.45)";
  g.shadowBlur = 18;
  g.shadowOffsetY = 8;
  const cx = W / 2;
  const cy = H / 2;
  if (vid === "salam") {
    for (let i = 0; i < 4; i++) {
      const x = cx - 120 + i * 70;
      const y = cy + (i % 2 ? 18 : -14);
      g.fillStyle = svetlo(cvyat, 0.1);
      g.beginPath();
      g.arc(x, y, 72, 0, Math.PI * 2);
      g.fill();
      g.shadowColor = "transparent";
      g.fillStyle = cvyat;
      g.beginPath();
      g.arc(x, y, 64, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "rgba(255,240,225,0.85)";
      for (let j = 0; j < 14; j++) {
        const a = rnd() * Math.PI * 2;
        const d = rnd() * 52;
        g.beginPath();
        g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, 3 + rnd() * 4, 0, Math.PI * 2);
        g.fill();
      }
    }
  } else if (vid === "nadenitsa") {
    g.lineCap = "round";
    g.strokeStyle = cvyat;
    g.lineWidth = 58;
    g.beginPath();
    g.arc(cx, cy + 70, 130, Math.PI * 1.1, Math.PI * 1.9);
    g.stroke();
    g.shadowColor = "transparent";
    g.strokeStyle = svetlo(cvyat, 0.35);
    g.lineWidth = 10;
    g.beginPath();
    g.arc(cx, cy + 62, 132, Math.PI * 1.18, Math.PI * 1.82);
    g.stroke();
  } else if (vid === "parcha") {
    g.fillStyle = svetlo(cvyat, 0.75);
    g.beginPath();
    g.ellipse(cx, cy, 170, 98, -0.15, 0, Math.PI * 2);
    g.fill();
    g.shadowColor = "transparent";
    g.fillStyle = cvyat;
    g.beginPath();
    g.ellipse(cx - 6, cy + 4, 152, 82, -0.15, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "rgba(255,235,220,0.55)";
    g.lineWidth = 4;
    for (let j = 0; j < 6; j++) {
      g.beginPath();
      g.moveTo(cx - 120 + rnd() * 60, cy - 50 + j * 18);
      g.quadraticCurveTo(cx, cy - 40 + j * 18 + rnd() * 20, cx + 100 + rnd() * 30, cy - 30 + j * 14);
      g.stroke();
    }
  } else if (vid === "kyufteta") {
    for (let i = 0; i < 7; i++) {
      const x = cx - 150 + (i % 4) * 100 + (i > 3 ? 50 : 0);
      const y = cy - 40 + (i > 3 ? 90 : 0);
      g.fillStyle = cvyat;
      g.beginPath();
      g.ellipse(x, y, 52, 30, 0.2, 0, Math.PI * 2);
      g.fill();
      g.save();
      g.shadowColor = "transparent";
      g.fillStyle = svetlo(cvyat, 0.25);
      g.beginPath();
      g.ellipse(x - 10, y - 10, 24, 9, 0.2, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  } else if (vid === "pastarma" || vid === "slanina") {
    for (let i = 0; i < 6; i++) {
      const x = cx - 150 + i * 52;
      g.save();
      g.translate(x, cy);
      g.rotate(-0.25);
      g.fillStyle = vid === "slanina" ? "#f4e6d2" : svetlo(cvyat, 0.2);
      g.beginPath();
      g.roundRect(-30, -95, 70, 190, 14);
      g.fill();
      g.shadowColor = "transparent";
      g.fillStyle = cvyat;
      if (vid === "slanina") {
        g.fillRect(-30, -95, 70, 32);
        g.fillRect(-30, 10, 70, 22);
      } else {
        g.beginPath();
        g.roundRect(-24, -88, 58, 176, 10);
        g.fill();
      }
      g.restore();
    }
  }
  g.restore();
}

/** Картичка от витрината: нарисуваният продукт отгоре, кремав етикет с името и цената отдолу. */
export function kartichka(vid: Vid, cvyat: string, ime: string, cena: string, seme = 7) {
  const W = 512;
  const H = 440;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const img = document.createElement("canvas");
  img.width = W;
  img.height = 330;
  risuvai(img.getContext("2d")!, vid, cvyat, W, 330, seme);
  g.drawImage(img, 0, 0);
  g.fillStyle = "#efe2c6";
  g.fillRect(0, 316, W, 124);
  g.fillStyle = "#231417";
  g.font = "700 44px system-ui, sans-serif";
  g.fillText(ime.length > 18 ? ime.slice(0, 17) + "…" : ime, 22, 366);
  g.fillStyle = "#b8262c";
  g.font = "800 50px system-ui, sans-serif";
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
