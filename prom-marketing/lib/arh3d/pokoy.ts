// Картината в покой. Докато камерата се движи, сцената се рисува направо
// (бързо, с MSAA). Спре ли, няколко десетки кадъра с трептене на пиксела и на
// слънцето се натрупват в един: меки сенки, чисти ръбове и тънка сянка във
// всяка фуга (GTAO). После рисуването спира напълно.

import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import { GLSL_TON } from "./shejdar";

export const SLOY_NADPISI = 1; // размерите се рисуват отделно, върху готовата картина

const halton = (i: number, b: number) => {
  let f = 1;
  let r = 0;
  while (i > 0) {
    f /= b;
    r += f * (i % b);
    i = Math.floor(i / b);
  }
  return r;
};

const VERT = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }";

export class Pokoy {
  private comp: EffectComposer | null = null;
  private gtao: GTAOPass | null = null;
  private render: RenderPass | null = null;
  private acc: THREE.WebGLRenderTarget | null = null;
  private mix: THREE.ShaderMaterial;
  private out: THREE.ShaderMaterial;
  private quad = new FullScreenQuad();
  private n = 0;
  private raf = 0;
  private chas = 0;
  private W = 0;
  private H = 0;
  readonly probi: number;

  constructor(
    private r: THREE.WebGLRenderer,
    private scena: THREE.Scene,
    private slance: THREE.DirectionalLight,
    private telefon: boolean,
  ) {
    this.probi = telefon ? 14 : 28;
    this.mix = new THREE.ShaderMaterial({
      uniforms: { t: { value: null }, w: { value: 1 } },
      vertexShader: VERT,
      fragmentShader: "uniform sampler2D t; uniform float w; varying vec2 vUv; void main(){ gl_FragColor = vec4( min( texture2D( t, vUv ).rgb, vec3( 12.0 ) ), w ); }",
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.SrcAlphaFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    });
    this.out = new THREE.ShaderMaterial({
      uniforms: { t: { value: null }, toneMappingExposure: { value: 1 } },
      vertexShader: VERT,
      fragmentShader: /* glsl */ `
        uniform sampler2D t; varying vec2 vUv;
        #include <tonemapping_pars_fragment>
        ${GLSL_TON}
        void main(){
          vec3 c = arhTon( AgXToneMapping( texture2D( t, vUv ).rgb ) );
          c = mix( c * 12.92, 1.055 * pow( max( c, 0.0 ), vec3( 1.0 / 2.4 ) ) - 0.055, step( 0.0031308, c ) );
          c += ( fract( sin( dot( gl_FragCoord.xy, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ) - 0.5 ) / 160.0;
          gl_FragColor = vec4( c, 1.0 );
        }`,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
  }

  // Нов обикновен кадър: натрупването се прекъсва.
  spri() {
    if (this.raf) cancelAnimationFrame(this.raf);
    if (this.chas) window.clearTimeout(this.chas);
    this.raf = this.chas = 0;
  }

  // Камерата е спряла: след кратка пауза почва натрупването.
  pochni(k: THREE.PerspectiveCamera) {
    this.spri();
    this.chas = window.setTimeout(() => {
      this.chas = 0;
      this.n = 0;
      this.raf = requestAnimationFrame(() => this.kadar(k));
    }, 160);
  }

  private kadar(k: THREE.PerspectiveCamera) {
    this.raf = 0;
    this.proba(k, this.n);
    this.n++;
    if (this.n < this.probi) this.raf = requestAnimationFrame(() => this.kadar(k));
    else this.sbor(k);
  }

  // Наведнъж, за бутона „Снимка“ и за кадрите в документите.
  vednaga(k: THREE.PerspectiveCamera, broi = 24) {
    this.spri();
    for (let i = 0; i < broi; i++) this.proba(k, i);
    this.sbor(k);
  }

  private podgotvi(k: THREE.PerspectiveCamera) {
    const v = this.r.getDrawingBufferSize(new THREE.Vector2());
    if (!this.comp) {
      const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
      this.comp = new EffectComposer(this.r, rt);
      this.comp.renderToScreen = false;
      this.comp.setPixelRatio(1);
      this.render = new RenderPass(this.scena, k);
      this.comp.addPass(this.render);
      const g = new GTAOPass(this.scena, k, 1, 1);
      g.updateGtaoMaterial({ radius: 0.28, distanceExponent: 1.3, thickness: 1, scale: 1.1, samples: this.telefon ? 8 : 12, distanceFallOff: 1, screenSpaceRadius: false });
      g.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 4, radiusExponent: 1, rings: 2, samples: 8 });
      g.blendIntensity = 0.8;
      // стъклото, воалът и сенките не участват в AO: иначе получават петна
      const vatr = g as unknown as { _overrideVisibility(): void; _visibilityCache: THREE.Object3D[] };
      if (typeof vatr._overrideVisibility === "function") {
        const staro = vatr._overrideVisibility.bind(g);
        vatr._overrideVisibility = () => {
          staro();
          this.scena.traverse((o) => {
            const m = (o as THREE.Mesh).material as THREE.Material | undefined;
            if (m && o.visible && (m.transparent || o.userData.bezAO)) {
              o.visible = false;
              vatr._visibilityCache.push(o);
            }
          });
        };
      }
      this.gtao = g;
      this.comp.addPass(g);
      this.acc = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
    }
    if (this.render) this.render.camera = k;
    if (this.gtao) this.gtao.camera = k;
    if (v.x !== this.W || v.y !== this.H) {
      this.W = v.x;
      this.H = v.y;
      this.comp.setSize(v.x, v.y);
      if (this.telefon) this.gtao?.setSize(v.x >> 1, v.y >> 1);
      this.acc?.setSize(v.x, v.y);
    }
  }

