"use client";
/* „Прати във Viber“ за готов текст. Viber реже дългия предаден текст, затова той не минава през viber://forward. */

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { kakVavViber, viberUrl } from "@/lib/afiliat/link";
import { kopiraiTekst } from "./kopirai";

const nikoga = () => () => {};
const imaMenyu = () => typeof navigator.share === "function";

function otvoriViber() {
  const a = document.createElement("a");
  a.href = "viber://";
  a.click();
}

export function VavViber({ tekst, klas, stil, nadpis }: { tekst: string; klas: string; stil?: CSSProperties; nadpis: string }) {
  const kak = kakVavViber(tekst, useSyncExternalStore(nikoga, imaMenyu, () => false));
  const [vid, setVid] = useState<"ok" | "ne" | null>(null);
  const taimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(taimer.current), []);

  if (kak === "napravo")
    return (
      <a href={viberUrl(tekst)} className={klas} style={stil}>
        {nadpis}
      </a>
    );
  if (kak === "menyu")
    return (
      <button type="button" className={klas} style={stil} onClick={() => void navigator.share({ text: tekst }).catch(() => {})}>
        Прати във Viber
      </button>
    );

  const natisni = async () => {
    const stana = await kopiraiTekst(tekst);
    setVid(stana ? "ok" : "ne");
    clearTimeout(taimer.current);
    taimer.current = setTimeout(() => setVid(null), 6000);
    if (stana) otvoriViber();
  };
  return (
    <>
      <button type="button" className={klas} style={stil} onClick={natisni}>
        Копирай и отвори Viber
      </button>
      <span aria-live="polite" style={vid ? { flexBasis: "100%", fontSize: 14 } : undefined}>
        {vid === "ok" ? "Текстът е копиран, постави го в чата" : vid === "ne" ? "Маркирай го и го копирай" : ""}
      </span>
    </>
  );
}
