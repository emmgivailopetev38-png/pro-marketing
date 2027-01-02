/* Строежът на залата на части: по една стъпка на кадър, после шейдърите се компилират в другите
   нишки на видеокартата, и чак тогава залата влиза в сцената. През това време под платното стои
   готовата картинка на залата, а страницата остава отзивчива. */

import * as THREE from "three";
import type { ZalaKey } from "../tipove";
import type { Risuvach } from "./risuvach";
import { Zalata } from "./zalata";

export class Stroezh {
  private z: Zalata;
  private stapki: Generator<void, void>;
  private shaderi: Set<THREE.Material> | null = null;

  constructor(
    readonly key: ZalaKey,
    private r: THREE.WebGLRenderer,
    telefon: boolean,
    namaleno: boolean,
  ) {
    this.z = new Zalata(key, { fino: !telefon }, namaleno, Math.min(telefon ? 4 : 8, r.capabilities.getMaxAnisotropy()));
    this.stapki = this.z.stroi();
  }

  /** Една част от работата; връща залата, когато е готова за рисуване. */
  stapka(scena: THREE.Scene, ris: Risuvach, parva: boolean): Zalata | null {
    const { z } = this;
    if (!this.shaderi) {
      if (!this.stapki.next().done) return null;
      scena.add(z.koren);
      z.koren.visible = parva;
      this.shaderi = ris.podgotviShaderi(z.koren, z.podove);
      return null;
    }
    // питането не блокира нишката
    for (const m of this.shaderi) {
      const p = (this.r.properties.get(m) as { currentProgram?: { isReady(): boolean } }).currentProgram;
      if (!p || p.isReady()) this.shaderi.delete(m);
    }
    if (this.shaderi.size) return null;
    z.koren.visible = true;
    return z;
  }

  osvobodi() {
    this.z.koren.removeFromParent();
    this.z.osvobodi();
  }
}

/** Платното: класът, фокусът и описанието за екранните четци. */
export function platnoZa(r: THREE.WebGLRenderer, holder: HTMLElement, klas: string) {
  const c = r.domElement;
  c.className = klas;
  c.style.touchAction = "pan-y";
  c.tabIndex = 0;
  c.setAttribute("role", "application");
  c.setAttribute("aria-label", "3D разходка в конферентната зала. Плъзни, за да се огледаш, докосни пода, за да отидеш там. Със стрелките също става.");
  holder.appendChild(c);
  return c;
}
