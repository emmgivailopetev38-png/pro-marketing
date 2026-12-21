"use client";
/* =====================================================================
   NeuralCoreGL — WebGL половината на „ядрото" (three + @react-three/fiber).

   Живее в отделен файл нарочно: `NeuralCore.tsx` рисува леката SVG решетка
   без нито един байт от three, а този модул се тегли с динамичен import
   САМО на настолен браузър, когато ядрото е в кадър. До 05.09.2026 и
   телефонът сваляше 233 KB three.js, за да нарисува SVG — защото леката
   решетка ползваше THREE.Color за две сметки на цвят.

   `onReady` се вика след ПЪРВИЯ нарисуван кадър — родителят тогава
   кросфейдва от SVG към canvas-а, вместо да сменя двете рязко.
   ===================================================================== */
import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";


/* Build the node cloud + the synapse line segments once (memoized). */
function useCoreGeometry(nodeCount: number, radius: number, colorA: string, colorB: string) {
  return useMemo(() => {
    const cA = new THREE.Color(colorA);
    const cB = new THREE.Color(colorB);
    const positions = new Float32Array(nodeCount * 3);
    const colors = new Float32Array(nodeCount * 3);
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    for (let i = 0; i < nodeCount; i++) {
      // Fibonacci sphere — even, organic node spread.
      const y = 1 - (i / (nodeCount - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;
      positions[i * 3] = x * radius;
      positions[i * 3 + 1] = y * radius;
      positions[i * 3 + 2] = z * radius;

      const c = cA.clone().lerp(cB, (y + 1) / 2);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    // Wire near-neighbours into synapse lines (squared-distance threshold).
    const linePts: number[] = [];
    const threshold = (radius * 0.5) ** 2;
    for (let i = 0; i < nodeCount; i += 2) {
      for (let j = i + 2; j < nodeCount; j += 2) {
        const dx = positions[i * 3] - positions[j * 3];
        const dy = positions[i * 3 + 1] - positions[j * 3 + 1];
        const dz = positions[i * 3 + 2] - positions[j * 3 + 2];
        if (dx * dx + dy * dy + dz * dz < threshold) {
          linePts.push(
            positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2],
            positions[j * 3], positions[j * 3 + 1], positions[j * 3 + 2],
          );
        }
      }
    }

    const pointsGeo = new THREE.BufferGeometry();
    pointsGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    pointsGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(linePts), 3));

    return { pointsGeo, lineGeo };
  }, [nodeCount, radius, colorA, colorB]);
}

/* Soft radial sprite so each node reads as a glowing dot, not a hard pixel. */
function useGlowTexture() {
  return useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const ctx = c.getContext("2d")!;
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.3, "rgba(255,255,255,0.9)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }, []);
}


/* ---- Мишката: следи се по целия прозорец, не само над canvas-а ----------
   Ядрото стои до заглавието; човек движи мишката над текста и бутоните, а
   r3f брои само движенията над самия canvas. Затова — един пасивен слушател
   на window, нормализиран към -1..1 спрямо центъра на екрана. */
const mysh = { x: 0, y: 0 };
let myshSlushateli = 0;
function onMove(e: PointerEvent) {
  mysh.x = (e.clientX / window.innerWidth) * 2 - 1;
  mysh.y = -((e.clientY / window.innerHeight) * 2 - 1);
}
function useWindowPointer() {
  useEffect(() => {
    if (myshSlushateli++ === 0) window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      if (--myshSlushateli === 0) window.removeEventListener("pointermove", onMove);
    };
  }, []);
}

