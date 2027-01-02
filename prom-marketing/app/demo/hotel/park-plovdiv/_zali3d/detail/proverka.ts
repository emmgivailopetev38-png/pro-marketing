/* Само за проверките (?zali3dtest в адреса): излага мотора като window.__zali3d и му добавя
   точна камера, довършване на строежа наведнъж и въпроса „спря ли рисуването“.
   Тегли се отделно, затова обикновеният посетител не го получава. */

import type { Kamera } from "../kamera";
import type { Zalata } from "./zalata";

interface Vatre {
  mrtav: boolean;
  raf: number;
  kam: Kamera;
  z: Zalata | null;
  nova: unknown;
  poiskai(): void;
}

export function vkluchiProverka(motor: object) {
  const m = motor as Vatre;
  if (m.mrtav) return;
  Object.assign(motor, {
    postavi(x: number, y: number, z: number, yaw: number, pitch: number, fov: number) {
      m.kam.gledka = null;
      m.kam.poza.p.set(x, y, z);
      Object.assign(m.kam.poza, { yaw, pitch, fov });
      m.poiskai();
    },
    async dovarshi() {
      while (m.nova) await new Promise((r) => setTimeout(r, 10));
      m.z?.karti(1e5);
      m.poiskai();
    },
  });
  Object.defineProperty(motor, "spokoen", { get: () => m.raf === 0 });
  (window as unknown as { __zali3d?: object }).__zali3d = motor;
}
