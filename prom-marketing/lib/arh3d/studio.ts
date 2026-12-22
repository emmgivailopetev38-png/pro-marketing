import * as THREE from "three";
import { zakachi, type ArhUniformi } from "./shejdar";
import { NIVO_TEREN } from "./teren";
import type { Pravo } from "./tipove";

export function studienPod(z: Pravo, kashta: boolean): THREE.Mesh[] {
  const w = z.x1 - z.x0;
  const h = z.y1 - z.y0;
  // студийният под под макета: само сянка, фонът е същият цвят
  const y = kashta ? NIVO_TEREN - 0.462 : -0.442;
  const pod = new THREE.Mesh(new THREE.PlaneGeometry(90, 90).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: "#2b2418", opacity: 0.26 }));
  pod.position.set((z.x0 + z.x1) / 2, y, (z.y0 + z.y1) / 2);
  pod.receiveShadow = true;
    const petno = new THREE.Mesh(
    new THREE.PlaneGeometry(w + 5, h + 5).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uB: { value: new THREE.Vector2(w / 2 + (kashta ? 0 : 0.3), h / 2 + (kashta ? 0 : 0.3)) }, uR: { value: new THREE.Vector2(w / 2 + 2.5, h / 2 + 2.5) } },
      vertexShader: "varying vec2 q; uniform vec2 uR; void main(){ q = (uv*2.-1.)*uR; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader: "varying vec2 q; uniform vec2 uB; void main(){ vec2 d = max(abs(q)-uB, 0.); float l = length(d); gl_FragColor = vec4(0.14,0.11,0.08, 0.42*exp(-l*2.6)*smoothstep(2.4,1.2,l)); }",
    }),
  );
  petno.position.set((z.x0 + z.x1) / 2, y + 0.002, (z.y0 + z.y1) / 2);
  petno.renderOrder = -1;
  return [pod, petno];
}

// Небето (при разходка) или гладкият фон на студиото; следва камерата.
export function kupolNebe(u: ArhUniformi): THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial> {
  const k = new THREE.Mesh(new THREE.SphereGeometry(58, 64, 32), new THREE.MeshBasicMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false }));
  k.renderOrder = -20;
  k.frustumCulled = false;
  k.userData.bezAO = true;
  k.scale.x = -1;
  zakachi(k.material, u);
  return k;
}

export function slantse(telefon: boolean): THREE.DirectionalLight {
  const s = new THREE.DirectionalLight("#fff1dc", 3);
  s.castShadow = true;
  const q = telefon ? 1024 : 4096;
  s.shadow.mapSize.set(q, q);
  s.shadow.bias = -0.0003;
  s.shadow.normalBias = 0.02;
  s.shadow.radius = telefon ? 1.6 : 3.2;
  return s;
}

type Zona = { x0: number; y0: number; x1: number; y1: number };

// Тревата около къщата: една плоскост, която само приема сянка.
export function terenMrezha(z: Zona, nivo: number, m: THREE.Material): THREE.Mesh {
  const g = new THREE.PlaneGeometry(z.x1 - z.x0, z.y1 - z.y0);
  g.rotateX(-Math.PI / 2);
  g.translate((z.x0 + z.x1) / 2, nivo, (z.y0 + z.y1) / 2);
  const o = new THREE.Mesh(g, m);
  o.receiveShadow = true;
  return o;
}

// Слънцето гледа средата на парцела, а картата на сянката го обхваща плътно.
export function nasochi(s: THREE.DirectionalLight, z: Zona, posoka: THREE.Vector3) {
  const c = new THREE.Vector3((z.x0 + z.x1) / 2, 0.6, (z.y0 + z.y1) / 2);
  s.target.position.copy(c);
  s.position.copy(c).addScaledVector(posoka, 24);
  const R = 0.5 * Math.hypot(z.x1 - z.x0, z.y1 - z.y0) + 0.6;
  const k = s.shadow.camera;
  k.left = k.bottom = -R;
  k.right = k.top = R;
  k.near = 24 - R - 2;
  k.far = 24 + R + 4;
  k.updateProjectionMatrix();
}
