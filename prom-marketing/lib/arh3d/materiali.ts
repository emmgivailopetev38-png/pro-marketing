// Материалите на общия слой: макетът навън и детайлите в стаите. Текстилът и
// картините взимат цветовете на избрания стил, затова се сменят с варианта.

import * as THREE from "three";
import { dyushemeTekstura, kartinaTekstura } from "./nebe";

export type Cvetove = { divan: string; vazglavnici: string; kilim: string; zavivka: string; zavesi: string; metal: string; darvo: string };

// Материалите извън къщата
export const NAVAN = new Set(["teren", "osnova", "osnovaRab", "cokal", "beton", "izt", "kamak", "deska", "deskaRab", "darvoVan", "platVan", "metalVan", "keramikaVan", "betonVan", "stvol", "zelenoVan", "koroni"]);

const st = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);

export class ArhMateriali {
  private m = new Map<string, THREE.Material>();
  private teksturi: THREE.Texture[] = [];
  private kluch = "";

  constructor() {
    const d = dyushemeTekstura();
    this.teksturi.push(d);
    const z = (id: string, m: THREE.Material) => this.m.set(id, m);
    // навън
    z("teren", st({ color: "#ffffff", roughness: 1 }));
    z("osnova", st({ color: "#c7bfae", roughness: 0.95 }));
    z("osnovaRab", st({ color: "#c9a77c", roughness: 0.62 }));
    z("cokal", st({ color: "#8d8980", roughness: 0.95 }));
    z("beton", st({ color: "#b9b5ad", roughness: 0.92 }));
    z("izt", st({ color: "#4b4844", roughness: 1 }));
    z("kamak", st({ color: "#bdb7ab", roughness: 0.9 }));
    z("deska", st({ color: "#ffffff", map: d, roughness: 0.72 }));
    z("deskaRab", st({ color: "#6e563f", roughness: 0.85 }));
    z("darvoVan", st({ color: "#a37e58", roughness: 0.7 }));
    z("platVan", st({ color: "#e5dfd2", roughness: 0.96 }));
    z("metalVan", st({ color: "#33342f", roughness: 0.5, metalness: 0.6 }));
    z("keramikaVan", st({ color: "#d9d2c5", roughness: 0.55 }));
    z("betonVan", st({ color: "#a5a198", roughness: 0.92 }));
    z("stvol", st({ color: "#8a7058", roughness: 0.9 }));
    z("zeleno", st({ color: "#6d8057", roughness: 0.92 }));
    z("zelenoVan", st({ color: "#6d8057", roughness: 0.92 }));
    z("koroni", st({ color: "#8a9a72", roughness: 1 }));
    // вътре
    z("gips", st({ color: "#f4f2ed", roughness: 0.85 }));
    z("klyuch", st({ color: "#f3f1ec", roughness: 0.42 }));
    z("radiator", st({ color: "#f1f0ec", roughness: 0.45 }));
    z("hrom", st({ color: "#c9ccce", roughness: 0.22, metalness: 1 }));
    z("metal", st({ color: "#2b2b2a", roughness: 0.42, metalness: 0.35 }));
    z("voal", st({ color: "#fbf8f1", roughness: 1, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false }));
    z("abazhur", st({ color: "#efe6d6", roughness: 0.95, side: THREE.DoubleSide, emissive: "#ffb870", emissiveIntensity: 0.35 }));
    z("difuzer", st({ color: "#fff3e0", roughness: 0.8, emissive: "#ffd9a6", emissiveIntensity: 1.6 }));
    z("led", st({ color: "#ffe6c4", roughness: 0.8, emissive: "#ffcf94", emissiveIntensity: 2.2 }));
    z("ramkaK", st({ color: "#2f2a26", roughness: 0.5 }));
    for (const i of [1, 2, 3]) z(`kartina${i}`, st({ color: "#ffffff", roughness: 0.55 }));
    z("odeyalo", st({ color: "#b7ab97", roughness: 0.98 }));
    z("kilim", st({ color: "#d9d0c0", roughness: 1 }));
    z("kerpa", st({ color: "#efe9de", roughness: 1 }));
    z("kniga1", st({ color: "#6d7a78", roughness: 0.8 }));
    z("kniga2", st({ color: "#c0a98a", roughness: 0.8 }));
    z("darvoDekor", st({ color: "#b98f62", roughness: 0.62 }));
    z("darvoTamno", st({ color: "#6b4a33", roughness: 0.6 }));
    z("keramikaD", st({ color: "#f1eee7", roughness: 0.32, side: THREE.DoubleSide }));
    z("chaynik", st({ color: "#2c2d2f", roughness: 0.32, metalness: 0.4 }));
    z("dozator", st({ color: "#4a3a2c", roughness: 0.28 }));
    z("podlozhka", st({ color: "#b7ab97", roughness: 0.98 }));
    z("limon", st({ color: "#d9b13a", roughness: 0.55 }));
    z("yabalka", st({ color: "#8f9f4d", roughness: 0.42 }));
  }

  vzemi(id: string): THREE.Material {
    const m = this.m.get(id);
    if (!m) throw new Error(`няма материал ${id}`);
    return m;
  }

  vsichki() {
    return this.m.entries();
  }

  std(id: string) {
    return this.vzemi(id) as THREE.MeshStandardMaterial;
  }

  // Цветовете на стила: текстил, метал, рамки, картини.
  stil(c: Cvetove): boolean {
    const k = JSON.stringify(c);
    if (k === this.kluch) return false;
    this.kluch = k;
    const smes = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), t);
    this.std("odeyalo").color.copy(smes(c.vazglavnici, "#8d8272", 0.22));
    this.std("podlozhka").color.copy(smes(c.kilim, "#6d5c48", 0.6));
    this.std("kilim").color.set(c.kilim);
    this.std("metal").color.set(c.metal);
    this.std("metal").metalness = new THREE.Color(c.metal).getHSL({ h: 0, s: 0, l: 0 }).l > 0.3 ? 0.9 : 0.3;
    this.std("voal").color.copy(smes(c.zavesi, "#ffffff", 0.5));
    this.std("ramkaK").color.set(c.metal);
    this.std("darvoDekor").color.copy(smes(c.darvo, "#a5774a", 0.4));
    const hex = (x: THREE.Color) => `#${x.getHexString()}`;
    [1, 2, 3].forEach((i) => {
      const m = this.std(`kartina${i}`);
      m.map?.dispose();
      const red = [hex(smes(c.vazglavnici, "#6b5a48", 0.15)), c.darvo, hex(smes(c.divan, "#4b4a45", 0.35))];
      m.map = kartinaTekstura([red[i % 3], red[(i + 1) % 3], red[(i + 2) % 3]], 40 + i * 7);
      m.needsUpdate = true;
    });
    return true;
  }

  osvobodi() {
    for (const m of this.m.values()) {
      if (m instanceof THREE.MeshStandardMaterial && m.map && !this.teksturi.includes(m.map)) m.map.dispose();
      m.dispose();
    }
    for (const t of this.teksturi) t.dispose();
    this.m.clear();
  }
}
