/* Рисуването. При движение: един бърз кадър с MSAA. В покой: 24–64 кадъра с трептяща камера и
   светлина, които се осредняват в плаваща точка — меки сенки, истинско затъмняване под мебелите
   и гладки ръбове. Светлината на тавана се взима като полукълбо: всеки кадър е една посока от него,
   затова средното в покой е равно на полукълбото при движение и картината не „прескача“.
   Контактните сенки по пода се изпичат веднъж на подредба и важат и при движение. */

import * as THREE from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";

export interface Svetlina {
  /** силата на тавана върху пода */
  tavan: number;
  cvyat: string;
  /** отразеното нагоре към тавана */
  otdolu: string;
  /** дневната светлина: посока към източника, сила, цвят, дял от кадрите */
  den: { p: [number, number, number]; sila: number; cvyat: string; dyal: number };
  sreda: number;
  ekspozicia: number;
}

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

const VS = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }";
const pas = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, p: THREE.ShaderMaterialParameters = {}) =>
  new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...p });

export class Risuvach {
  readonly svetlini = new THREE.Group();
  private kl = new THREE.DirectionalLight("#fff", 0);
  private den = new THREE.DirectionalLight("#fff", 0);
  private kupol = new THREE.HemisphereLight("#fff", "#000", 1);
  private sv: Svetlina | null = null;
  private cvTavan = new THREE.Color();
  private rtD: THREE.WebGLRenderTarget;
  private rtP: THREE.WebGLRenderTarget;
  private rtA: THREE.WebGLRenderTarget;
  private rtB: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget];
  private rtMalko = new THREE.WebGLRenderTarget(1, 1);
  private rtPod: THREE.WebGLRenderTarget;
  private env: THREE.WebGLRenderTarget | null = null;
  private quad = new FullScreenQuad();
  private mSmes = pas("uniform sampler2D t; uniform float w; varying vec2 vUv; void main(){ gl_FragColor = vec4(min(texture2D(t, vUv).rgb, vec3(9.)), w); }", { t: { value: null }, w: { value: 1 } }, {
    transparent: true,
    blending: THREE.CustomBlending,
    blendSrc: THREE.SrcAlphaFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  private mRazmaz = pas(
    `uniform sampler2D t; uniform vec2 st; uniform float prag; varying vec2 vUv;
     void main(){ vec3 s = vec3(0.); float w = 0.;
       for (int i = -6; i <= 6; i++) { float k = exp(-float(i*i) / 14.); vec3 c = min(texture2D(t, vUv + st * float(i)).rgb, vec3(9.)); s += max(c - prag, 0.) * k; w += k; }
       gl_FragColor = vec4(s / w, 1.); }`,
    { t: { value: null }, st: { value: new THREE.Vector2() }, prag: { value: 0 } },
  );
  private mKraj = pas(
    `uniform sampler2D a; uniform sampler2D b; uniform sampler2D g; uniform float k; varying vec2 vUv;
     #include <tonemapping_pars_fragment>
     float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
     void main(){
       vec3 c = mix(texture2D(a, vUv).rgb, texture2D(b, vUv).rgb, k) + texture2D(g, vUv).rgb * .10;
       c = AgXToneMapping(c * vec3(.965, 1., 1.035));
       c = pow(max(c, 0.), vec3(1.3));
       float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, 1.);
       c = mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c));
       c += (h(gl_FragCoord.xy) - .5) * .011;
       gl_FragColor = vec4(c, 1.); }`,
    { a: { value: null }, b: { value: null }, g: { value: null }, k: { value: 0 }, toneMappingExposure: { value: 1 } },
  );
  /** подът, който се изпича: само той се вижда, сенките идват от голямата сцена */
  private podScena = new THREE.Scene();
  private podKam = new THREE.OrthographicCamera();
  private podSv = new THREE.DirectionalLight("#fff", 1);
  private podMesh: THREE.Mesh;
  private podove: THREE.MeshStandardMaterial[] = [];
  private pecheno = -1;
  readonly nPod: number;
  readonly nProbi: number;
  private n = 0;
  private W = 1;
  private H = 1;
  /** мащаб на бързия кадър (намалява се на слаби устройства) */
  private mashtab = 1;
  private cel = new THREE.Vector3();

  constructor(
    private r: THREE.WebGLRenderer,
    private scena: THREE.Scene,
    private cam: THREE.PerspectiveCamera,
    private telefon: boolean,
  ) {
    r.toneMapping = THREE.NoToneMapping;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.shadowMap.autoUpdate = false;
    const hf = { type: THREE.HalfFloatType } as const;
    this.rtD = new THREE.WebGLRenderTarget(1, 1, { ...hf, samples: 4 });
    this.rtP = new THREE.WebGLRenderTarget(1, 1, hf);
    this.rtA = new THREE.WebGLRenderTarget(1, 1, { ...hf, depthBuffer: false });
    this.rtB = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, { ...hf, depthBuffer: false })) as [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget];
    this.rtPod = new THREE.WebGLRenderTarget(1, 1, { ...hf, depthBuffer: false, generateMipmaps: false });
    this.rtPod.texture.channel = 1;
    this.nPod = telefon ? 20 : 40;
    this.nProbi = telefon ? 24 : 64;
    const s = this.kl.shadow;
    this.kl.castShadow = true;
    s.mapSize.setScalar(telefon ? 1024 : 2048);
    s.radius = 1.5;
    s.bias = -0.0006;
    s.normalBias = 0.012;
    this.svetlini.add(this.kl, this.kl.target, this.den, this.den.target, this.kupol);
    this.podSv.castShadow = true;
    this.podSv.shadow = s;
    this.podMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: "#fff", blending: THREE.AdditiveBlending, transparent: true, depthTest: false, depthWrite: false }));
    this.podMesh.receiveShadow = true;
    this.podScena.add(this.podMesh, this.podSv, this.podSv.target);
  }

  zadaiZala(o: { cx: number; sh: number; d: number }, sv: Svetlina, podove: THREE.MeshStandardMaterial[]) {
    this.sv = sv;
    this.cvTavan.set(sv.cvyat);
    this.cel.set(o.cx, 0.7, o.d / 2);
    for (const l of [this.kl, this.den, this.podSv]) l.target.position.copy(this.cel);
    const R = Math.hypot(o.sh, o.d) / 2 + 0.6;
    const c = this.kl.shadow.camera;
    c.left = c.bottom = -R;
    c.right = c.top = R;
    c.near = 1;
    c.far = 32;
    c.updateProjectionMatrix();
    this.den.position.copy(this.cel).addScaledVector(new THREE.Vector3(...sv.den.p).normalize(), 12);
    this.den.color.set(sv.den.cvyat);
    this.kupol.groundColor.set(sv.otdolu);
    this.scena.environmentIntensity = sv.sreda;
    this.mKraj.uniforms.toneMappingExposure.value = sv.ekspozicia;
    // подът
    const w = this.telefon ? 384 : 640;
    this.rtPod.setSize(w, Math.round((w * o.d) / o.sh));
    this.podMesh.scale.set(o.sh, 1, o.d);
    this.podMesh.position.set(o.cx, 0, o.d / 2);
    const p = this.podKam;
    p.left = -o.sh / 2;
    p.right = o.sh / 2;
    p.top = o.d / 2;
    p.bottom = -o.d / 2;
    p.near = 0.1;
    p.far = 2;
    p.position.set(o.cx, 1, o.d / 2);
    p.up.set(0, 0, -1);
    p.lookAt(o.cx, 0, o.d / 2);
    p.updateProjectionMatrix();
    this.r.shadowMap.needsUpdate = true;
    this.podove = podove;
    for (const m of podove) {
      m.aoMap = this.rtPod.texture;
      m.aoMapIntensity = 0;
    }
    this.osnovna();
  }

  /** Светлината при движение: полукълбо от тавана + дневната посока, без сенки. */
  private osnovna() {
    const s = this.sv;
    if (!s) return;
    this.kl.intensity = 0;
    this.kupol.color.copy(this.cvTavan);
    this.kupol.intensity = s.tavan;
    this.den.intensity = s.den.sila;
  }

  /** Една проба от светлината; samoTavan — за изпичането на пода. Връща y на посоката. */
  private proba(i: number, samoTavan: boolean) {
    const s = this.sv!;
    const v = halton(i + 1, 3);
    const u = halton(i + 1, 2);
    const naKolko = Math.round(1 / s.den.dyal);
    const dnevna = !samoTavan && s.den.sila > 0 && i % naKolko === naKolko - 1;
    const p = this.kl.position;
    let y = 1;
    if (dnevna) {
      p.set(...s.den.p).normalize();
      p.x += (u - 0.5) * 0.35;
      p.y += (halton(i + 1, 5) - 0.5) * 0.7;
      p.z += (v - 0.5) * 1.5;
      p.normalize();
      this.kl.color.set(s.den.cvyat);
      this.kl.intensity = s.den.sila / s.den.dyal;
    } else {
      // косинусово разпределение: подът получава еднакво от всяка посока
      const rr = Math.sqrt(u) * 0.985;
      y = Math.sqrt(1 - rr * rr);
      p.set(rr * Math.cos(v * 6.2832), y, rr * Math.sin(v * 6.2832));
      this.kl.color.copy(this.cvTavan);
      this.kl.intensity = s.tavan / y / (s.den.sila > 0 && !samoTavan ? 1 - s.den.dyal : 1);
    }
    p.multiplyScalar(15).add(this.cel);
    this.r.shadowMap.needsUpdate = true;
    return y;
  }

  // ───────── контактните сенки по пода ─────────

  /** Подредбата се смени: старите сенки изчезват, новите се изпичат след анимацията. */
  novPod() {
    this.pecheno = 0;
    for (const m of this.podove) m.aoMapIntensity = 0;
  }

  /** Изпича няколко проби; true — има още работа (или сенките още се появяват). */
  pechi(dt: number): boolean {
    if (this.pecheno < 0) return false;
    if (this.pecheno >= this.nPod) {
      const k = Math.min(1, this.podove[0].aoMapIntensity + dt / 0.2);
      for (const m of this.podove) m.aoMapIntensity = k;
      if (k >= 1) this.pecheno = -1;
      return true;
    }
    const { r } = this;
    const ac = r.autoClear;
    if (this.pecheno === 0) {
      r.setRenderTarget(this.rtPod);
      r.setClearColor(0, 1);
      r.clear();
    }
    const ziv = this.cam.far;
    for (let j = 0; j < (this.telefon ? 4 : 10) && this.pecheno < this.nPod; j++, this.pecheno++) {
      const y = this.proba(this.pecheno, true);
      // рисуваме сцената в 1 пиксел само заради картата на сенките
      this.cam.far = this.cam.near + 0.01;
      this.cam.updateProjectionMatrix();
      r.setRenderTarget(this.rtMalko);
      r.render(this.scena, this.cam);
      this.podSv.position.copy(this.kl.position);
      this.podSv.intensity = Math.PI / y / this.nPod;
      r.autoClear = false;
      r.setRenderTarget(this.rtPod);
      r.render(this.podScena, this.podKam);
      r.autoClear = ac;
    }
    this.cam.far = ziv;
    this.cam.updateProjectionMatrix();
    r.setRenderTarget(null);
    this.osnovna();
    return true;
  }

  // ───────── отраженията и отскокът от самата зала ─────────

  /** Снима залата в куб (два отскока) и я слага за среда. */
  sreda(x: number, y: number, z: number) {
    const rt = new THREE.WebGLCubeRenderTarget(this.telefon ? 128 : 256, { type: THREE.HalfFloatType });
    const kub = new THREE.CubeCamera(0.1, 60, rt);
    kub.position.set(x, y, z);
    const pm = new THREE.PMREMGenerator(this.r);
    this.osnovna();
    this.scena.environment = null;
    for (let i = 0; i < 2; i++) {
      kub.update(this.r, this.scena);
      const n = pm.fromCubemap(rt.texture);
      this.env?.dispose();
      this.env = n;
      this.scena.environment = n.texture;
    }
    pm.dispose();
    rt.dispose();
  }

  // ───────── кадрите ─────────

  razmer(w: number, h: number) {
    this.W = w;
    this.H = h;
    this.rtD.setSize(Math.round(w * this.mashtab), Math.round(h * this.mashtab));
    this.rtP.setSize(w, h);
    this.rtA.setSize(w, h);
    for (const b of this.rtB) b.setSize(Math.max(1, w >> 2), Math.max(1, h >> 2));
    this.n = 0;
  }

  /** По-лек бърз кадър, ако устройството не смогва. Връща false, ако вече е най-лекият. */
  polek() {
    if (this.mashtab <= 0.6) return false;
    this.mashtab -= 0.2;
    this.razmer(this.W, this.H);
    return true;
  }

  private pokazhi(a: THREE.Texture, b: THREE.Texture, k: number) {
    const { r, quad, mRazmaz: m, rtB } = this;
    quad.material = m;
    m.uniforms.t.value = k >= 0.5 ? b : a;
    m.uniforms.prag.value = 2.6;
    m.uniforms.st.value.set(5 / this.W, 0);
    r.setRenderTarget(rtB[0]);
    quad.render(r);
    m.uniforms.t.value = rtB[0].texture;
    m.uniforms.prag.value = 0;
    m.uniforms.st.value.set(0, 5 / this.H);
    r.setRenderTarget(rtB[1]);
    quad.render(r);
    const u = this.mKraj.uniforms;
    u.a.value = a;
    u.b.value = b;
    u.g.value = rtB[1].texture;
    u.k.value = k;
    quad.material = this.mKraj;
    r.setRenderTarget(null);
    quad.render(r);
  }

  /** Бързият кадър. */
  dvizhenie() {
    this.n = 0;
    this.osnovna();
    this.r.setRenderTarget(this.rtD);
    this.r.render(this.scena, this.cam);
    this.pokazhi(this.rtD.texture, this.rtD.texture, 0);
  }

  /** Още няколко кадъра в натрупването; false — картината е готова. */
  pokoy(broi: number): boolean {
    if (this.n >= this.nProbi) return false;
    const { r, cam } = this;
    for (let j = 0; j < broi && this.n < this.nProbi; j++) {
      const i = this.n++;
      this.den.intensity = 0;
      this.kupol.color.setScalar(0);
      this.kupol.intensity = this.sv!.tavan;
      this.proba(i, false);
      cam.setViewOffset(this.W, this.H, halton(i + 1, 5) - 0.5, halton(i + 1, 7) - 0.5, this.W, this.H);
      r.setRenderTarget(this.rtP);
      r.render(this.scena, cam);
      cam.clearViewOffset();
      const ac = r.autoClear;
      r.autoClear = false;
      this.mSmes.uniforms.t.value = this.rtP.texture;
      this.mSmes.uniforms.w.value = 1 / (i + 1);
      this.quad.material = this.mSmes;
      r.setRenderTarget(this.rtA);
      this.quad.render(r);
      r.autoClear = ac;
    }
    const k = Math.min(1, Math.max(0, (this.n / this.nProbi - 0.2) / 0.4));
    if (k > 0) this.pokazhi(this.rtD.texture, this.rtA.texture, k * k * (3 - 2 * k));
    this.osnovna();
    return this.n < this.nProbi;
  }

  osvobodi() {
    for (const t of [this.rtD, this.rtP, this.rtA, ...this.rtB, this.rtMalko, this.rtPod]) t.dispose();
    this.env?.dispose();
    this.kl.shadow.map?.dispose();
    this.podMesh.geometry.dispose();
    (this.podMesh.material as THREE.Material).dispose();
    for (const m of [this.mSmes, this.mRazmaz, this.mKraj]) m.dispose();
    this.quad.dispose();
  }
}
