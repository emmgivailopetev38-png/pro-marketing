/* Стъклената стена на голямата зала: почти прозрачна, с точното отражение на LED линиите по тавана.
   Отразеният лъч се пресича с тавана в самия шейдър — без второ рисуване на залата. */

import * as THREE from "three";
import { VIS } from "./chasti";
import { LED } from "./golyamaMerki";

export function stenaStaklo() {
  const m = new THREE.MeshStandardMaterial({ color: "#8fa399", roughness: 0.05, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vSv;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvSv = (modelMatrix * vec4(position, 1.)).xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vSv;").replace(
      "#include <opaque_fragment>",
      `vec3 pg = normalize(vSv - cameraPosition);
       float fr = .045 + .955 * pow(1. - abs(pg.x), 5.);
       vec3 ot = vec3(-pg.x, pg.yz);
       float led = 0.;
       if (ot.y > .01 && pg.x > 0.) {
         vec3 q = vSv + ot * ((${VIS.toFixed(2)} - vSv.y) / ot.y);
         float dz = abs(mod(q.z - ${LED.z0.toFixed(3)} + ${(LED.st / 2).toFixed(4)}, ${LED.st.toFixed(3)}) - ${(LED.st / 2).toFixed(4)});
         float dx = min(abs(q.x - ${LED.x[0].toFixed(3)}), abs(q.x - ${LED.x[1].toFixed(3)}));
         float mz = fwidth(q.z) + .004, mx = fwidth(q.x) + .004;
         led = (1. - smoothstep(.031 - mz, .031 + mz, dz)) * (1. - smoothstep(${LED.pol.toFixed(3)} - mx, ${LED.pol.toFixed(3)} + mx, dx));
         led *= step(${(LED.z0 - 0.5).toFixed(3)}, q.z) * step(q.z, ${LED.z1.toFixed(3)});
       }
       outgoingLight = reflectedLight.directSpecular + reflectedLight.indirectSpecular + diffuseColor.rgb * .04 + vec3(5., 4.7, 4.3) * led * fr * 2.2;
       diffuseColor.a = clamp(.06 + fr * .75 + led * fr * 2., 0., .85);
       outgoingLight /= max(diffuseColor.a, .05);
       #include <opaque_fragment>`,
    );
  };
  m.customProgramCacheKey = () => "stakloStena";
  return m;
}
