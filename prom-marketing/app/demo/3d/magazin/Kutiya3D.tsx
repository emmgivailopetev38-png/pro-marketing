"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { IME_MAGAZIN, K, P, kolTekst } from "./danni";
import { kartichka, napraviRender, osvobodi, vlachene } from "./tri";
import st from "./stil.module.css";

/* 3D кутията-подарък: тъмно бордо със злато. Капакът се отваря и вътре застават продуктите от избраната кутия.
   Сменяш кутията: капакът се затваря и пак се отваря с новото съдържание. */

function teksturaKapak() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(256, 256, 40, 256, 256, 360);
  gr.addColorStop(0, "#6a2430");
  gr.addColorStop(1, "#2c0f16");
  g.fillStyle = gr;
  g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "#d9b06a";
  g.lineWidth = 10;
  g.strokeRect(22, 22, 468, 468);
  g.lineWidth = 3;
  g.strokeRect(40, 40, 432, 432);
  g.fillStyle = "#d9b06a";
  g.textAlign = "center";
  g.font = "700 46px Georgia, serif";
  g.fillText(IME_MAGAZIN, 256, 250);
  g.font = "500 26px system-ui, sans-serif";
  g.fillText("примерна кутия", 256, 300);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export default function Kutiya3D({ kutiya }: { kutiya: string }) {
  const kont = useRef<HTMLDivElement>(null);
  const api = useRef<{ smeni: (id: string) => void } | null>(null);
  const nachalen = useRef(kutiya);

  useEffect(() => {
    const el = kont.current;
    if (!el) return;
    const r = napraviRender(el);
    const scena = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(r);
    scena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    const kam = new THREE.PerspectiveCamera(34, 1, 0.1, 30);
    scena.add(new THREE.HemisphereLight("#ffe2b8", "#1a0c1e", 0.7));
    const lampa = new THREE.SpotLight("#ffd29a", 18, 12, 0.6, 0.6, 1.4);
    lampa.position.set(1.5, 4, 2.5);
    scena.add(lampa);

    const grupa = new THREE.Group();
    scena.add(grupa);
    const bordo = new THREE.MeshStandardMaterial({ color: "#4a1822", roughness: 0.45, metalness: 0.15 });
    const zlato = new THREE.MeshStandardMaterial({ color: "#d9b06a", roughness: 0.3, metalness: 0.85 });
    const W = 2;
    const D = 1.4;
    const H = 0.7;
    const T = 0.05;
    const stena = (w: number, h: number, d: number, px: number, py: number, pz: number, m: THREE.Material = bordo) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      b.position.set(px, py, pz);
      grupa.add(b);
    };
    stena(W, T, D, 0, 0, 0);
    stena(W, H, T, 0, H / 2, D / 2);
    stena(W, H, T, 0, H / 2, -D / 2);
    stena(T, H, D, W / 2, H / 2, 0);
    stena(T, H, D, -W / 2, H / 2, 0);
    stena(W + 0.03, 0.05, 0.07, 0, H - 0.03, D / 2, zlato);
    stena(W + 0.03, 0.05, 0.07, 0, H - 0.03, -D / 2, zlato);
    stena(0.07, 0.05, D + 0.03, W / 2, H - 0.03, 0, zlato);
    stena(0.07, 0.05, D + 0.03, -W / 2, H - 0.03, 0, zlato);
    const hartiya = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.1, D - 0.1), new THREE.MeshStandardMaterial({ color: "#efe2c6", roughness: 0.9 }));
    hartiya.rotation.x = -Math.PI / 2;
    hartiya.position.y = T;
    grupa.add(hartiya);

    const panta = new THREE.Group();
    panta.position.set(0, H, -D / 2);
    grupa.add(panta);
    const kapakMat = new THREE.MeshStandardMaterial({ map: teksturaKapak(), roughness: 0.4, metalness: 0.1 });
    const kapak = new THREE.Mesh(new THREE.BoxGeometry(W + 0.08, 0.12, D + 0.08), [bordo, bordo, kapakMat, kapakMat, zlato, bordo]);
    kapak.position.set(0, 0.06, D / 2);
    panta.add(kapak);

    const vatre = new THREE.Group();
    grupa.add(vatre);
    let cel = { kapak: 0, vatre: 0 };
    const tek = { kapak: 0, vatre: 0 };
    let ugal = -0.5;
    let celUgal = -0.35;
    let chaka: string | null = null;

    const podredi = (id: string) => {
      for (const c of [...vatre.children]) {
        vatre.remove(c);
        osvobodi(c);
      }
      const sastav = K[id].sastav;
      const n = sastav.length;
      const kol = n > 4 ? 3 : 2;
      const redove = Math.ceil(n / kol);
      const shir = (W - 0.24) / kol;
      sastav.forEach((x, i) => {
        const pr = P[x.id];
        const mm = new THREE.MeshBasicMaterial({ map: kartichka(pr.vid, pr.cvyat, pr.ime, kolTekst(pr, x.kol), i + 11), toneMapped: false });
        const w = shir - 0.06;
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * (440 / 512)), mm);
        const k = i % kol;
        const red = Math.floor(i / kol);
        const zRed = redove === 1 ? 0 : (red / (redove - 1) - 0.5) * (D - 0.5);
        m.position.set((k - (kol - 1) / 2) * shir, 0, zRed);
        m.rotation.x = -0.28;
        m.userData.zakasnenie = i * 0.07;
        m.userData.visochina = H * 0.66 + (redove - 1 - red) * 0.2;
        vatre.add(m);
      });
    };
    podredi(nachalen.current);

    const nastroi = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      r.setSize(w, h);
      kam.aspect = w / h;
      // 22.12.2026: отвореният капак се режеше отгоре. Разстоянието се смята така, че кутията с капака да се побере.
      const tan = Math.tan((kam.fov * Math.PI) / 360);
      const daljina = Math.max(1.42 / tan, 1.8 / (tan * kam.aspect)) + 0.8;
      const posoka = new THREE.Vector3(0, 0.62, 0.78).normalize();
      kam.position.set(0, 0.92, -0.3).addScaledVector(posoka, daljina);
      kam.lookAt(0, 0.92, -0.3);
      kam.updateProjectionMatrix();
      pusni();
    };

    let raf = 0;
    let t0 = performance.now();
    const kadar = (t: number) => {
      raf = 0;
      const dt = Math.min(0.05, (t - t0) / 1000);
      t0 = t;
      tek.kapak += (cel.kapak - tek.kapak) * Math.min(1, dt * 5);
      tek.vatre += (cel.vatre - tek.vatre) * Math.min(1, dt * 4);
      ugal += (celUgal - ugal) * Math.min(1, dt * 6);
      panta.rotation.x = -tek.kapak * 1.95;
      vatre.children.forEach((c) => {
        const z = c.userData.zakasnenie as number;
        const p = THREE.MathUtils.clamp((tek.vatre - z) / (1 - z), 0, 1);
        c.position.y = -0.2 + p * ((c.userData.visochina as number) + 0.2);
        c.visible = p > 0.01;
      });
      grupa.rotation.y = ugal;
      if (chaka && tek.kapak < 0.04) {
        podredi(chaka);
        chaka = null;
        cel = { kapak: 1, vatre: 1 };
      }
      r.render(scena, kam);
      const oshte = Math.abs(cel.kapak - tek.kapak) > 0.003 || Math.abs(cel.vatre - tek.vatre) > 0.003 || Math.abs(celUgal - ugal) > 0.002 || chaka;
      if (oshte) pusni();
    };
    function pusni() {
      if (!raf) {
        t0 = performance.now();
        raf = requestAnimationFrame(kadar);
      }
    }
    api.current = {
      smeni: (id) => {
        chaka = id;
        cel = { kapak: 0, vatre: 0 };
        pusni();
      },
    };
    const spri = vlachene(
      r.domElement,
      (dx) => {
        celUgal = THREE.MathUtils.clamp(celUgal + dx * 0.01, -1.1, 1.1);
        pusni();
      },
      () => {},
    );
    const ro = new ResizeObserver(nastroi);
    ro.observe(el);
    nastroi();
    const otvori = setTimeout(() => {
      cel = { kapak: 1, vatre: 1 };
      pusni();
    }, 350);
    return () => {
      clearTimeout(otvori);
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

  const parvo = useRef(true);
  useEffect(() => {
    if (parvo.current) {
      parvo.current = false;
      return;
    }
    api.current?.smeni(kutiya);
  }, [kutiya]);

  return <div ref={kont} className={st.kutiya3d} data-3d="kutiya" role="img" aria-label={`3D кутията „${K[kutiya].ime}“ с отворен капак и продуктите вътре. Плъзни, за да я завъртиш.`} />;
}
