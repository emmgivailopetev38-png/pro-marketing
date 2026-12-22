/* Двигателят на диорамите: един WebGL контекст, светлина, камера, етикети.
   Рисува само докато платното е в кадър. */
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { Materiali } from "./materiali";
import { Stroitel, type Obshto, type Tochka3 } from "./stroitel";
import { podovaSyanka } from "./podova-syanka";

export type Izgled = "obsht" | "otgore" | "otblizo";
export type Etiket = { t: string; p: Tochka3 };
/** Сънят: след толкова секунди без пипане макетът спира и не хаби батерия. */
const SAN = 50;
export type Scena = {
  etiketi: Etiket[];
  /** Ъгъл на камерата в градуси: завой и височина. */
  ygal?: [number, number];
  /** Към какво гледа „Отблизо“. */
  fokus?: Tochka3;
  okolo?: number;
};
export type Tema = (s: Stroitel) => Scena;
export type Dvigatel = {
  izgled(i: Izgled): void;
  svoboden(da: boolean): void;
  vKadar(da: boolean): void;
  osvobodi(): void;
};

const RAD = Math.PI / 180;

export function pusni(kutia: HTMLElement, tema: Tema, etiketi: (e: Etiket[]) => HTMLElement[], o: { spokoyno: boolean; gotovo(): void; zaguben(): void }): Dvigatel {
  const telefon = matchMedia("(pointer: coarse)").matches || innerWidth < 760;
  // контекстът се иска ръчно: без WebGL остава тихо готовият кадър, без грешка в конзолата
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true, depth: true, stencil: false, powerPreference: "high-performance" });
  if (!context) throw new Error("няма WebGL");
  const r = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true, powerPreference: "high-performance" });
  let dpr = Math.min(Math.max(devicePixelRatio || 1, telefon ? 1 : 1.5), telefon ? 1.5 : 2);
  r.setPixelRatio(dpr);
  r.setClearColor(0, 0);
  r.toneMapping = THREE.AgXToneMapping; // мек преход в светлите стени, без прегаряне
  r.toneMappingExposure = 1.5;
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFShadowMap;
  const el = r.domElement;
  el.style.cssText = "display:block;width:100%;height:100%;touch-action:pan-y;cursor:grab;outline:none";
  kutia.appendChild(el);

  const sc = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(r);
  const staya = new RoomEnvironment();
  const sreda = pm.fromScene(staya, 0.04).texture;
  staya.dispose();
  sc.environment = sreda;
  sc.environmentIntensity = 0.44;

  const mat = new Materiali(Math.min(8, r.capabilities.getMaxAnisotropy()));
  const obshto: Obshto = { mat, zad: [] };
  const s = new Stroitel(obshto);
  const opis = tema(s);
  const telo = s.zavarshi();
  sc.add(telo);
  const kut = new THREE.Box3().setFromObject(telo);
  const sreda3 = kut.getCenter(new THREE.Vector3());
  const razmer = kut.getSize(new THREE.Vector3());
  const R = razmer.length() / 2;

  // слънце: топло, отпред-ляво, за да хвърлят предметите сянка към стените
  const sl = new THREE.DirectionalLight("#fff1de", 3.9);
  sl.position.copy(sreda3).add(new THREE.Vector3(-0.34, 1.12, 0.82).multiplyScalar(R * 1.7));
  sl.target.position.copy(sreda3);
  sl.castShadow = true;
  sl.shadow.mapSize.set(telefon ? 1024 : 2048, telefon ? 1024 : 2048);
  Object.assign(sl.shadow.camera, { left: -R * 1.12, right: R * 1.12, top: R * 1.12, bottom: -R * 1.12, near: 0.1, far: R * 4.2 });
  sl.shadow.radius = 3.2;
  sl.shadow.bias = -0.00035;
  sl.shadow.normalBias = R * 0.0042;
  sc.add(sl, sl.target, new THREE.HemisphereLight("#e6f0ff", "#b9a88f", 0.5));

  // земята около макета: само сянка върху фона на страницата
  const zemya = new THREE.Mesh(new THREE.PlaneGeometry(R * 9, R * 9), new THREE.ShadowMaterial({ opacity: 0.22 }));
  zemya.rotation.x = -Math.PI / 2;
  zemya.position.y = kut.min.y - 0.002;
  zemya.receiveShadow = true;
  sc.add(zemya);
  const syanka = podovaSyanka(r, sc, telo, kut);

  const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 400);
  // една проекция с макетите от scena3d/maket (завъртане ~21°, наклон ~32°); сцената само я уточнява
  const [zY, zP] = opis.ygal ?? [38, 27];
  const baY = 22 + (zY - 22) * 0.5, baP = 31 + (zP - 31) * 0.5;
  const cel = { yaw: 0, pitch: 0, bliz: 0 };
  const seg = { yaw: 0, pitch: 0, bliz: 0 };
  let tekushtIzgled: Izgled = "obsht";
  let svoboden = false;

  let comp: EffectComposer | null = null;
  mat.yarkostEkran(telefon ? 1 : 1.45); // OutputPass тонира и екраните: връщаме им яркостта
  if (!telefon) {
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    comp = new EffectComposer(r, rt);
    comp.setPixelRatio(dpr);
    comp.addPass(new RenderPass(sc, cam));
    const ao = new GTAOPass(sc, cam, 4, 4);
    ao.blendIntensity = 1;
    ao.updateGtaoMaterial({ radius: Math.max(0.22, R * 0.075), distanceExponent: 1.4, thickness: 1, scale: 1.5, samples: 24, distanceFallOff: 1, screenSpaceRadius: false });
    ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 10, radiusExponent: 1.2, rings: 3, samples: 24 });
    comp.addPass(ao);
    const kray = new OutputPass();
    // прозрачен фон: тонирането иска чист цвят, иначе по ръба на макета остава бяла назъбена нишка
    kray.material.fragmentShader = kray.material.fragmentShader
      .replace("gl_FragColor = texture2D( tDiffuse, vUv );", "gl_FragColor = texture2D( tDiffuse, vUv ); float alfa = gl_FragColor.a; gl_FragColor.rgb /= max( alfa, 0.004 );")
      .replace(/\}\s*$/, "gl_FragColor.rgb *= alfa; }");
    comp.addPass(kray);
  }
  // composer.dispose() не чисти пасовете: GTAO и крайният пас държат свои текстури и материали
  function chistiComp() {
    if (!comp) return;
    for (const p of comp.passes) p.dispose();
    comp.dispose();
    comp = null;
  }

  const vagli: THREE.Vector3[] = [];
  for (let i = 0; i < 8; i++) vagli.push(new THREE.Vector3(i & 1 ? kut.max.x : kut.min.x, i & 2 ? kut.max.y : kut.min.y, i & 4 ? kut.max.z : kut.min.z));
  const ets = opis.etiketi.map((e) => new THREE.Vector3(...e.p));
  const elEt = etiketi(opis.etiketi);
  let shirEt = elEt.map((x) => [x.offsetWidth, x.offsetHeight]);

  let W = 1, H = 1, razst = 10;
  const cen = new THREE.Vector3();
  const pos = new THREE.Vector3(), tmp = new THREE.Vector3(), dqs = new THREE.Vector3(), gore = new THREE.Vector3();

  /** Най-малкото разстояние, при което целият макет се вижда с поле около него. */
  function vmesti() {
    cam.aspect = W / H;
    const tv = Math.tan((cam.fov * RAD) / 2), th = tv * cam.aspect;
    const y = baY * RAD, p = baP * RAD;
    const f = new THREE.Vector3(Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p));
    dqs.set(Math.cos(y), 0, -Math.sin(y));
    gore.crossVectors(f, dqs);
    cen.copy(sreda3);
    let d = R * 4;
    for (let n = 0; n < 24; n++) {
      let l = 9, ri = -9, t = -9, b = 9;
      for (const v of vagli) {
        tmp.copy(v).sub(cen);
        const z = d - tmp.dot(f), x = tmp.dot(dqs) / (z * th), yy = tmp.dot(gore) / (z * tv);
        l = Math.min(l, x); ri = Math.max(ri, x); t = Math.max(t, yy); b = Math.min(b, yy);
      }
      // горе остава място за етикетите
      cen.addScaledVector(dqs, ((l + ri) / 2) * d * th).addScaledVector(gore, ((t + b) / 2 + 0.045) * d * tv);
      d *= Math.max((ri - l) / 2 / 0.93, (t - b) / 2 / 0.87);
    }
    razst = d;
  }

  const fok = new THREE.Vector3(...(opis.fokus ?? opis.etiketi[0]?.p ?? [0, 1, 0]));
  function kamera(t: number) {
    const lyul = o.spokoyno || tekushtIzgled !== "obsht" ? 0 : Math.sin(t * 0.32) * 7 * RAD;
    const y = baY * RAD + seg.yaw + lyul;
    const p = Math.min(84 * RAD, Math.max(8 * RAD, baP * RAD + seg.pitch));
    const c = tmp.lerpVectors(cen, fok, Math.max(0, seg.bliz) * 0.85);
    const d = razst * (1 - 0.52 * seg.bliz);
    pos.set(Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)).multiplyScalar(d).add(c);
    cam.position.copy(pos);
    cam.near = Math.max(0.1, d - R * 2.6);
    cam.far = d + R * 5;
    cam.lookAt(c);
    cam.updateProjectionMatrix();
  }

  const mesta = ets.map(() => ({ x: 0, y: 0 }));
  function postaviEtiketi() {
    ets.forEach((v, i) => {
      tmp.copy(v).project(cam);
      const [w, h] = shirEt[i];
      mesta[i].x = Math.min(W - w / 2 - 6, Math.max(w / 2 + 6, ((tmp.x + 1) / 2) * W));
      mesta[i].y = Math.min(H - 6, Math.max(h + 6, ((1 - tmp.y) / 2) * H));
    });
    // два етикета не се застъпват: по-горният се вдига
    const red = mesta.map((_, i) => i).sort((a, b) => mesta[b].y - mesta[a].y);
    for (let a = 1; a < red.length; a++) for (let b = 0; b < a; b++) {
      const A = mesta[red[a]], B = mesta[red[b]];
      const dx = (shirEt[red[a]][0] + shirEt[red[b]][0]) / 2 + 5, dy = shirEt[red[b]][1] + 2;
      if (Math.abs(A.x - B.x) < dx && Math.abs(A.y - B.y) < dy) A.y = B.y - dy;
    }
    elEt.forEach((x, i) => { x.style.transform = `translate(${(mesta[i].x - shirEt[i][0] / 2).toFixed(1)}px,${(mesta[i].y - shirEt[i][1]).toFixed(1)}px)`; });
  }

  let raf = 0, posl = 0, vreme = 0, vidim = true, budno = 0, zhiv = true, parvi = true, bavni = 0, kadri = 0;
  const nuzhnaSyanka = () => obshto.zad.length > 0 && !o.spokoyno;

  function kadar(ms: number) {
    raf = 0;
    if (!zhiv) return;
    const dt = Math.min(0.05, posl ? (ms - posl) / 1000 : 0);
    posl = ms;
    vreme += dt;
    budno += dt;
    const k = o.spokoyno ? 1 : 1 - Math.exp(-dt * 6);
    seg.yaw += (cel.yaw - seg.yaw) * k;
    seg.pitch += (cel.pitch - seg.pitch) * k;
    seg.bliz += (cel.bliz - seg.bliz) * k;
    if (nuzhnaSyanka() || parvi) for (const z of obshto.zad) z(vreme, dt);
    kamera(vreme);
    r.shadowMap.autoUpdate = parvi || nuzhnaSyanka();
    if (comp) comp.render(dt);
    else r.render(sc, cam);
    postaviEtiketi();
    if (parvi) { parvi = false; o.gotovo(); }
    // бавно устройство: по-малко точки, после без AO
    if (dt > 0 && ++kadri > 20) {
      bavni = dt > 0.036 ? bavni + 1 : Math.max(0, bavni - 0.5);
      if (bavni > 24) {
        bavni = 0;
        if (comp) { chistiComp(); mat.yarkostEkran(1); } else if (dpr > 1.25) dpr = Math.max(1.25, dpr - 0.4);
        r.setPixelRatio(dpr);
        merki();
      }
    }
    const shava = Math.abs(cel.yaw - seg.yaw) + Math.abs(cel.pitch - seg.pitch) + Math.abs(cel.bliz - seg.bliz) > 1e-4;
    if (vidim && ((!o.spokoyno && budno < SAN) || shava)) dalshe();
    else posl = 0;
  }
  const dalshe = () => { if (!raf && zhiv) raf = requestAnimationFrame(kadar); };

  function merki() {
    const w = kutia.clientWidth, h = kutia.clientHeight;
    if (!w || !h) return;
    W = w; H = h;
    r.setSize(w, h, false);
    comp?.setSize(w, h);
    shirEt = elEt.map((x) => [x.offsetWidth, x.offsetHeight]);
    vmesti();
    dalshe();
  }
  const ro = new ResizeObserver(merki);
  ro.observe(kutia);
  merki();

  // въртене с пръст или мишка; вертикалното плъзгане остава за страницата
  const prast = new Map<number, [number, number]>();
  let shtipka = 0;
  const granici = () => {
    cel.yaw = Math.min(46 * RAD, Math.max(-34 * RAD, cel.yaw));
    cel.pitch = Math.min((82 - baP) * RAD, Math.max((9 - baP) * RAD, cel.pitch));
    cel.bliz = Math.min(1, Math.max(-0.25, cel.bliz));
  };
  const dolu = (e: PointerEvent) => { budno = 0; prast.set(e.pointerId, [e.clientX, e.clientY]); el.setPointerCapture(e.pointerId); el.style.cursor = "grabbing"; shtipka = 0; };
  const mesti = (e: PointerEvent) => {
    const p = prast.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p[0], dy = e.clientY - p[1];
    prast.set(e.pointerId, [e.clientX, e.clientY]);
    if (prast.size === 2) {
      const [a, b] = [...prast.values()];
      const raz = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (shtipka) cel.bliz += (raz - shtipka) / 260;
      shtipka = raz;
    } else {
      cel.yaw -= (dx / W) * 2.6;
      if (svoboden || e.pointerType === "mouse") cel.pitch += (dy / H) * 1.5;
    }
    granici();
    dalshe();
  };
  const gore2 = (e: PointerEvent) => { prast.delete(e.pointerId); shtipka = 0; el.style.cursor = "grab"; };
  const kolelo = (e: WheelEvent) => { if (!svoboden) return; e.preventDefault(); cel.bliz -= e.deltaY / 900; granici(); dalshe(); };
  const zaguben = (e: Event) => { e.preventDefault(); o.zaguben(); };
  const skrit = () => { posl = budno = 0; if (!document.hidden && vidim) dalshe(); };
  el.addEventListener("pointerdown", dolu);
  el.addEventListener("pointermove", mesti);
  el.addEventListener("pointerup", gore2);
  el.addEventListener("pointercancel", gore2);
  el.addEventListener("wheel", kolelo, { passive: false });
  el.addEventListener("webglcontextlost", zaguben);
  document.addEventListener("visibilitychange", skrit);

  return {
    izgled(i) {
      tekushtIzgled = i;
      cel.yaw = i === "otgore" ? -baY * RAD : 0;
      cel.pitch = i === "otgore" ? (82 - baP) * RAD : i === "otblizo" ? (17 - baP) * RAD : 0;
      cel.bliz = i === "otblizo" ? 1 : 0;
      dalshe();
    },
    svoboden(da) { svoboden = da; el.style.touchAction = da ? "none" : "pan-y"; if (!da) { cel.bliz = 0; cel.pitch = 0; } merki(); },
    vKadar(da) { vidim = da; posl = budno = 0; if (da) dalshe(); },
    osvobodi() {
      zhiv = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      document.removeEventListener("visibilitychange", skrit);
      el.removeEventListener("webglcontextlost", zaguben);
      el.removeEventListener("pointerdown", dolu);
      el.removeEventListener("pointermove", mesti);
      el.removeEventListener("pointerup", gore2);
      el.removeEventListener("pointercancel", gore2);
      el.removeEventListener("wheel", kolelo);
      sc.traverse((x) => { if (x instanceof THREE.Mesh) x.geometry.dispose(); });
      (zemya.material as THREE.Material).dispose();
      syanka.dispose();
      chistiComp();
      mat.osvobodi();
      sreda.dispose();
      pm.dispose();
      sl.shadow.map?.dispose();
      r.dispose();
      r.forceContextLoss();
      el.remove();
    },
  };
}