/* ---- Импулсите: светли точки, които тичат по синапсите ------------------ */
const IMPULSI = 26;
function useImpulsi(lineGeo: THREE.BufferGeometry) {
  return useMemo(() => {
    const seg = lineGeo.getAttribute("position").array as Float32Array;
    const segCount = Math.floor(seg.length / 6);
    const pos = new Float32Array(IMPULSI * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    // Всеки импулс: на коя линия е, докъде е стигнал (0..1), колко бързо.
    // Детерминистичен „случаен" избор — без Math.random при рендер.
    const state = Array.from({ length: IMPULSI }, (_, i) => ({
      s: segCount ? (i * 7919) % segCount : 0,
      t: (i * 0.137) % 1,
      v: 0.35 + ((i * 37) % 10) / 22,
    }));
    return { geo, pos, seg, segCount, state };
  }, [lineGeo]);
}

interface CoreObjectProps {
  nodeCount: number;
  radius: number;
  colorA: string;
  colorB: string;
  lineColor: string;
  pulseColor: string;
  spin: number;
  svetlo: boolean;
  animate: boolean;
  onReady?: () => void;
}

function CoreObject({ nodeCount, radius, colorA, colorB, lineColor, pulseColor, spin, svetlo, animate, onReady }: CoreObjectProps) {
  const group = useRef<THREE.Group>(null);
  const ready = useRef(false);
  const { pointsGeo, lineGeo } = useCoreGeometry(nodeCount, radius, colorA, colorB);
  const sprite = useGlowTexture();
  const imp = useImpulsi(lineGeo);
  useWindowPointer();

  useEffect(() => {
    return () => {
      pointsGeo.dispose();
      lineGeo.dispose();
      imp.geo.dispose();
    };
  }, [pointsGeo, lineGeo, imp]);
  useEffect(() => () => sprite.dispose(), [sprite]);

  const blending = svetlo ? THREE.NormalBlending : THREE.AdditiveBlending;

  useFrame((state, delta) => {
    if (!ready.current) {
      ready.current = true;
      onReady?.();
    }
    const g = group.current;
    if (!g || !animate) return;
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);

    // дишане + бавно въртене; мишката леко ускорява/забавя въртенето
    const breathe = 1 + Math.sin(t * 1.6) * 0.035;
    g.scale.setScalar(breathe);
    g.rotation.y += (0.0034 + mysh.x * 0.0022) * spin;
    g.rotation.x += 0.0009 * spin;
    g.rotation.z += (mysh.x * 0.22 - g.rotation.z) * 0.035;
    state.camera.position.x += (mysh.x * 0.55 - state.camera.position.x) * 0.035;
    state.camera.position.y += (mysh.y * 0.45 - state.camera.position.y) * 0.035;
    state.camera.lookAt(0, 0, 0);

    // импулсите напредват по линиите си; стигнат ли края — скачат на друга
    if (imp.segCount) {
      for (let i = 0; i < IMPULSI; i++) {
        const p = imp.state[i];
        p.t += p.v * dt;
        if (p.t >= 1) {
          p.t = 0;
          p.s = (p.s + 1 + ((i * 131 + Math.floor(t * 10)) % 17)) % imp.segCount;
        }
        const o = p.s * 6;
        const k = p.t;
        imp.pos[i * 3] = imp.seg[o] + (imp.seg[o + 3] - imp.seg[o]) * k;
        imp.pos[i * 3 + 1] = imp.seg[o + 1] + (imp.seg[o + 4] - imp.seg[o + 1]) * k;
        imp.pos[i * 3 + 2] = imp.seg[o + 2] + (imp.seg[o + 5] - imp.seg[o + 2]) * k;
      }
      imp.geo.attributes.position.needsUpdate = true;
    }
  });

  return (
    <group ref={group}>
      <points geometry={pointsGeo}>
        <pointsMaterial
          size={radius * (svetlo ? 0.085 : 0.1)}
          map={sprite}
          vertexColors
          transparent
          depthWrite={false}
          blending={blending}
          sizeAttenuation
        />
      </points>
      <lineSegments geometry={lineGeo}>
        <lineBasicMaterial color={lineColor} transparent opacity={svetlo ? 0.3 : 0.22} blending={blending} />
      </lineSegments>
      <points geometry={imp.geo}>
        <pointsMaterial
          size={radius * 0.13}
          map={sprite}
          color={pulseColor}
          transparent
          depthWrite={false}
          blending={blending}
          sizeAttenuation
        />
      </points>
    </group>
  );
}

export interface NeuralCoreGLProps extends Omit<CoreObjectProps, "animate" | "onReady"> {
  /** Върти се само докато е в кадър — извън него render loop-ът спи. */
  animate: boolean;
  /** След първия кадър. */
  onReady?: () => void;
  /** Canvas-ът се маха (прозорецът се сви, reduced motion) — родителят връща SVG решетката. */
  onGone?: () => void;
}

export function NeuralCoreGL({ animate, onReady, onGone, ...core }: NeuralCoreGLProps) {
  useEffect(() => () => onGone?.(), [onGone]);
  return (
    <Canvas
      camera={{ position: [0, 0, 3.2], fov: 55 }}
      // Без antialias — точките са спрайтове; DPR таван 1.5.
      gl={{ antialias: false, alpha: true, powerPreference: "high-performance" }}
      dpr={[1, 1.5]}
      frameloop={animate ? "always" : "never"}
    >
      <ambientLight intensity={0.6} />
      <CoreObject {...core} animate={animate} onReady={onReady} />
    </Canvas>
  );
}
