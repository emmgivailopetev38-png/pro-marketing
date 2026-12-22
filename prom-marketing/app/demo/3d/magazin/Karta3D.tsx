"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OBEKTI } from "./danni";
import { nadpis, napraviRender, osvobodi, vlachene } from "./tri";
import st from "./stil.module.css";

/* 3D картата на примерен град: квартали, река, светещ маршрут на доставката и трите обекта, които пулсират.
   Градът и точките са измислени. Върти се с пръст хоризонтално. */

const KVARTALI: [number, number, number, number][] = [
  [-3.2, -2.6, 1.2, 0.9], [-1.6, -2.8, 0.9, 1.1], [0.2, -3.1, 1.0, 0.8], [-3.4, -0.8, 1.0, 1.2], [-0.4, -1.1, 1.3, 1.0],
  [3.4, -0.6, 1.1, 0.9], [-3.0, 1.9, 1.2, 1.0], [-0.8, 1.4, 1.0, 1.2], [0.9, 0.6, 0.9, 0.9], [-1.2, 3.3, 1.4, 0.8], [0.8, 3.4, 1.0, 0.9],
];

export default function Karta3D() {
  const kont = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = kont.current;
    if (!el) return;
    const r = napraviRender(el);
    const scena = new THREE.Scene();
    const kam = new THREE.PerspectiveCamera(40, 1, 0.1, 60);
    const grupa = new THREE.Group();
    scena.add(grupa);
    scena.add(new THREE.AmbientLight("#ffffff", 0.75));
    const slance = new THREE.DirectionalLight("#ffe2b8", 1.6);
    slance.position.set(3, 6, 4);
    scena.add(slance);

    const zemya = new THREE.Mesh(new THREE.CircleGeometry(5.6, 64), new THREE.MeshBasicMaterial({ color: "#1d121e" }));
    zemya.rotation.x = -Math.PI / 2;
    zemya.position.y = -0.02;
    grupa.add(zemya);
    const mrezha = new THREE.GridHelper(11, 22, "#3a2a3b", "#2a1d2b");
    (mrezha.material as THREE.Material).transparent = true;
    (mrezha.material as THREE.Material).opacity = 0.6;
    grupa.add(mrezha);

    // Реката: широка синя лента през града.
    const reka = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-5.2, 0.01, 0.4), new THREE.Vector3(-2, 0.01, -0.1), new THREE.Vector3(1, 0.01, -0.3), new THREE.Vector3(5.2, 0.01, 1.2),
    ]);
    const rekaM = new THREE.Mesh(new THREE.TubeGeometry(reka, 120, 0.22, 6), new THREE.MeshBasicMaterial({ color: "#1f4d6b", transparent: true, opacity: 0.85 }));
    rekaM.scale.y = 0.08;
    grupa.add(rekaM);

    // Кварталите: ниски блокчета с различна височина.
    const blokMat = new THREE.MeshStandardMaterial({ color: "#3b2a3d", roughness: 0.8 });
    KVARTALI.forEach(([x, z, w, d], i) => {
      const h = 0.15 + ((i * 37) % 5) * 0.08;
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), blokMat);
      b.position.set(x, h / 2, z);
      grupa.add(b);
    });

    // Маршрутът на доставката: от цеха през пазара до магазина.
    const tochki = OBEKTI.map((o) => new THREE.Vector3(o.x, 0.06, o.z));
    const marshrut = new THREE.CatmullRomCurve3([tochki[2], new THREE.Vector3(2.8, 0.06, 0.2), tochki[1], new THREE.Vector3(-0.6, 0.06, -0.4), tochki[0]]);
    // 22.12.2026: линията минава над блокчетата (прекъсваше се зад тях)
    const liniya = new THREE.Mesh(new THREE.TubeGeometry(marshrut, 160, 0.04, 8), new THREE.MeshBasicMaterial({ color: "#f3c21b", depthTest: false, transparent: true }));
    liniya.renderOrder = 1;
    grupa.add(liniya);
    grupa.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(marshrut, 160, 0.14, 8),
        new THREE.MeshBasicMaterial({ color: "#f3c21b", transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false }),
      ),
    );
    const kola = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.14), new THREE.MeshStandardMaterial({ color: "#f2e8d6" }));
    grupa.add(kola);

    const pulsove: THREE.Mesh[] = [];
    const nadpisi: { s: THREE.Sprite; aspekt: number }[] = [];
    for (const o of OBEKTI) {
      const v = new THREE.Vector3(o.x, 0, o.z);
      const t = new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 16), new THREE.MeshBasicMaterial({ color: "#ff4d4f" }));
      t.position.copy(v).setY(0.5);
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 8), new THREE.MeshBasicMaterial({ color: "#fff3dc" }));
      s.position.copy(v).setY(0.25);
      const prasten = new THREE.Mesh(
        new THREE.RingGeometry(0.18, 0.24, 40),
        new THREE.MeshBasicMaterial({ color: "#ff6b5a", transparent: true, side: THREE.DoubleSide, depthWrite: false }),
      );
      prasten.rotation.x = -Math.PI / 2;
      prasten.position.copy(v).setY(0.06);
      pulsove.push(prasten);
      grupa.add(t, s, prasten);
      const n = nadpis(o.ime, "#fff3dc", 44);
      n.s.position.copy(v).setY(1.3);
      nadpisi.push(n);
      grupa.add(n.s);
    }
    const grad = nadpis("Примерен град", "#c9b8a2", 34);
    grad.s.position.set(0, 0.5, 4.6);
    nadpisi.push(grad);
    scena.add(grad.s); // извън въртенето: иначе се режеше в края

    let ugal = 0.35;
    let celUgal = 0.0;
    let vidima = true;
    const nastroi = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      r.setSize(w, h);
      kam.aspect = w / h;
      const telefon = w < 560;
      kam.position.set(0, telefon ? 11.5 : 8.2, telefon ? 7.6 : 6.2);
      kam.lookAt(0, 0, 0.2);
      kam.updateProjectionMatrix();
      for (const n of nadpisi) {
        const v = telefon ? 0.5 : 0.4;
        n.s.scale.set(v * n.aspekt, v, 1);
      }
    };

    let raf = 0;
    const kadar = (t: number) => {
      raf = 0;
      ugal += (celUgal - ugal) * 0.08;
      grupa.rotation.y = ugal;
      const f = (t / 1600) % 1;
      for (const p of pulsove) {
        p.scale.setScalar(1 + f * 2.2);
        (p.material as THREE.MeshBasicMaterial).opacity = 0.8 * (1 - f);
      }
      const u = (t / 9000) % 1;
      kola.position.copy(marshrut.getPointAt(u)).setY(0.12);
      kola.lookAt(marshrut.getPointAt(Math.min(0.999, u + 0.01)).setY(0.12));
      r.render(scena, kam);
      if (vidima) raf = requestAnimationFrame(kadar);
    };
    const pusni = () => {
      if (!raf && vidima) raf = requestAnimationFrame(kadar);
    };
    const io = new IntersectionObserver((e) => {
      vidima = e.some((x) => x.isIntersecting);
      pusni();
    });
    io.observe(el);
    const spri = vlachene(
      r.domElement,
      (dx) => {
        celUgal = THREE.MathUtils.clamp(celUgal + dx * 0.008, -1.2, 1.2);
      },
      () => {},
    );
    const ro = new ResizeObserver(nastroi);
    ro.observe(el);
    nastroi();
    pusni();
    return () => {
      vidima = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      spri();
      osvobodi(scena);
      r.dispose();
      r.domElement.remove();
    };
  }, []);

  return <div ref={kont} className={st.karta3d} data-3d="karta" role="img" aria-label="3D карта на примерен град с трите обекта и маршрута на доставката. Плъзни, за да я завъртиш." />;
}
