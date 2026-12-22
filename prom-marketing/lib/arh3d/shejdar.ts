// Добавката към стандартния материал: осветеността идва от светлинния обем
// (obem.ts), а отраженията се коригират спрямо кутията на стаята, така че
// подът, плочките и огледалото отразяват истинските стени и прозорци.

import * as THREE from "three";

export type ArhUniformi = {
  uObemC: { value: THREE.Data3DTexture | null };
  uObemP: { value: THREE.Data3DTexture | null };
  uObemMn: { value: THREE.Vector3 };
  uObemR: { value: THREE.Vector3 };
  uObemSila: { value: number };
  uOtr: { value: number }; // 1: средата е снимка на стаята, 0: студио
  uKutMn: { value: THREE.Vector3 };
  uKutMx: { value: THREE.Vector3 };
  uKutC: { value: THREE.Vector3 };
  uEtalon: { value: number };
  uVanN: { value: THREE.Vector3 }; // небето и земята извън обема
  uVanZ: { value: THREE.Vector3 };
  uOts: { value: number }; // колко пред повърхността се чете обемът, м
  uNdVan: { value: number }; // приглушаване на двора при разходка
};

function prazna(): THREE.Data3DTexture {
  const t = new THREE.Data3DTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, 1);
  t.needsUpdate = true;
  return t;
}

export function noviUniformi(): ArhUniformi {
  const p = prazna();
  return {
    uObemC: { value: p },
    uObemP: { value: p },
    uObemMn: { value: new THREE.Vector3() },
    uObemR: { value: new THREE.Vector3(1, 1, 1) },
    uObemSila: { value: 0 },
    uOtr: { value: 0 },
    uKutMn: { value: new THREE.Vector3(-50, -50, -50) },
    uKutMx: { value: new THREE.Vector3(50, 50, 50) },
    uKutC: { value: new THREE.Vector3() },
    uEtalon: { value: 3 },
    uVanN: { value: new THREE.Vector3(2, 2, 2) },
    uVanZ: { value: new THREE.Vector3(1, 1, 1) },
    uOts: { value: 0.11 },
    uNdVan: { value: 1 },
  };
}

// AgX е мек по замисъл: лек контраст и цвят, както при обработка на снимка.
export const GLSL_TON = /* glsl */ `
vec3 arhTon( in vec3 x ) {
	vec3 c = max( x, vec3( 0.0 ) );
	c = max( mix( vec3( dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ) ), c, 1.16 ), vec3( 0.0 ) );
	c = 0.42 * pow( c / 0.42, vec3( 1.22 ) );
	return c / ( 1.0 + max( vec3( 0.0 ), c - 0.8 ) * 0.6 );
}
`;

const GLSL_DEKL = /* glsl */ `
varying vec3 vArhP;
uniform highp sampler3D uObemC;
uniform highp sampler3D uObemP;
uniform vec3 uObemMn;
uniform vec3 uObemR;
uniform float uObemSila;
uniform float uOtr;
uniform vec3 uKutMn;
uniform vec3 uKutMx;
uniform vec3 uKutC;
uniform float uEtalon;
uniform float uProsvet;
uniform vec3 uVanN;
uniform vec3 uVanZ;
uniform float uNd;
uniform float uOts;
vec3 arhOsv( const in vec3 p, const in vec3 ng, const in vec3 n ) {
	vec3 q = clamp( ( p + ng * uOts - uObemMn ) / uObemR, 0.0, 1.0 );
	vec4 c4 = texture( uObemC, q );
	vec3 c = c4.rgb / max( 0.02, c4.a );
	vec3 d = texture( uObemP, q ).rgb;
	vec3 vatre = c * max( 0.12, 1.0 + dot( d, n ) );
	// извън решетката: просто небе отгоре и земя отдолу
	vec3 kr = max( uObemMn - p, p - uObemMn - uObemR );
	float van = max( smoothstep( -0.35, 0.0, max( kr.x, kr.z ) ), 1.0 - smoothstep( 0.02, 0.5, c4.a ) );
	return mix( vatre, mix( uVanZ, uVanN, 0.5 + 0.5 * n.y ), van );
}
${GLSL_TON}`;

