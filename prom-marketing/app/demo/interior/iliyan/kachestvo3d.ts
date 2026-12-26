// Качеството на кадъра. Докато камерата мърда: един бърз кадър (на компютър
// с контактни сенки GTAO, на телефон направо към екрана). Спре ли: натрупване
// на N кадъра с трептене на камерата под пиксел (изглаждане) и на слънцето
// (мек ръб на сянката) + GTAO + съвсем леко сияние само около лампите. Така
// картината в покой е „рендерна“ на всяко устройство, а снимката я взима.

import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

export type Nivo = { telefon: boolean; probi: number; naKadar: number; aoVDvizhenie: boolean; aoMashtab: number; siyanie: boolean };

export const NIVA: { kompyutar: Nivo; telefon: Nivo } = {
  kompyutar: { telefon: false, probi: 32, naKadar: 2, aoVDvizhenie: true, aoMashtab: 1, siyanie: true },
  telefon: { telefon: true, probi: 12, naKadar: 1, aoVDvizhenie: false, aoMashtab: 0.5, siyanie: true },
};

// Последователността на Халтън: равномерно трептене без шарка.
function halton(i: number, b: number) {
  let f = 1;
  let r = 0;
  while (i > 0) {
    f /= b;
    r += f * (i % b);
    i = Math.floor(i / b);
  }
  return r;
}

type GtaoVatre = { _overrideVisibility: () => void; _restoreVisibility: () => void };

export class Kachestvo {
  n = 0; // колко проби са натрупани за текущата поза
  private composer: EffectComposer;
  private rp: RenderPass;
  private gtao: GTAOPass;
  private bloom: UnrealBloomPass | null = null;
  private out = new OutputPass();
  private akum: THREE.WebGLRenderTarget;
  private smes: FullScreenQuad;
  private smesMat: THREE.ShaderMaterial;
  private skriti: THREE.Object3D[] = [];
  private w = 1;
  private h = 1;

