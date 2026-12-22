/* Огледалото на пода: сцената се рисува още веднъж отдолу нагоре в малка текстура
   с mipmap-и и полираният под я размива според грапавостта и ъгъла (Френел). */

import * as THREE from "three";

const HOR = new THREE.Vector3(0, 1, 0);

export class Ogledalo {
  readonly spusak: THREE.Mesh;
  readonly rt: THREE.WebGLRenderTarget;
  private kam = new THREE.PerspectiveCamera();
  private matr = new THREE.Matrix4();
  private otklyuchi = { value: 1 };
  private vatre = false;
  /** самият под (и по-далечното на телефон): не участва в собственото си отражение */
  readonly pod: THREE.Object3D[] = [];
  private ravnina = new THREE.Plane();
  private kl = new THREE.Vector4();
  private q = new THREE.Vector4();
  private razmer = new THREE.Vector2();

  /** y — височината на пода, mashtab — колко от размера на екрана, maxY — над тази височина не се рисува */
  constructor(
    private y: number,
    private mashtab: number,
    private maxY: number,
  ) {
    this.rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    // невидим предмет, който се рисува пръв и обновява отражението
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3));
    this.spusak = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    this.spusak.frustumCulled = false;
    this.spusak.renderOrder = -100;
    this.spusak.userData.bezAO = true;
    this.spusak.onBeforeRender = (r, s, c) => this.obnovi(r, s as THREE.Scene, c);
    g.addEventListener("dispose", () => this.rt.dispose());
  }

  private obnovi(r: THREE.WebGLRenderer, scena: THREE.Scene, c: THREE.Camera) {
    if (this.vatre || scena.overrideMaterial || !(c as THREE.PerspectiveCamera).isPerspectiveCamera) return;
    const cam = c as THREE.PerspectiveCamera;
    const e = cam.matrixWorld.elements;
    const vidimo = e[13] < this.maxY && e[13] > this.y;
    this.otklyuchi.value = vidimo ? 1 : 0;
    if (!vidimo) return;
    r.getDrawingBufferSize(this.razmer);
    const w = Math.max(32, Math.round(this.razmer.x * this.mashtab));
    const h = Math.max(32, Math.round(this.razmer.y * this.mashtab));
    if (this.rt.width !== w || this.rt.height !== h) this.rt.setSize(w, h);

    // огледалната камера спрямо равнината y
    const k = this.kam;
    const poz = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld);
    const rot = new THREE.Matrix4().extractRotation(cam.matrixWorld);
    const cel = new THREE.Vector3(0, 0, -1).applyMatrix4(rot).add(poz);
    k.position.set(poz.x, 2 * this.y - poz.y, poz.z);
    k.up.set(0, 1, 0).applyMatrix4(rot).reflect(HOR);
    k.lookAt(cel.x, 2 * this.y - cel.y, cel.z);
    k.near = cam.near;
    k.far = cam.far;
    k.updateMatrixWorld();
    k.projectionMatrix.copy(cam.projectionMatrix);
    this.matr.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
    this.matr.multiply(k.projectionMatrix).multiply(k.matrixWorldInverse);

    // наклонена близка равнина: под пода нищо не се рисува
    this.ravnina.setFromNormalAndCoplanarPoint(HOR, new THREE.Vector3(0, this.y, 0)).applyMatrix4(k.matrixWorldInverse);
    this.kl.set(this.ravnina.normal.x, this.ravnina.normal.y, this.ravnina.normal.z, this.ravnina.constant);
    const p = k.projectionMatrix;
    this.q.set((Math.sign(this.kl.x) + p.elements[8]) / p.elements[0], (Math.sign(this.kl.y) + p.elements[9]) / p.elements[5], -1, (1 + p.elements[10]) / p.elements[14]);
    this.kl.multiplyScalar(2 / this.kl.dot(this.q));
    p.elements[2] = this.kl.x;
    p.elements[6] = this.kl.y;
    p.elements[10] = this.kl.z + 1 - 0.002;
    p.elements[14] = this.kl.w;

    const st = r.getRenderTarget();
    const avto = r.shadowMap.autoUpdate;
    this.vatre = true;
    r.shadowMap.autoUpdate = false;
    const vizh = this.pod.map((x) => x.visible);
    for (const x of this.pod) x.visible = false;
    r.setRenderTarget(this.rt);
    r.state.buffers.depth.setMask(true);
    if (!r.autoClear) r.clear();
    r.render(scena, k);
    this.pod.forEach((x, i) => (x.visible = vizh[i]));
    r.shadowMap.autoUpdate = avto;
    r.setRenderTarget(st);
    this.vatre = false;
  }

  /** Прави материала полиран: sila 0…1, mat 0 (огледало)…6 (сатен). */
  polirai<M extends THREE.MeshStandardMaterial>(m: M, sila: number, mat: number): M {
    const staro = m.onBeforeCompile;
    const kluch = m.customProgramCacheKey();
    m.onBeforeCompile = (sh, r) => {
      staro?.call(m, sh, r);
      sh.uniforms.tOtr = { value: this.rt.texture };
      sh.uniforms.mOtr = { value: this.matr };
      sh.uniforms.kOtr = this.otklyuchi;
      sh.uniforms.sOtr = { value: new THREE.Vector2(sila, mat) };
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nuniform mat4 mOtr;\nvarying vec4 vOtr;")
        .replace("#include <project_vertex>", "#include <project_vertex>\nvOtr = mOtr * modelMatrix * vec4( transformed, 1.0 );");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform sampler2D tOtr;\nuniform float kOtr;\nuniform vec2 sOtr;\nvarying vec4 vOtr;")
        .replace(
          "#include <opaque_fragment>",
          /* glsl */ `
          {
            vec2 u = vOtr.xy / vOtr.w;
            float cosT = saturate( dot( normal, normalize( vViewPosition ) ) );
            float fr = 0.045 + 0.955 * pow( 1.0 - cosT, 5.0 );
            // отражението се разтяга нагоре-надолу като по истински лакиран под
            vec3 o = vec3( 0.0 );
            float t = 0.0;
            for ( int i = -3; i <= 3; i ++ ) {
              float w = exp( - float( i * i ) * 0.16 );
              o += min( textureLod( tOtr, u + vec2( 0.0, float( i ) * 0.0032 * sOtr.y ), sOtr.y ).rgb, vec3( 5.0 ) ) * w;
              t += w;
            }
            float gl = 1.0 - smoothstep( 0.55, 1.0, roughnessFactor );
            outgoingLight += o / t * fr * sOtr.x * gl * kOtr;
          }
          #include <opaque_fragment>`,
        );
    };
    m.customProgramCacheKey = () => `${kluch}|polirano`;
    return m;
  }
}
