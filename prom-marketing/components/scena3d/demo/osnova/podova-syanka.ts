/* Контактната сянка по пода, изпечена веднъж при зареждане: дълбочината се
   снима отдолу, размива се и ляга върху пода. Така мебелите „стъпват“ и на
   телефон, където AO в екранното пространство е скъпо. */
import * as THREE from "three";

export function podovaSyanka(r: THREE.WebGLRenderer, sc: THREE.Scene, telo: THREE.Object3D, kut: THREE.Box3) {
  const w = kut.max.x - kut.min.x, d = kut.max.z - kut.min.z, cx = (kut.max.x + kut.min.x) / 2, cz = (kut.max.z + kut.min.z) / 2;
  const px = 512, op = { type: THREE.UnsignedByteType };
  const A = new THREE.WebGLRenderTarget(px, px, op), B = new THREE.WebGLRenderTarget(px, px, op);
  const vis = Math.min(0.7, Math.max(w, d) * 0.09);
  const cam = new THREE.OrthographicCamera(-w / 2, w / 2, d / 2, -d / 2, 0, vis);
  cam.position.set(cx, 0.012, cz);
  cam.up.set(0, 0, 1);
  cam.lookAt(cx, 5, cz);
  const dyl = new THREE.MeshDepthMaterial({ depthTest: true, depthWrite: true, side: THREE.DoubleSide });
  dyl.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(/gl_FragColor = vec4\( vec3\( 1\.0 - fragCoordZ \), opacity \);/, "gl_FragColor = vec4( vec3( 0.0 ), ( 1.0 - fragCoordZ ) );");
  };
  const razm = new THREE.ShaderMaterial({
    uniforms: { t: { value: null }, p: { value: new THREE.Vector2() } }, depthTest: false,
    vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: "varying vec2 u;uniform sampler2D t;uniform vec2 p;void main(){float s=0.,k=0.;for(int i=-6;i<=6;i++){float g=exp(-float(i*i)/18.);s+=texture2D(t,u+p*float(i)).a*g;k+=g;}gl_FragColor=vec4(0.,0.,0.,s/k);}",
  });
  const kv = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), razm);
  const pasSc = new THREE.Scene();
  pasSc.add(kv);
  const pasCam = new THREE.Camera();

  const skriti: THREE.Object3D[] = [];
  telo.traverse((x) => { if (x instanceof THREE.Mesh && ["staklo", "svetlo", "voda"].includes(x.name) && x.visible) { x.visible = false; skriti.push(x); } });
  const pred = sc.overrideMaterial, tm = r.toneMapping;
  sc.overrideMaterial = dyl;
  r.toneMapping = THREE.NoToneMapping;
  r.shadowMap.autoUpdate = false;
  r.setRenderTarget(A);
  r.clear();
  r.render(sc, cam);
  sc.overrideMaterial = pred;
  for (const m of [2.6, 1.1]) {
    razm.uniforms.t.value = A.texture; razm.uniforms.p.value.set(m / px, 0); r.setRenderTarget(B); r.render(pasSc, pasCam);
    razm.uniforms.t.value = B.texture; razm.uniforms.p.value.set(0, m / px); r.setRenderTarget(A); r.render(pasSc, pasCam);
  }
  r.setRenderTarget(null);
  r.toneMapping = tm;
  r.shadowMap.autoUpdate = true;
  skriti.forEach((x) => { x.visible = true; });

  const mat = new THREE.MeshBasicMaterial({ map: A.texture, transparent: true, opacity: 0.62, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1 });
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
  pl.rotation.x = -Math.PI / 2;
  pl.scale.y = -1; // снимано отдолу: огледално по z
  mat.side = THREE.DoubleSide;
  pl.position.set(cx, 0.004, cz);
  pl.renderOrder = 1;
  sc.add(pl);
  dyl.dispose();
  razm.dispose();
  kv.geometry.dispose();
  B.dispose();
  return { dispose() { A.dispose(); mat.dispose(); pl.geometry.dispose(); } };
}
