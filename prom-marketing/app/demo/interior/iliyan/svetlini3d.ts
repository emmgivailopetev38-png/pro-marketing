// Светлината като при фотограф: ниско следобедно слънце от югозапад през
// прозорците (със сянка, която в покой омеква) + небесно запълване + топлите
// вътрешни източници (LED корниз, пендели, аплици, плафони, огънят). Вътрешните
// са „пул“ от няколко точкови светлини, които се местят при най-близките до
// камерата източници: броят им не се сменя, затова шейдърите не се компилират
// наново и телефонът не се задъхва.

import * as THREE from "three";

export type Iztochnik = { x: number; y: number; z: number; sila: number; cvyat?: string; obhvat?: number };

const TOPLO = "#ffcf9a";
const KAM_SLANCE = new THREE.Vector3(-0.42, 0.56, 0.72).normalize();
const CENTAR = new THREE.Vector3(4.3, 0, 5.2);

export class Svetlini {
  slance: THREE.DirectionalLight;
  private nebe: THREE.HemisphereLight;
  private pul: THREE.PointLight[] = [];
  private izt: Iztochnik[] = [];
  private posl = new THREE.Vector3(1e9, 0, 0);
  private poslOtgore: boolean | null = null;
  private u = new THREE.Vector3();
  private v = new THREE.Vector3();

  constructor(
    private scena: THREE.Scene,
    telefon: boolean,
  ) {
    this.nebe = new THREE.HemisphereLight("#f4f1ea", "#b9a88f", 0.4);
    scena.add(this.nebe);
    const sl = new THREE.DirectionalLight("#ffe9cc", 3.1);
    sl.castShadow = true;
    const m = telefon ? 1024 : 2048;
    sl.shadow.mapSize.set(m, m);
    const sc = sl.shadow.camera;
    sc.left = -8.5;
    sc.right = 8.5;
    sc.top = 9;
    sc.bottom = -9;
    sc.near = 1;
    sc.far = 44;
    sl.shadow.bias = -0.0003;
    sl.shadow.normalBias = 0.02;
    sl.shadow.radius = telefon ? 2.5 : 2;
    sl.target.position.copy(CENTAR);
    scena.add(sl, sl.target);
    this.slance = sl;
    this.u.crossVectors(KAM_SLANCE, new THREE.Vector3(0, 1, 0)).normalize();
    this.v.crossVectors(KAM_SLANCE, this.u).normalize();
    this.trepni(0.5, 0.5);
    const n = telefon ? 5 : 8;
    for (let i = 0; i < n; i++) {
      const p = new THREE.PointLight(TOPLO, 0, 5.5, 1.7);
      this.pul.push(p);
      scena.add(p);
    }
  }

  // Трептене на слънцето в малък диск: натрупано, дава мек ръб на сянката.
  trepni(a: number, b: number) {
    const rad = 0.022 * Math.sqrt(a);
    const ug = b * Math.PI * 2;
    const d = KAM_SLANCE.clone()
      .addScaledVector(this.u, Math.cos(ug) * rad)
      .addScaledVector(this.v, Math.sin(ug) * rad)
      .normalize();
    this.slance.position.copy(CENTAR).addScaledVector(d, 22);
  }

  zadaiIztochnici(l: Iztochnik[]) {
    this.izt = l;
    this.posl.set(1e9, 0, 0);
  }

  // Вътре (с таван) небето е по-слабо: светят слънцето през прозорците и лампите.
  rezhim(vatre: boolean) {
    this.nebe.intensity = vatre ? 0.16 : 0.5;
    this.scena.environmentIntensity = vatre ? 0.3 : 0.5;
    this.slance.intensity = vatre ? 4.6 : 2.9;
  }

  // Мести пула при най-близките източници. Връща true, ако нещо се е сменило.
  podredi(kam: THREE.Vector3, otgore: boolean): boolean {
    if (this.poslOtgore === otgore && kam.distanceToSquared(this.posl) < 0.36) return false;
    this.posl.copy(kam);
    this.poslOtgore = otgore;
    const t = otgore ? CENTAR : kam;
    const red = this.izt
      .map((s) => ({ s, d: otgore ? -s.sila : (s.x - t.x) ** 2 + (s.z - t.z) ** 2 - s.sila * 0.6 }))
      .sort((a, b) => a.d - b.d);
    this.pul.forEach((p, i) => {
      const e = red[i]?.s;
      if (!e) {
        p.intensity = 0;
        return;
      }
      p.position.set(e.x, e.y, e.z);
      p.color.set(e.cvyat ?? TOPLO);
      p.intensity = e.sila * (otgore ? 0.45 : 0.62);
      p.distance = e.obhvat ?? 5.5;
    });
    return true;
  }
}
