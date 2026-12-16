"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { IMG, PRODUKTI, evro } from "./danni";
import { kartichka, napraviRender, osvobodi, vlachene, zarediSnimka } from "./tri";
import st from "./vitrina.module.css";

/* 3D витрината: стъклена хладилна витрина с топли лампи. Продуктите са картички с истинските им снимки.
   Плъзгаш с пръст наляво-надясно; натиснеш картичка → излиза напред и се отваря картата на продукта. */

const IZBOR = PRODUKTI.filter((p) => p.snimka && !["rumanski-shpek", "srabski-shpek", "susheno-file"].includes(p.id));
const STAPKA = 1.12;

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
    scena.fog = new THREE.Fog("#0c070a", 4, 11);
    const kam = new THREE.PerspectiveCamera(38, el.clientWidth / el.clientHeight, 0.1, 40);

    const redove = 2;
    const naRed = Math.ceil(IZBOR.length / redove);
    const L = naRed * STAPKA + 0.6;
    const min = -L / 2 + 0.75;
    const max = L / 2 - 0.75;
    let celX = min + 0.6;
    let x = celX - 0.8;

    // Нощна витрина: тъмна вътрешност, топли лампи отгоре, тънка червена LED лента, почти невидимо стъкло.
    scena.environmentIntensity = 0.22;
    const mat = (c: string, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...o });
    const osnova = new THREE.Mesh(new THREE.BoxGeometry(L, 0.5, 1.3), mat("#1a1114", { roughness: 0.45, metalness: 0.5 }));
    osnova.position.set(0, -0.28, 0);
    const led = new THREE.Mesh(new THREE.BoxGeometry(L, 0.022, 0.01), new THREE.MeshBasicMaterial({ color: "#ff3340", toneMapped: false }));
    led.position.set(0, -0.06, 0.656);
    const kant = new THREE.Mesh(new THREE.BoxGeometry(L, 0.03, 1.32), mat("#8a8e94", { metalness: 0.9, roughness: 0.3 }));
    kant.position.set(0, -0.02, 0);
    const grab = new THREE.Mesh(new THREE.BoxGeometry(L, 1.6, 0.05), mat("#1d1110", { roughness: 0.9 }));
    grab.position.set(0, 0.75, -0.62);
    const pod = new THREE.Mesh(new THREE.BoxGeometry(L, 0.03, 1.2), mat("#2a1a16", { roughness: 0.35, metalness: 0.2 }));
    pod.position.set(0, 0.0, 0);
    const polica = new THREE.Mesh(new THREE.BoxGeometry(L, 0.02, 0.5), mat("#3a3c40", { metalness: 0.7, roughness: 0.25 }));
    polica.position.set(0, 0.6, -0.32);
    const kapak = new THREE.Mesh(new THREE.BoxGeometry(L, 0.06, 0.6), mat("#120a0c", { roughness: 0.6 }));
    kapak.position.set(0, 1.56, -0.32);
    const steklo = new THREE.Mesh(
      new THREE.PlaneGeometry(L, 1.1),
      new THREE.MeshPhysicalMaterial({ color: "#d8ecff", roughness: 0.02, metalness: 0, transparent: true, opacity: 0.05, envMapIntensity: 2.2, clearcoat: 1, depthWrite: false }),
    );
    steklo.position.set(0, 0.72, 0.55);
    steklo.rotation.x = -0.3;
    const lampa = new THREE.Mesh(new THREE.BoxGeometry(L, 0.025, 0.06), new THREE.MeshBasicMaterial({ color: "#ffcf8a", toneMapped: false }));
    lampa.position.set(0, 1.52, -0.05);
    scena.add(osnova, led, kant, grab, pod, polica, kapak, steklo, lampa);

    scena.add(new THREE.AmbientLight("#3a2230", 0.6));
    const svetlini: THREE.SpotLight[] = [];
    const broiL = Math.max(3, Math.round(L / 1.2));
    for (let i = 0; i < broiL; i++) {
      const s = new THREE.SpotLight("#ffbf75", 7, 3.2, 0.75, 0.6, 1.4);
      const lx = -L / 2 + (i + 0.5) * (L / broiL);
      s.position.set(lx, 1.5, 0.05);
      s.target.position.set(lx, 0, 0);
      svetlini.push(s);
      scena.add(s, s.target);
    }

    // Картичките на продуктите.
    const karti: { m: THREE.Mesh; id: string; baza: THREE.Vector3; cel: number; tek: number }[] = [];
    const geo = new THREE.PlaneGeometry(1.0, 0.86);
    IZBOR.forEach((p, i) => {
      const red = i < naRed ? 0 : 1;
      const k = red === 0 ? i : i - naRed;
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }));
      const baza = new THREE.Vector3(-L / 2 + 0.55 + k * STAPKA + (red ? STAPKA / 2 : 0), red ? 1.08 : 0.46, red ? -0.36 : 0.12);
      m.position.copy(baza);
      m.rotation.x = red ? -0.12 : -0.42;
      m.userData.id = p.id;
      scena.add(m);
      karti.push({ m, id: p.id, baza, cel: 0, tek: 0 });
      const cena = p.ed === "kg" ? `${evro(p.cena)}/кг` : evro(p.cena);
      const mm = m.material as THREE.MeshBasicMaterial;
      mm.map = kartichka(null, p.ime, cena);
      zarediSnimka(`${IMG}/${p.snimka}.webp`)
        .then((img) => {
          mm.map?.dispose();
          mm.map = kartichka(img, p.ime, cena);
          mm.needsUpdate = true;
          pusni();
        })
        .catch(() => {});
    });

    const nastroi = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      r.setSize(w, h);
      kam.aspect = w / h;
      kam.fov = w < 560 ? 44 : 34;
      kam.updateProjectionMatrix();
      pusni();
    };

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
      const telefon = el.clientWidth < 560;
      kam.position.set(x, telefon ? 1.3 : 1.35, telefon ? 2.55 : 3.0);
      kam.lookAt(x, 0.7, 0);
      r.render(scena, kam);
      if (oshte) pusni();
    };
    function pusni() {
      if (!raf) raf = requestAnimationFrame(kadar);
    }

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
      r.domElement.remove();
    };
  }, []);

  return (
    <div className={st.tri}>
      <div ref={kont} className={st.platno} role="img" aria-label="3D витрината на месарницата с продуктите и цените. Плъзни наляво или надясно, натисни продукт за повече." />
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
