"use client";

import dynamic from "next/dynamic";
import type { Scena3DProps } from "./tipove";
import st from "./interior.module.css";

/* three.js и сцената идват в отделен чънк, едва когато човекът натисне
   „Влез в апартамента“ или отвори 3D екрана. Докато се тегли, Ekran3D държи
   над платното спокойния скелет „Строя апартамента от размерите…“. */

const Scena3DLazy = dynamic<Scena3DProps>(() => import("./Scena3D"), {
  ssr: false,
  loading: () => <div className={st.platnoPrazno} aria-hidden="true" />,
});

export default Scena3DLazy;