  constructor(
    private r: THREE.WebGLRenderer,
    private scena: THREE.Scene,
    kamera: THREE.PerspectiveCamera,
    readonly nivo: Nivo,
    // преди всяка проба: i-тата от n (мести слънцето за меката сянка)
    private predProba: (u: number, v: number, parva: boolean) => void,
  ) {
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: nivo.telefon ? 0 : 4 });
    this.composer = new EffectComposer(r, rt);
    this.composer.renderToScreen = false;
    this.rp = new RenderPass(scena, kamera);
    this.composer.addPass(this.rp);
    this.gtao = new GTAOPass(scena, kamera, 4, 4);
    this.gtao.updateGtaoMaterial({ radius: 0.36, distanceExponent: 1.4, thickness: 1.2, scale: 1.15, samples: nivo.telefon ? 8 : 16, screenSpaceRadius: false });
    this.gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: nivo.telefon ? 4 : 6, radiusExponent: 1, rings: 2, samples: nivo.telefon ? 8 : 16 });
    this.gtao.blendIntensity = 0.85;
    // стъклото, тюлът, сиянията и етикетите не засенчват
    const g = this.gtao as unknown as GtaoVatre;
    g._overrideVisibility = () => {
      this.scena.traverse((o) => {
        if (!o.visible) return;
        const m = (o as THREE.Mesh).material as THREE.Material | undefined;
        if ((o as THREE.Line).isLine || (o as THREE.Points).isPoints || (o as THREE.Sprite).isSprite || (m && (m.transparent || o.userData.bezAO))) {
          o.visible = false;
          this.skriti.push(o);
        }
      });
    };
    g._restoreVisibility = () => {
      for (const o of this.skriti) o.visible = true;
      this.skriti.length = 0;
    };
    this.composer.addPass(this.gtao);
    if (nivo.siyanie) {
      this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.14, 0.45, 3.2);
      this.composer.addPass(this.bloom);
    }
    this.out.renderToScreen = true;
    this.akum = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
    this.smesMat = new THREE.ShaderMaterial({
      uniforms: { t: { value: null }, a: { value: 1 } },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: "uniform sampler2D t; uniform float a; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(t, vUv).rgb, a); }",
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    this.smes = new FullScreenQuad(this.smesMat);
  }

  // w, h са в пиксели на платното (вече с DPR).
  razmer(w: number, h: number) {
    if (w === this.w && h === this.h) return;
    this.w = w;
    this.h = h;
    this.composer.setPixelRatio(1);
    this.composer.setSize(w, h);
    const k = this.nivo.aoMashtab;
    this.gtao.setSize(Math.max(2, Math.round(w * k)), Math.max(2, Math.round(h * k)));
    this.akum.setSize(w, h);
    this.n = 0;
  }

  nulirai() {
    this.n = 0;
  }

  get gotovo() {
    return this.n >= this.nivo.probi;
  }

  // Един бърз кадър, докато нещо мърда.
  dvizhenie(kamera: THREE.PerspectiveCamera) {
    this.n = 0;
    kamera.clearViewOffset();
    this.predProba(0, 0, true);
    if (!this.nivo.aoVDvizhenie) {
      this.r.setRenderTarget(null);
      this.r.render(this.scena, kamera);
      return;
    }
    this.kamera(kamera);
    if (this.bloom) this.bloom.enabled = false;
    this.composer.render();
    this.out.render(this.r, this.composer.writeBuffer, this.composer.readBuffer, 0, false);
  }

  // Добавя до `broi` проби към натрупаното и показва резултата.
  natrupai(kamera: THREE.PerspectiveCamera, broi: number) {
    this.kamera(kamera);
    if (this.bloom) this.bloom.enabled = true;
    const staroAuto = this.r.autoClear;
    for (let i = 0; i < broi && this.n < this.nivo.probi; i++) {
      const k = this.n + 1;
      kamera.setViewOffset(this.w, this.h, halton(k, 2) - 0.5, halton(k, 3) - 0.5, this.w, this.h);
      this.predProba(halton(k, 5), halton(k, 7), this.n === 0);
      this.zavartiShuma(k);
      this.composer.render();
      this.smesMat.uniforms.t.value = this.composer.readBuffer.texture;
      this.smesMat.uniforms.a.value = 1 / k;
      this.r.setRenderTarget(this.akum);
      this.r.autoClear = false;
      this.smes.render(this.r);
      this.r.autoClear = staroAuto;
      this.n = k;
    }
    kamera.clearViewOffset();
    this.out.render(this.r, this.composer.writeBuffer, this.akum, 0, false);
  }

  // Пълният кадър наведнъж (за снимките).
  cyal(kamera: THREE.PerspectiveCamera, probi = this.nivo.probi) {
    this.n = 0;
    const max = this.nivo.probi;
    (this.nivo as { probi: number }).probi = probi;
    this.natrupai(kamera, probi);
    (this.nivo as { probi: number }).probi = max;
  }

  // Шумът на GTAO е закован за екрана: без въртене натрупването го пази като точки по ръбовете.
  private zavartiShuma(i: number) {
    const g = this.gtao as unknown as { gtaoNoiseTexture: THREE.DataTexture; pdNoiseTexture: THREE.DataTexture };
    const d = g.gtaoNoiseTexture.image.data as Uint8Array;
    const k = d.length / 4;
    for (let j = 0; j < k; j++) {
      const a = 2 * Math.PI * (((j * 7 + 3) % k) / k + i * 0.61803398875);
      d[j * 4] = (Math.cos(a) * 0.5 + 0.5) * 255;
      d[j * 4 + 1] = (Math.sin(a) * 0.5 + 0.5) * 255;
    }
    g.gtaoNoiseTexture.needsUpdate = true;
    const q = g.pdNoiseTexture.image.data as Uint8Array;
    const o = q.slice();
    const s = ((g.pdNoiseTexture.image.width * 17 + 5) * 4) % q.length;
    q.set(o.subarray(s));
    q.set(o.subarray(0, s), q.length - s);
    g.pdNoiseTexture.needsUpdate = true;
  }

  private kamera(k: THREE.PerspectiveCamera) {
    this.rp.camera = k;
    this.gtao.camera = k;
  }

  osvobodi() {
    this.composer.dispose();
    this.gtao.dispose();
    this.bloom?.dispose();
    this.out.dispose();
    this.akum.dispose();
    this.smes.dispose();
    this.smesMat.dispose();
  }
}
