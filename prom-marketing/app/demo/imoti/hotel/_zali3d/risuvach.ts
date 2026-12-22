/* Рисуването на кадъра: сцената → мека тъмнина в ъглите (GTAO) → лек ореол около
   лампите → тонално картографиране. Щом нищо не се движи, още няколко кадъра с
   изместване под един пиксел се усредняват: гладки ръбове и чисти сенки без цена
   при въртене. */

import * as THREE from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";

const VERT = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }`;

/** Прозрачните неща (стъкло, сноп, сенчест лист) не участват в тъмнината. */
class AO extends GTAOPass {
  private skriti: THREE.Object3D[] = [];
  _overrideVisibility() {
    this.scene.traverse((o) => {
      if (o.visible && o.userData.bezAO) {
        o.visible = false;
        this.skriti.push(o);
      }
    });
  }
  _restoreVisibility() {
    for (const o of this.skriti) o.visible = true;
    this.skriti.length = 0;
  }
}

/** Последователност на Холтън: равномерно разпръснати точки в пиксела. */
function halton(i: number, b: number) {
  let f = 1;
  let r = 0;
  for (let n = i; n > 0; n = Math.floor(n / b)) {
    f /= b;
    r += f * (n % b);
  }
  return r;
}

export class Risuvach {
  private scenaRT: THREE.WebGLRenderTarget;
  private sborRT: THREE.WebGLRenderTarget;
  private ao: AO;
  private slozhi: THREE.ShaderMaterial;
  private pokazhi: THREE.ShaderMaterial;
  private quad = new FullScreenQuad();
  private n = 0;
  private w = 2;
  private h = 2;
  private bavni = 0;
  /** колко кадъра се усредняват в покой */
  private pokoi: number;
  aoVinagi: boolean;

  constructor(
    private r: THREE.WebGLRenderer,
    private scena: THREE.Scene,
    private cam: THREE.PerspectiveCamera,
    private telefon: boolean,
  ) {
    this.pokoi = telefon ? 10 : 20;
    this.aoVinagi = !telefon;
    this.scenaRT = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    this.sborRT = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false });
    this.ao = new AO(scena, cam, 2, 2);
    this.ao.output = GTAOPass.OUTPUT.Off;
    this.ao.updateGtaoMaterial({ radius: 0.42, distanceExponent: 1.4, thickness: 0.6, scale: 1.25, samples: telefon ? 10 : 14, distanceFallOff: 1, screenSpaceRadius: false });
    this.ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, radiusExponent: 1.4, rings: 2, samples: 12 });
    const osn = { depthTest: false, depthWrite: false, vertexShader: VERT };
    this.slozhi = new THREE.ShaderMaterial({
      ...osn,
      transparent: true,
      blending: THREE.CustomBlending,
      blendSrc: THREE.SrcAlphaFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { tScena: { value: this.scenaRT.texture }, tAO: { value: null }, kAO: { value: 0 }, dyal: { value: 1 }, toneMappingExposure: { value: 1 } },
      fragmentShader: /* glsl */ `
        uniform sampler2D tScena; uniform sampler2D tAO; uniform float kAO; uniform float dyal;
        varying vec2 vUv;
        #include <tonemapping_pars_fragment>
        void main() {
          vec3 c = texture2D( tScena, vUv ).rgb;
          float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
          float a = mix( 1.0, texture2D( tAO, vUv ).r, kAO );
          c *= mix( a, 1.0, smoothstep( 0.9, 1.8, l ) );
          vec3 g = max( textureLod( tScena, vUv, 3.0 ).rgb - 0.9, 0.0 ) * 0.35
                 + max( textureLod( tScena, vUv, 4.5 ).rgb - 0.75, 0.0 ) * 0.35
                 + max( textureLod( tScena, vUv, 6.0 ).rgb - 0.6, 0.0 ) * 0.3;
          c += min( g, vec3( 1.2 ) ) * 0.16;
          // AgX пази нюансите; малко контраст отгоре, защото сам е плосък
          c = pow( max( AgXToneMapping( c ), 0.0 ), vec3( 1.32 ) );
          float s = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
          gl_FragColor = vec4( clamp( mix( vec3( s ), c, 1.12 ), 0.0, 1.0 ), dyal );
        }`,
    });
    this.pokazhi = new THREE.ShaderMaterial({
      ...osn,
      toneMapped: false,
      uniforms: { t: { value: this.sborRT.texture } },
      fragmentShader: /* glsl */ `
        uniform sampler2D t; varying vec2 vUv;
        float shum( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) ); }
        void main() {
          gl_FragColor = vec4( texture2D( t, vUv ).rgb, 1.0 );
          #include <colorspace_fragment>
          // под половин стъпка шум срещу ивиците по гладките стени
          gl_FragColor.rgb += ( shum( gl_FragCoord.xy ) - 0.5 ) / 255.0;
        }`,
    });
  }

  /** Шумът на тъмнината се завърта на всеки кадър, иначе усредняването пази точките. */
  private zavarti(i: number) {
    const t = this.ao.gtaoNoiseTexture;
    const d = t.image.data as Uint8Array;
    const k = d.length / 4;
    for (let j = 0; j < k; j++) {
      const a = 2 * Math.PI * (((j * 7 + 3) % k) / k + i * 0.61803398875);
      d[j * 4] = (Math.cos(a) * 0.5 + 0.5) * 255;
      d[j * 4 + 1] = (Math.sin(a) * 0.5 + 0.5) * 255;
    }
    t.needsUpdate = true;
  }

  razmer() {
    const v = this.r.getDrawingBufferSize(new THREE.Vector2());
    this.w = Math.max(2, v.x);
    this.h = Math.max(2, v.y);
    this.scenaRT.setSize(this.w, this.h);
    this.sborRT.setSize(this.w, this.h);
    const k = this.telefon ? 2 : 1;
    this.ao.setSize(Math.ceil(this.w / k), Math.ceil(this.h / k));
    this.n = 0;
  }

  /** Кадър в движение. */
  zhivo(ms: number) {
    this.n = 0;
    // бавно устройство: тъмнината остава само за покой
    if (this.aoVinagi && ms > 34 && ++this.bavni > 12) this.aoVinagi = false;
    this.stapka(this.aoVinagi ? 1 : 0, 1, false);
  }

  /** Още един кадър в покой; false = картината е готова. */
  spokoino() {
    if (this.n >= this.pokoi) return false;
    this.n++;
    // първият кадър в покой се слага над движещия се, после всички тежат поравно
    this.stapka(1, 1 / this.n, true);
    return this.n < this.pokoi;
  }

  private stapka(kAO: number, dyal: number, izmesti: boolean) {
    const { r, cam } = this;
    if (izmesti) this.zavarti(this.n);
    if (izmesti) cam.setViewOffset(this.w, this.h, halton(this.n, 2) - 0.5, halton(this.n, 3) - 0.5, this.w, this.h);
    r.setRenderTarget(this.scenaRT);
    r.render(this.scena, cam);
    if (kAO > 0) this.ao.render(r, this.scenaRT, this.scenaRT, 0, false);
    const u = this.slozhi.uniforms;
    u.tAO.value = this.ao.pdRenderTarget.texture;
    u.kAO.value = kAO * 0.9;
    u.dyal.value = dyal;
    u.toneMappingExposure.value = r.toneMappingExposure;
    const avto = r.autoClear;
    r.autoClear = false;
    this.quad.material = this.slozhi;
    r.setRenderTarget(this.sborRT);
    this.quad.render(r);
    this.quad.material = this.pokazhi;
    r.setRenderTarget(null);
    this.quad.render(r);
    r.autoClear = avto;
    if (izmesti) cam.clearViewOffset();
  }

  osvobodi() {
    this.scenaRT.dispose();
    this.sborRT.dispose();
    this.ao.dispose();
    this.slozhi.dispose();
    this.pokazhi.dispose();
    this.quad.dispose();
  }
}
