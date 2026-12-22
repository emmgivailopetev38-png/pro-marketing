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


/* 22.12.2026: ядрото е макет, а не облак от точки. Възлите са осветени сфери,
   връзките са тънки пръти, в средата има плътно ядро. Едно слънце отгоре-отляво,
   далечната половина избледнява с мъгла. Всичко е InstancedMesh: 6 рисувания. */
interface Mreja { matVazli: Float32Array; cvetove: Float32Array; matPrati: Float32Array; seg: Float32Array }

function useMreja(nodeCount: number, radius: number, colorA: string, colorB: string): Mreja {
  return useMemo(() => {
    const cA = new THREE.Color(colorA);
    const cB = new THREE.Color(colorB);
    const n = nodeCount;
    const tochki: THREE.Vector3[] = [];
    const matVazli = new Float32Array(n * 16);
    const cvetove = new Float32Array(n * 3);
    const zlaten = Math.PI * (3 - Math.sqrt(5));
    const m = new THREE.Matrix4();
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      // Fibonacci сфера: равномерно, без струпване по полюсите.
      const y = 1 - (i / (n - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const p = new THREE.Vector3(Math.cos(zlaten * i) * r, y, Math.sin(zlaten * i) * r).multiplyScalar(radius);
      tochki.push(p);
      // всеки 9-и е голям възел, останалите леко се различават
      const d = radius * (i % 9 === 4 ? 0.05 : 0.02 + ((i * 53) % 10) * 0.0012);
      m.makeScale(d, d, d).setPosition(p).toArray(matVazli, i * 16);
      c.copy(cA).lerp(cB, ((i * 37) % 100) / 100).toArray(cvetove, i * 3);
    }

    // Прът до трите най-близки съседа; всяка двойка веднъж.
    const seg: number[] = [];
    const imaVeche = new Set<number>();
    for (let i = 0; i < n; i++) {
      const blizki = tochki
        .map((p, j) => [p.distanceToSquared(tochki[i]), j])
        .filter(([, j]) => j !== i)
        .sort((x, y) => x[0] - y[0])
        .slice(0, 3);
      for (const [, j] of blizki) {
        const klyuch = Math.min(i, j) * n + Math.max(i, j);
        if (imaVeche.has(klyuch)) continue;
        imaVeche.add(klyuch);
        seg.push(...tochki[i].toArray(), ...tochki[j].toArray());
      }
    }
    // Спици от ядрото до големите възли: по тях минават импулсите навън.
    for (let i = 4; i < n; i += 18) seg.push(...tochki[i].clone().multiplyScalar(0.36).toArray(), ...tochki[i].toArray());

    const broi = seg.length / 6;
    const matPrati = new Float32Array(broi * 16);
    const gore = new THREE.Vector3(0, 1, 0);
    const q = new THREE.Quaternion();
    for (let i = 0; i < broi; i++) {
      const o = new THREE.Vector3().fromArray(seg, i * 6);
      const k = new THREE.Vector3().fromArray(seg, i * 6 + 3);
      const posoka = k.clone().sub(o);
      const dal = posoka.length();
      q.setFromUnitVectors(gore, posoka.normalize());
      m.compose(o.add(k).multiplyScalar(0.5), q, new THREE.Vector3(radius * 0.0055, dal, radius * 0.0055)).toArray(matPrati, i * 16);
    }
    return { matVazli, cvetove, matPrati, seg: new Float32Array(seg) };
  }, [nodeCount, radius, colorA, colorB]);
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

/* ---- Импулсите: светли топчета, които тичат по прътите ------------------ */
const IMPULSI = 26;
function novoSastoyanie(broi: number) {
  // Всеки импулс: на кой прът е, докъде е стигнал (0..1), колко бързо.
  // Подборът е постоянен, без Math.random при рендер.
  return Array.from({ length: IMPULSI }, (_, i) => ({
    s: broi ? (i * 7919) % broi : 0,
    t: (i * 0.137) % 1,
    v: 0.35 + ((i * 37) % 10) / 22,
  }));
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
  const impulsi = useRef<THREE.InstancedMesh>(null);
  const ready = useRef(false);
  const pomosht = useRef(new THREE.Matrix4());
  const mreja = useMreja(nodeCount, radius, colorA, colorB);
  const sastoyanie = useRef(novoSastoyanie(mreja.seg.length / 6));
  useWindowPointer();
  const broi = mreja.seg.length / 6;

  useFrame((state, delta) => {
    if (!ready.current) {
      ready.current = true;
      onReady?.();
    }
    const g = group.current;
    const im = impulsi.current;
    if (!g || !im || !animate) return;
    const dt = Math.min(delta, 0.05);
    const k60 = dt * 60;

    // бавно въртене; мишката леко го ускорява и накланя
    g.rotation.y += (0.0034 + mysh.x * 0.0022) * spin * k60;
    g.rotation.x = Math.sin(g.rotation.y * 0.7) * 0.16 + 0.1;
    g.rotation.z += (mysh.x * 0.12 - g.rotation.z) * 0.035 * k60;
    state.camera.position.x += (mysh.x * 0.55 - state.camera.position.x) * 0.035 * k60;
    state.camera.position.y += (mysh.y * 0.45 - state.camera.position.y) * 0.035 * k60;
    state.camera.lookAt(0, 0, 0);

    for (let i = 0; i < IMPULSI; i++) {
      const p = sastoyanie.current[i];
      p.t += p.v * dt;
      if (p.t >= 1) {
        p.t = 0;
        p.s = (p.s + 41 + i * 7) % broi;
      }
      const o = (p.s % broi) * 6;
      const { seg } = mreja;
      const e = p.t * p.t * (3 - 2 * p.t);
      const r = radius * 0.021 * Math.min(1, Math.sin(Math.PI * p.t) * 2.2);
      pomosht.current
        .makeScale(r, r, r)
        .setPosition(seg[o] + (seg[o + 3] - seg[o]) * e, seg[o + 1] + (seg[o + 4] - seg[o + 1]) * e, seg[o + 2] + (seg[o + 5] - seg[o + 2]) * e);
      im.setMatrixAt(i, pomosht.current);
    }
    im.instanceMatrix.needsUpdate = true;
  });

  // В тъмната тема телата носят и малко собствена светлина, за да не потънат.
  const svoya = svetlo ? 0 : 0.35;
  return (
    <group ref={group} rotation={[0.1, 0, 0]}>
      <instancedMesh key={`v${nodeCount}`} args={[undefined, undefined, nodeCount]} frustumCulled={false}>
        <icosahedronGeometry args={[1, 3]} />
        <instancedBufferAttribute attach="instanceMatrix" args={[mreja.matVazli, 16]} />
        <instancedBufferAttribute attach="instanceColor" args={[mreja.cvetove, 3]} />
        <meshStandardMaterial roughness={0.5} emissive={colorA} emissiveIntensity={svoya} />
      </instancedMesh>
      <instancedMesh key={`p${broi}`} args={[undefined, undefined, broi]} frustumCulled={false}>
        <cylinderGeometry args={[1, 1, 1, 6, 1, true]} />
        <instancedBufferAttribute attach="instanceMatrix" args={[mreja.matPrati, 16]} />
        <meshStandardMaterial color={lineColor} roughness={0.6} emissive={lineColor} emissiveIntensity={svoya} />
      </instancedMesh>
      <instancedMesh ref={impulsi} args={[undefined, undefined, IMPULSI]} frustumCulled={false}>
        <icosahedronGeometry args={[1, 2]} />
        <meshBasicMaterial color={svetlo ? "#8fe0ac" : pulseColor} />
      </instancedMesh>

      {/* ядрото: плътна матова сфера с два сглобени пръстена */}
      <mesh>
        <sphereGeometry args={[radius * 0.33, 64, 48]} />
        <meshStandardMaterial color={colorB} roughness={0.55} emissive={colorB} emissiveIntensity={svoya} />
      </mesh>
      <mesh rotation={[Math.PI / 2 - 0.35, 0.2, 0]}>
        <torusGeometry args={[radius * 0.43, radius * 0.014, 12, 96]} />
        <meshStandardMaterial color={svetlo ? "#f7fbf8" : colorA} roughness={0.45} />
      </mesh>
      <mesh rotation={[Math.PI / 2 + 0.5, -0.6, 0]}>
        <torusGeometry args={[radius * 0.52, radius * 0.008, 10, 96]} />
        <meshStandardMaterial color={colorA} roughness={0.45} emissive={colorA} emissiveIntensity={svoya} />
      </mesh>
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
      // Телата имат истински ръбове: MSAA е включен, DPR таван 1.5. Без тон-мапинг, цветовете са на марката.
      flat
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      dpr={[1, 1.5]}
      frameloop={animate ? "always" : "never"}
    >
      <fog attach="fog" args={[core.svetlo ? "#c4e2cc" : "#0a1226", 2.2, 5]} />
      <hemisphereLight args={["#ffffff", core.svetlo ? "#5f9a76" : "#1b2450", core.svetlo ? 1.5 : 1.2]} />
      <directionalLight position={[-3, 4.5, 4]} intensity={core.svetlo ? 2.6 : 2.2} />
      <CoreObject {...core} animate={animate} onReady={onReady} />
    </Canvas>
  );
}
