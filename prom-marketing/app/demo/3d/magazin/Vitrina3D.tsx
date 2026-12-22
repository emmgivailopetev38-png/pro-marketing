"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { PRODUKTI, evro } from "./danni";
import { kartichka, napraviRender, osvobodi, vlachene } from "./tri";
import st from "./stil.module.css";

/* 3D витрината: стъклена хладилна витрина с топли лампи. Продуктите са нарисувани картички с името и цената.
   Плъзгаш с пръст наляво-надясно; натиснеш картичка, тя излиза напред и се отваря картата на продукта. */

const STAPKA = 1.12;
/* 22.12.2026: задният рафт е по-високо, за да не скрива предният ред цените му; камерата
   винаги събира витрината по височина (без празни ивици горе и долу). */
const ZADEN_Y = 1.36;
const VRAH = 1.88;
const KAM = { y: 1.42, z: 3, gleda: 0.9, fov: 37.5 };

export default function Vitrina3D({ onIzberi }: { onIzberi: (id: string) => void }) {
  const kont = useRef<HTMLDivElement>(null);
  const kontrol = useRef<{ mesti: (d: number) => void } | null>(null);
  const izberiRef = useRef(onIzberi);
  useEffect(() => {
    izberiRef.current = onIzberi;
  }, [onIzberi]);

  useEffect(() => {
    const el = kont.current;
    if (!el) return;
    const r = napraviRender(el);
    const scena = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(r);
    scena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scena.environmentIntensity = 0.22;
    scena.fog = new THREE.Fog("#0c070a", 4, 11);
    const kam = new THREE.PerspectiveCamera(38, el.clientWidth / el.clientHeight, 0.1, 40);

    const naRed = Math.ceil(PRODUKTI.length / 2);
    const L = naRed * STAPKA + 0.12;
    const LK = L + 4; // тялото продължава извън кадъра и в двата края
    let min = 0;
    let max = 0;
    let celX = 0;
    let x = 0;

    const mat = (c: string, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...o });
    const kutiya = (w: number, h: number, d: number, m: THREE.Material, px: number, py: number, pz: number) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      b.position.set(px, py, pz);
      scena.add(b);
      return b;
    };
    kutiya(LK, 0.5, 1.3, mat("#1a1114", { roughness: 0.45, metalness: 0.5 }), 0, -0.28, 0);
    kutiya(LK, 0.022, 0.01, new THREE.MeshBasicMaterial({ color: "#ff3340", toneMapped: false }), 0, -0.06, 0.656);
    kutiya(LK, 0.03, 1.32, mat("#8a8e94", { metalness: 0.9, roughness: 0.3 }), 0, -0.02, 0);
    kutiya(LK, 2, 0.05, mat("#1d1110", { roughness: 0.9 }), 0, 0.95, -0.62);
    kutiya(LK, 0.03, 1.2, mat("#2a1a16", { roughness: 0.35, metalness: 0.2 }), 0, 0, 0);
    kutiya(LK, 0.02, 0.5, mat("#3a3c40", { metalness: 0.7, roughness: 0.25 }), 0, ZADEN_Y - 0.48, -0.32);
    kutiya(LK, 0.06, 0.6, mat("#120a0c", { roughness: 0.6 }), 0, VRAH, -0.32);
    kutiya(LK, 0.025, 0.06, new THREE.MeshBasicMaterial({ color: "#ffcf8a", toneMapped: false }), 0, VRAH - 0.04, -0.05);
    const steklo = new THREE.Mesh(
      new THREE.PlaneGeometry(LK, 2.4),
      new THREE.MeshPhysicalMaterial({ color: "#d8ecff", roughness: 0.02, transparent: true, opacity: 0.05, envMapIntensity: 2.2, clearcoat: 1, depthWrite: false }),
    );
    steklo.position.set(0, 1, 0.55);
    steklo.rotation.x = -0.3;
    scena.add(steklo);

    scena.add(new THREE.AmbientLight("#3a2230", 0.6));
    const broiL = Math.max(3, Math.round(L / 1.2));
    for (let i = 0; i < broiL; i++) {
      const s = new THREE.SpotLight("#ffbf75", 9, 3.6, 0.75, 0.6, 1.4);
      const lx = -L / 2 + (i + 0.5) * (L / broiL);
      s.position.set(lx, VRAH - 0.06, 0.05);
      s.target.position.set(lx, 0, 0);
      scena.add(s, s.target);
    }

    const karti: { m: THREE.Mesh; id: string; baza: THREE.Vector3; cel: number; tek: number }[] = [];
    const geo = new THREE.PlaneGeometry(1.0, 0.86);
    PRODUKTI.forEach((p, i) => {
      const red = i < naRed ? 0 : 1;
      const k = red === 0 ? i : i - naRed;
      const cena = p.ed === "kg" ? `${evro(p.cena)}/кг` : evro(p.cena);
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: kartichka(p.vid, p.cvyat, p.ime, cena, i + 3), toneMapped: false }));
      const baza = new THREE.Vector3((k - (naRed - 1) / 2) * STAPKA, red ? ZADEN_Y : 0.46, red ? -0.36 : 0.12);
      m.position.copy(baza);
      m.rotation.x = red ? -0.12 : -0.42;
      m.userData.id = p.id;
      scena.add(m);
      karti.push({ m, id: p.id, baza, cel: 0, tek: 0 });
    });

    let raf = 0;
    const kadar = () => {
      raf = 0;
      x += (celX - x) * 0.12;
      let oshte = Math.abs(celX - x) > 0.002;
      for (const k of karti) {
        k.tek += (k.cel - k.tek) * 0.16;
        if (Math.abs(k.cel - k.tek) > 0.002) oshte = true;
        k.m.position.set(k.baza.x, k.baza.y + k.tek * 0.18, k.baza.z + k.tek * 0.75);
        k.m.scale.setScalar(1 + k.tek * 0.22);
      }
      kam.position.set(x, KAM.y, KAM.z);
      kam.lookAt(x, KAM.gleda, 0);
      r.render(scena, kam);
      if (oshte) pusni();
    };
    function pusni() {
      if (!raf) raf = requestAnimationFrame(kadar);
    }
    const nastroi = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      r.setSize(w, h);
      kam.aspect = w / h;
      kam.fov = KAM.fov;
      kam.updateProjectionMatrix();
      // Докъде се плъзга: крайната картичка опира в края на кадъра, без празно след нея.
      const pol = Math.tan((KAM.fov * Math.PI) / 360) * KAM.z * kam.aspect * 0.94;
      const parvo = max === min;
      max = Math.max(0, L / 2 - pol);
      min = -max;
      if (parvo) {
        celX = min;
        x = min;
      } else celX = THREE.MathUtils.clamp(celX, min, max);
      pusni();
    };

    const ray = new THREE.Raycaster();
    const spri = vlachene(
      r.domElement,
      (dx) => {
        celX = THREE.MathUtils.clamp(celX - dx * 0.006, min, max);
        pusni();
      },
      (nx, ny) => {
        ray.setFromCamera(new THREE.Vector2(nx, ny), kam);
        const hit = ray.intersectObjects(karti.map((k) => k.m))[0];
        if (!hit) return;
        const id = hit.object.userData.id as string;
        for (const k of karti) k.cel = k.id === id ? 1 : 0;
        celX = THREE.MathUtils.clamp(hit.object.position.x, min, max);
        pusni();
        setTimeout(() => {
          izberiRef.current(id);
          for (const k of karti) k.cel = 0;
          pusni();
        }, 420);
      },
    );
    kontrol.current = {
      mesti: (d) => {
        celX = THREE.MathUtils.clamp(celX + d, min, max);
        pusni();
      },
    };
    const ro = new ResizeObserver(nastroi);
    ro.observe(el);
    nastroi();
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      spri();
      osvobodi(scena);
      scena.environment?.dispose();
      pmrem.dispose();
      r.dispose();
      r.forceContextLoss();
      r.domElement.remove();
    };
  }, []);

  return (
    <div className={st.tri}>
      <div ref={kont} className={st.platno} data-3d="vitrina" role="img" aria-label="3D витрината с примерните продукти и цени. Плъзни наляво или надясно, натисни продукт за повече." />
      <div className={st.triBtnove}>
        <button type="button" onClick={() => kontrol.current?.mesti(-1.8)} aria-label="Плъзни витрината наляво">
          ◀
        </button>
        <span>Плъзни с пръст · натисни продукт</span>
        <button type="button" onClick={() => kontrol.current?.mesti(1.8)} aria-label="Плъзни витрината надясно">
          ▶
        </button>
      </div>
    </div>
  );
}
