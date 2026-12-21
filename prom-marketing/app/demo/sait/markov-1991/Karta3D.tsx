"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { PAT } from "./karta-tochki";
import { nadpis, napraviRender, osvobodi, vlachene } from "./tri";
import st from "./sekcii.module.css";

/* 3D картата: наклонена, пътят Видин – София свети, трите ни точки пулсират. Върти се с пръст хоризонтално. */

const poz = (lat: number, lng: number) => new THREE.Vector3((lng - 23.12) * 6 * 0.727, 0, -(lat - 43.33) * 6);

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
    scena.add(new THREE.AmbientLight("#ffffff", 0.9));

    // Земята: тъмна плоча с фина мрежа.
    const zemya = new THREE.Mesh(new THREE.CircleGeometry(6.2, 64), new THREE.MeshBasicMaterial({ color: "#1d121e" }));
    zemya.rotation.x = -Math.PI / 2;
    zemya.position.y = -0.02;
    grupa.add(zemya);
    const mrezha = new THREE.GridHelper(12, 24, "#3a2a3b", "#2a1d2b");
    (mrezha.material as THREE.Material).transparent = true;
    (mrezha.material as THREE.Material).opacity = 0.6;
    grupa.add(mrezha);

    // Пътят: светеща тръба и по-широк ореол.
    const kriva = new THREE.CatmullRomCurve3(PAT.map((p) => poz(p.lat, p.lng).setY(0.05)));
    const pat = new THREE.Mesh(new THREE.TubeGeometry(kriva, 200, 0.045, 8), new THREE.MeshBasicMaterial({ color: "#f3c21b" }));
    const oreol = new THREE.Mesh(
      new THREE.TubeGeometry(kriva, 200, 0.16, 8),
      new THREE.MeshBasicMaterial({ color: "#f3c21b", transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    grupa.add(pat, oreol);

    const pulsove: THREE.Mesh[] = [];
    const nadpisi: { s: THREE.Sprite; aspekt: number; golyam: boolean }[] = [];
    for (const p of PAT) {
      const v = poz(p.lat, p.lng);
      if (p.nash) {
        const t = new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 16), new THREE.MeshBasicMaterial({ color: "#ff4d4f" }));
        t.position.copy(v).setY(0.14);
        const s = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 8), new THREE.MeshBasicMaterial({ color: "#fff3dc" }));
        s.position.copy(v).setY(0.25);
        const prasten = new THREE.Mesh(
          new THREE.RingGeometry(0.18, 0.24, 40),
          new THREE.MeshBasicMaterial({ color: "#ff6b5a", transparent: true, side: THREE.DoubleSide, depthWrite: false }),
        );
        prasten.rotation.x = -Math.PI / 2;
        prasten.position.copy(v).setY(0.06);
        pulsove.push(prasten);
        grupa.add(t, prasten);
        const n = nadpis(p.ime, "#fff3dc", 44);
        n.s.position.copy(v).setY(0.68);
        nadpisi.push({ s: n.s, aspekt: n.aspekt, golyam: true });
        grupa.add(n.s);
      } else {
        const t = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), new THREE.MeshBasicMaterial({ color: "#c9b8a2" }));
        t.position.copy(v).setY(0.06);
        grupa.add(t);
        const n = nadpis(p.ime, "#c9b8a2", 34);
        n.s.position.copy(v).setY(0.3);
        nadpisi.push({ s: n.s, aspekt: n.aspekt, golyam: false });
        grupa.add(n.s);
      }
    }

    let ugal = 0.35;
    let celUgal = 0.0;
    let vidima = true;
    const nastroi = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      r.setSize(w, h);
      kam.aspect = w / h;
      const telefon = w < 560;
      kam.position.set(0, telefon ? 10.5 : 8.5, telefon ? 6.5 : 6.2);
      kam.lookAt(0, 0, 0.2);
      kam.updateProjectionMatrix();
      for (const n of nadpisi) {
        const v = n.golyam ? 0.42 : 0.26;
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
    const spri = vlachene(r.domElement, (dx) => {
      celUgal = THREE.MathUtils.clamp(celUgal + dx * 0.008, -1.2, 1.2);
    }, () => {});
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

  return <div ref={kont} className={st.karta3d} role="img" aria-label="3D карта: пътят Видин – Монтана – София с магазина в Студено буче и караваните в Благово и София. Плъзни, за да я завъртиш." />;
}
