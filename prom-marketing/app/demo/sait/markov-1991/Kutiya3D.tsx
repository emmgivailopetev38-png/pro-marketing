"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { IMG, P, grama } from "./danni";
import { PK } from "./sklad";
import { kartichka, napraviRender, osvobodi, vlachene, zarediSnimka } from "./tri";
import st from "./sekcii.module.css";

/* 3D кутията-подарък: лилаво и злато като логото, логото на капака. Капакът се отваря и вътре
   застават продуктите от избраната кутия (истинските им снимки). Сменяш кутията → затваря се и пак се отваря. */

function teksturaKapak(logo: HTMLImageElement | null) {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(256, 256, 40, 256, 256, 360);
  gr.addColorStop(0, "#5a2f6e");
  gr.addColorStop(1, "#2c1238");
  g.fillStyle = gr;
  g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "#d9b06a";
  g.lineWidth = 10;
  g.strokeRect(22, 22, 468, 468);
  if (logo) {
    const w = 380;
    const h = (logo.height / logo.width) * w;
    g.drawImage(logo, (512 - w) / 2, (512 - h) / 2, w, h);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export default function Kutiya3D({ paket }: { paket: string }) {
  const kont = useRef<HTMLDivElement>(null);
  const api = useRef<{ smeni: (id: string) => void } | null>(null);
  const nachalen = useRef(paket);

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
    const lilavo = new THREE.MeshStandardMaterial({ color: "#3d1b4c", roughness: 0.45, metalness: 0.15 });
    const zlato = new THREE.MeshStandardMaterial({ color: "#d9b06a", roughness: 0.3, metalness: 0.85 });
    const W = 2;
    const D = 1.4;
    const H = 0.7;
    const T = 0.05;
    const stena = (w: number, h: number, d: number, x: number, y: number, z: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lilavo);
      m.position.set(x, y, z);
      grupa.add(m);
    };
    stena(W, T, D, 0, 0, 0);
    stena(W, H, T, 0, H / 2, D / 2);
    stena(W, H, T, 0, H / 2, -D / 2);
    stena(T, H, D, W / 2, H / 2, 0);
    stena(T, H, D, -W / 2, H / 2, 0);
    // Златният кант по ръба: 4 тънки летви (рамка, не плоча, за да се вижда вътрешността).
    const letva = (w: number, d: number, x: number, z: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), zlato);
      m.position.set(x, H - 0.03, z);
      grupa.add(m);
    };
    letva(W + 0.03, 0.07, 0, D / 2);
    letva(W + 0.03, 0.07, 0, -D / 2);
    letva(0.07, D + 0.03, W / 2, 0);
    letva(0.07, D + 0.03, -W / 2, 0);
    const hartiya = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.1, D - 0.1), new THREE.MeshStandardMaterial({ color: "#efe2c6", roughness: 0.9 }));
    hartiya.rotation.x = -Math.PI / 2;
    hartiya.position.y = T;
    grupa.add(hartiya);

    // Капакът се върти около задния ръб.
    const panta = new THREE.Group();
    panta.position.set(0, H, -D / 2);
    grupa.add(panta);
    const kapakMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.4, metalness: 0.1 });
    const kapak = new THREE.Mesh(new THREE.BoxGeometry(W + 0.08, 0.12, D + 0.08), [lilavo, lilavo, kapakMat, kapakMat, zlato, lilavo]);
    kapak.position.set(0, 0.06, D / 2);
    panta.add(kapak);
    kapakMat.map = teksturaKapak(null);
    zarediSnimka(`${IMG}/logo.webp`).then((l) => {
      kapakMat.map?.dispose();
      kapakMat.map = teksturaKapak(l);
      kapakMat.needsUpdate = true;
      pusni();
    }).catch(() => {});

    const vatre = new THREE.Group();
    grupa.add(vatre);
    const snimki = new Map<string, Promise<HTMLImageElement>>();
    const snimka = (src: string) => {
      let p = snimki.get(src);
      if (!p) {
        p = zarediSnimka(src);
        snimki.set(src, p);
      }
      return p;
    };
    let cel = { kapak: 0, vatre: 0 };
    const tek = { kapak: 0, vatre: 0 };
    let ugal = -0.5;
    let celUgal = -0.35;
    let chaka: string | null = null;
    let pokolenie = 0;

    /* Продуктите на пакета застават изправени в кутията като табелки: снимка, име и количество. */
    const podredi = (id: string) => {
      pokolenie++;
      const moe = pokolenie;
      for (const c of [...vatre.children]) {
        vatre.remove(c);
        const m = c as THREE.Mesh;
        m.geometry.dispose();
        const mm = m.material as THREE.MeshBasicMaterial;
        mm.map?.dispose();
        mm.dispose();
      }
      const sastav = PK[id].sastav;
      const n = sastav.length;
      const kol = n > 4 ? 3 : 2;
      const redove = Math.ceil(n / kol);
      const shir = (W - 0.24) / kol;
      sastav.forEach((x, i) => {
        const pr = P[x.id];
        const kolTekst = pr.ed === "kg" ? grama(x.kol) : pr.ed === "tarelka" ? `${x.kol} ${x.kol === 1 ? "тарелка" : "тарелки"}` : `${x.kol} бр.`;
        const mm = new THREE.MeshBasicMaterial({ map: kartichka(null, pr.ime, kolTekst), toneMapped: false });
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
        if (pr.snimka)
          snimka(`${IMG}/${pr.snimka}.webp`)
            .then((img) => {
              if (moe !== pokolenie) return;
              mm.map?.dispose();
              mm.map = kartichka(img, pr.ime, kolTekst);
              mm.needsUpdate = true;
              pusni();
            })
            .catch(() => {});
      });
    };
    podredi(nachalen.current);

    const nastroi = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      r.setSize(w, h);
      kam.aspect = w / h;
      kam.position.set(0, 3.4, w < 560 ? 3.9 : 3.3);
      kam.lookAt(0, 0.45, 0);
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
    const spri = vlachene(r.domElement, (dx) => {
      celUgal = THREE.MathUtils.clamp(celUgal + dx * 0.01, -1.4, 1.4);
      pusni();
    }, () => {});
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
    api.current?.smeni(paket);
  }, [paket]);

  return <div ref={kont} className={st.kutiya3d} role="img" aria-label={`3D кутията „${PK[paket].ime}“ с отворен капак и продуктите вътре. Плъзни, за да я завъртиш.`} />;
}
