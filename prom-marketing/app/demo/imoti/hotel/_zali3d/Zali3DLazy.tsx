"use client";

/* three.js и сцената идват в отделен чънк (ssr: false). Докато се тегли — снимката
   на залата в същата кутия, за да няма скок. Без WebGL или при грешка остава снимката. */

import dynamic from "next/dynamic";
import { useState, useSyncExternalStore } from "react";
import type { Zali3DVatreProps } from "./Zali3D";
import { ZALI, type Zali3DProps } from "./tipove";
import st from "./zali3d.module.css";

const nishto = () => () => {};

const Zali3D = dynamic<Zali3DVatreProps>(() => import("./Zali3D"), { ssr: false, loading: () => null });

let webgl: boolean | null = null;
function imaWebgl() {
  if (webgl !== null) return webgl;
  try {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl2") ?? c.getContext("webgl");
    gl?.getExtension("WEBGL_lose_context")?.loseContext(); // пробният контекст не остава да виси
    webgl = !!gl;
  } catch {
    webgl = false;
  }
  return webgl;
}

export function Zali3DLazy(props: Zali3DProps) {
  const [greshka, setGreshka] = useState(false);
  const ima = useSyncExternalStore(nishto, imaWebgl, () => true);
  const z = ZALI[props.zala];
  const kl = props.className ? `${st.kutiya} ${props.className}` : st.kutiya;
  return (
    <div className={kl}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={z.snimki[props.podredba]} alt={`Зала ${z.ime}`} className={st.poster} />
      {greshka || !ima ? <p className={st.belezhka}>3D не се зареди на това устройство, ето снимка на залата</p> : <Zali3D {...props} onGreshka={() => setGreshka(true)} />}
    </div>
  );
}
