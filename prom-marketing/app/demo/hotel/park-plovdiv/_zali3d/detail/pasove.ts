/* Трите екранни паса: смесване в натрупването, размазване за сиянието, крайният тон (AgX). */

import * as THREE from "three";

const VS = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }";
const pas = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, p: THREE.ShaderMaterialParameters = {}) =>
  new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...p });

export const pasSmes = () =>
  pas("uniform sampler2D t; uniform float w; varying vec2 vUv; void main(){ gl_FragColor = vec4(min(texture2D(t, vUv).rgb, vec3(9.)), w); }", { t: { value: null }, w: { value: 1 } }, {
    transparent: true,
    blending: THREE.CustomBlending,
    blendSrc: THREE.SrcAlphaFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });

export const pasRazmaz = () =>
  pas(
    `uniform sampler2D t; uniform vec2 st; uniform float prag; varying vec2 vUv;
     void main(){ vec3 s = vec3(0.); float w = 0.;
       for (int i = -6; i <= 6; i++) { float k = exp(-float(i*i) / 14.); vec3 c = min(texture2D(t, vUv + st * float(i)).rgb, vec3(9.)); s += max(c - prag, 0.) * k; w += k; }
       gl_FragColor = vec4(s / w, 1.); }`,
    { t: { value: null }, st: { value: new THREE.Vector2() }, prag: { value: 0 } },
  );

export const pasKraj = () =>
  pas(
    `uniform sampler2D a; uniform sampler2D b; uniform sampler2D g; uniform float k; varying vec2 vUv;
     #include <tonemapping_pars_fragment>
     float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
     void main(){
       vec3 c = mix(texture2D(a, vUv).rgb, texture2D(b, vUv).rgb, k) + texture2D(g, vUv).rgb * .10;
       c = AgXToneMapping(c * vec3(.965, 1., 1.035));
       c = pow(max(c, 0.), vec3(1.42));
       float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, 1.05);
       c = mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c));
       c += (h(gl_FragCoord.xy) - .5) * .011;
       gl_FragColor = vec4(c, 1.); }`,
    { a: { value: null }, b: { value: null }, g: { value: null }, k: { value: 0 }, toneMappingExposure: { value: 1 } },
  );
