import type { ReactNode } from "react";
import st from "./gosti.module.css";
import { EZIK_IME, FLAG, type Ezik } from "./danni";
import type { Balonche } from "./tekstove";

export type Deistvie =
  | { t: "idi"; n: number }
  | { t: "potokNapred" }
  | { t: "pauza" }
  | { t: "pokaziVsichko" }
  | { t: "bg"; v: boolean }
  | { t: "kogaTarsi"; v: "spesno" | "vsichko" }
  | { t: "nastanyavane"; v: string }
  | { t: "napuskane"; v: string }
  | { t: "lyubimci"; v: "ne" | "malko" | "da" }
  | { t: "vapros"; v: number }
  | { t: "dzhakuzi"; v: string }
  | { t: "otnachalo" };

export function maloDvizhenie() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function Telefon({ zaKogo, chas, children }: { zaKogo: string; chas: string; children: ReactNode }) {
  return (
    <figure className={st.tel}>
      <figcaption className={st.telZaKogo}>{zaKogo}</figcaption>
      <div className={st.telTyalo}>
        <div className={st.telLenta}>
          <span>{chas}</span>
          <span aria-hidden>●●● 4G</span>
        </div>
        <div className={st.telEkran}>{children}</div>
      </div>
    </figure>
  );
}

export function Ezikche({ e }: { e: Ezik }) {
  return (
    <span className={st.ezik}>
      <span aria-hidden>{FLAG[e]}</span> {EZIK_IME[e]}
    </span>
  );
}

export function Mehurche({ b, bg, ime }: { b: Balonche; bg: boolean; ime: string }) {
  const az = b.koi === "asistent";
  return (
    <div className={az ? st.mehAz : st.mehGost}>
      <small className={st.mehKoi}>
        {az ? "🤖 AI асистентът" : ime} · {b.chas}
      </small>
      <p className={st.mehTekst}>{b.tekst}</p>
      {bg && <p className={st.mehPrevod}>🇧🇬 {b.bg}</p>}
    </div>
  );
}

export function PrevodBtn({ bg, smeni }: { bg: boolean; smeni: (v: boolean) => void }) {
  return (
    <div className={st.segment} role="group" aria-label="Как да виждаш съобщенията">
      <button type="button" aria-pressed={!bg} onClick={() => smeni(false)}>
        Както го вижда гостът
      </button>
      <button type="button" aria-pressed={bg} onClick={() => smeni(true)}>
        С превод за теб
      </button>
    </div>
  );
}

export function Izbor<T extends string>({ etiket, stoinosti, imena, izbrano, smeni }: { etiket: string; stoinosti: T[]; imena?: Record<string, string>; izbrano: T; smeni: (v: T) => void }) {
  return (
    <div className={st.izbor}>
      <span className={st.izborEtiket}>{etiket}</span>
      <div className={st.segment} role="group" aria-label={etiket}>
        {stoinosti.map((v) => (
          <button key={v} type="button" aria-pressed={izbrano === v} onClick={() => smeni(v)}>
            {imena?.[v] ?? v}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Primerno() {
  return <span className={st.primerno}>примерно</span>;
}