  private proba(k: THREE.PerspectiveCamera, i: number) {
    this.podgotvi(k);
    const { r, slance } = this;
    if (!this.comp || !this.acc || !this.gtao) return;
    const izm: number = k.userData.izm ?? 0;
    const asp = k.aspect;
    k.setViewOffset(this.W, this.H, halton(i + 1, 2) - 0.5, halton(i + 1, 3) - 0.5 + izm * this.H, this.W, this.H);
    k.aspect = asp;
    k.updateProjectionMatrix();
    this.shum(i);
    // слънцето е диск: краят на сянката омеква с разстоянието
    const p0 = slance.position.clone();
    const d = p0.clone().sub(slance.target.position);
    const L = d.length();
    d.normalize();
    const a = new THREE.Vector3(0, 1, 0).cross(d).normalize();
    const b = d.clone().cross(a);
    const rr = L * 0.016 * Math.sqrt(halton(i + 1, 5));
    const t = halton(i + 1, 7) * Math.PI * 2;
    slance.position.addScaledVector(a, rr * Math.cos(t)).addScaledVector(b, rr * Math.sin(t));
    r.shadowMap.needsUpdate = true;
    const sloeve = k.layers.mask;
    k.layers.set(0);
    const ton = r.toneMapping;
    r.toneMapping = THREE.NoToneMapping;
    this.comp.render(0);
    if (izm) k.setViewOffset(1000 * asp, 1000, 0, izm * 1000, 1000 * asp, 1000);
    else k.clearViewOffset();
    k.aspect = asp;
    k.updateProjectionMatrix();
    slance.position.copy(p0);
    const ac = r.autoClear;
    r.autoClear = false;
    this.mix.uniforms.t.value = this.comp.readBuffer.texture;
    this.mix.uniforms.w.value = 1 / (i + 1);
    r.setRenderTarget(this.acc);
    this.quad.material = this.mix;
    this.quad.render(r);
    r.setRenderTarget(null);
    r.toneMapping = ton;
    r.autoClear = ac;
    k.layers.mask = sloeve;
    if (i >= 5) this.sbor(k);
    r.shadowMap.needsUpdate = true;
  }

  // Натрупаното → екрана, после размерите отгоре.
  private sbor(k: THREE.PerspectiveCamera) {
    const { r, scena } = this;
    if (!this.acc) return;
    const ac = r.autoClear;
    r.autoClear = false;
    this.out.uniforms.t.value = this.acc.texture;
    this.out.uniforms.toneMappingExposure.value = r.toneMappingExposure;
    r.setRenderTarget(null);
    this.quad.material = this.out;
    this.quad.render(r);
    const sloeve = k.layers.mask;
    const fon = scena.background;
    scena.background = null;
    k.layers.set(SLOY_NADPISI);
    r.render(scena, k);
    k.layers.mask = sloeve;
    scena.background = fon;
    r.autoClear = ac;
  }

  // Шумът на GTAO се върти всеки кадър, иначе остава на точки.
  private shum(i: number) {
    const t = this.gtao?.gtaoNoiseTexture;
    if (!t) return;
    const d = t.image.data as Uint8Array;
    const k = d.length / 4;
    for (let j = 0; j < k; j++) {
      const a = 2 * Math.PI * (((j * 7 + 3) % k) / k + i * 0.61803398875);
      d[j * 4] = (Math.cos(a) * 0.5 + 0.5) * 255;
      d[j * 4 + 1] = (Math.sin(a) * 0.5 + 0.5) * 255;
    }
    t.needsUpdate = true;
  }

  osvobodi() {
    this.spri();
    this.gtao?.dispose();
    this.comp?.dispose();
    this.acc?.dispose();
    this.mix.dispose();
    this.out.dispose();
    this.quad.dispose();
  }
}
