import type * as THREE from "three";
import type { Lampa, Pravo } from "./tipove";

export type Mrezha = { geo: THREE.BufferGeometry; cvyat: [number, number, number]; plat: number };

export type ObemVhod = {
  zona: Pravo; // вътрешността и малко около нея
  H: number; // височината до тавана
  zatvoren: boolean; // има ли таван
  mrezhi: Mrezha[];
  // цветът на пода в дадена точка и дали тя е вътре в къщата
  podNa: (x: number, z: number) => { cvyat: [number, number, number]; vatre: boolean; stena?: boolean };
  tavan: [number, number, number];
  slance: THREE.Vector3; // посоката към слънцето
  slanceSila: number;
  slanceCvyat: [number, number, number];
  nebe: [number, number, number]; // сила на небето в зенита
  teren: [number, number, number];
  lampi: Lampa[];
  lampaCvyat: [number, number, number];
  lachi: number;
  barzo?: boolean; // първата сметка: зад завесата „Строя…“ може да заема повече от кадъра
};

export type ObemRezultat = {
  cvyat: THREE.Data3DTexture;
  posoka: THREE.Data3DTexture;
  mn: THREE.Vector3;
  razmer: THREE.Vector3;
};

// Размерите на решетката и стъпките за съсед по всяка ос.
export type Reshetka = {
  nx: number;
  ny: number;
  nz: number;
  SY: number;
  SZ: number;
  a: number; // страната на клетката, м
  X0: number;
  Z0: number;
  vatreE: Uint8Array; // 0 двор, 1 стая, 2 стена
};
