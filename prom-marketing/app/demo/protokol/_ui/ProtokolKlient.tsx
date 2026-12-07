"use client";

import dynamic from "next/dynamic";
import st from "./protokol.module.css";

/**
 * Приложението върви само в браузъра: паметта му е localStorage на телефона,
 * а датата и номерът трябва да са тези на устройството, не на билда.
 */
const ProtokolApp = dynamic(() => import("./ProtokolApp").then((m) => m.ProtokolApp), {
  ssr: false,
  loading: () => (
    <>
      <div className={st.shapka}>
        <div className={st.shapkaVatre} style={{ minHeight: 63 }} />
      </div>
      <div className={st.zarezhdane}>Зареждам протоколите…</div>
    </>
  ),
});

export function ProtokolKlient({ firmaSlug }: { firmaSlug: string }) {
  return <ProtokolApp firmaSlug={firmaSlug} />;
}