const OTR_STARO = "vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );";
const OTR_NOVO = /* glsl */ `
			if ( uOtr > 0.5 ) {
				vec3 rI = 1.0 / ( reflectVec + vec3( 1e-5 ) );
				vec3 rA = ( uKutMx - vArhP ) * rI;
				vec3 rB = ( uKutMn - vArhP ) * rI;
				vec3 rM = max( rA, rB );
				float rT = max( 0.0, min( min( rM.x, rM.y ), rM.z ) );
				vec3 rP = vArhP + reflectVec * rT - uKutC;
				reflectVec = normalize( mix( rP, reflectVec, smoothstep( 0.55, 1.0, roughness ) ) );
			}
			${OTR_STARO}`;

// navan: материал от двора. През прозореца той се приглушава, както фотографът
// балансира стаята и гледката, иначе терасата изгаря до бяло.
export function zakachi(m: THREE.Material, u: ArhUniformi, prosvet = 0, navan = false) {
  if (m instanceof THREE.MeshBasicMaterial && m.toneMapped) {
    // небето и фонът: само същата тонова крива
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", `#include <common>\n${GLSL_TON}`)
        .replace("#include <tonemapping_fragment>", "#include <tonemapping_fragment>\n#if defined( TONE_MAPPING )\n\tgl_FragColor.rgb = arhTon( gl_FragColor.rgb );\n#endif");
    };
    m.customProgramCacheKey = () => "arh3d-fon";
    return;
  }
  if (!(m instanceof THREE.MeshStandardMaterial)) return;
  // сянката идва от предната страна на стените: без светли нишки в ъглите
  m.shadowSide = m.side === THREE.DoubleSide ? THREE.DoubleSide : THREE.FrontSide;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, { uProsvet: { value: prosvet }, uNd: navan ? u.uNdVan : { value: 1 } });
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vArhP;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvArhP = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\n${GLSL_DEKL}`)
      .replace(
        "#include <roughnessmap_fragment>",
        // грапавостта следва релефа: фугите и порите са по-матови от повърхността
        `#include <roughnessmap_fragment>
	#ifdef USE_BUMPMAP
		roughnessFactor = clamp( roughnessFactor + ( 0.52 - texture2D( bumpMap, vBumpMapUv ).g ) * 0.34, 0.08, 1.0 );
	#endif`,
      )
      .replace("#include <envmap_physical_pars_fragment>", THREE.ShaderChunk.envmap_physical_pars_fragment.replace(OTR_STARO, OTR_NOVO))
      .replace(
        "#include <lights_fragment_maps>",
        /* glsl */ `#include <lights_fragment_maps>
	{
		vec3 arhN = inverseTransformDirection( normal, viewMatrix );
		vec3 arhG = inverseTransformDirection( nonPerturbedNormal, viewMatrix );
		vec3 arhE = arhOsv( vArhP, arhG, arhN );
		if ( uProsvet > 0.0 ) arhE += uProsvet * arhOsv( vArhP, - arhG, - arhN );
		irradiance = mix( irradiance, vec3( 0.0 ), uObemSila );
		iblIrradiance = mix( iblIrradiance, arhE, uObemSila );
		float arhZ = clamp( dot( arhE, vec3( 0.3, 0.6, 0.1 ) ) / uEtalon, 0.0, 1.0 );
		radiance *= mix( 1.0, uOtr > 0.5 ? mix( 0.35, 1.0, sqrt( arhZ ) ) : arhZ, uObemSila );
	}`,
      )
      .replace(
        "#include <tonemapping_fragment>",
        /* glsl */ `gl_FragColor.rgb *= uNd;
	#include <tonemapping_fragment>
	#if defined( TONE_MAPPING )
		gl_FragColor.rgb = arhTon( gl_FragColor.rgb );
	#endif`,
      );
  };
  m.customProgramCacheKey = () => "arh3d-7";
  m.needsUpdate = true;
}
