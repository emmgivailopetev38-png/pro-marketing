"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  KOMENTARI,
  PUBLIKACII,
  otRed,
  tekstNaPost,
  type Posoka,
  type Publikacia,
  type Stapka,
} from "./danni";

const ZAPYTVANE = "(prefers-reduced-motion: reduce)";

function useMalkoDvizhenie() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(ZAPYTVANE);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(ZAPYTVANE).matches,
    () => false,
  );
}

export type KomStatus = "chernova" | "popravyane" | "publikuvan" | "predaden";

/** Цялото състояние на демото: една седмица на „LinkedIn машината“. */
export function useMashina() {
  const malkoDvizhenie = useMalkoDvizhenie();
  const [stapka, setStapka] = useState<Stapka>("belezhka");
  const [vidyani, setVidyani] = useState<Stapka[]>(["belezhka"]);
  const [posoka, setPosoka] = useState<Posoka>("ofisi");
  const [izbranaId, setIzbranaId] = useState<string>("o1");
  const [moiRed, setMoiRed] = useState("");
  const [post, setPost] = useState<Publikacia | null>(null);
  const [pokazani, setPokazani] = useState(0);
  const [mislene, setMislene] = useState(false);
  const [odobrena, setOdobrena] = useState(false);
  const [broi, setBroi] = useState(3);
  const [odobreniDni, setOdobreniDni] = useState<number[]>([]);
  const [kom, setKom] = useState<Record<string, KomStatus>>(() =>
    Object.fromEntries(KOMENTARI.map((k) => [k.id, "chernova" as KomStatus])),
  );
  const [zapomnih, setZapomnih] = useState(false);
  const [pubNomer, setPubNomer] = useState(0);
  const taimer = useRef<number | null>(null);
  const chakane = useRef<number | null>(null);

  const dalzhina = post ? tekstNaPost(post).length : 0;
  const pishe = mislene || (post !== null && pokazani < dalzhina);

  const spri = () => {
    if (taimer.current !== null) window.clearInterval(taimer.current);
    taimer.current = null;
    if (chakane.current !== null) window.clearTimeout(chakane.current);
    chakane.current = null;
  };

  useEffect(() => spri, []);

  const otvori = useCallback((s: Stapka) => {
    setStapka(s);
    setVidyani((v) => (v.includes(s) ? v : [...v, s]));
  }, []);

  const izberi = (id: string) => {
    const p = PUBLIKACII.find((x) => x.id === id);
    if (!p) return;
    setIzbranaId(id);
    setPosoka(p.posoka);
    setMoiRed("");
  };

  const smeniPosoka = (p: Posoka) => {
    setPosoka(p);
    const parva = PUBLIKACII.find((x) => x.posoka === p);
    if (parva && !moiRed.trim()) setIzbranaId(parva.id);
  };

  const napishi = () => {
    spri();
    const nov = moiRed.trim().length >= 8 ? otRed(moiRed, posoka) : PUBLIKACII.find((x) => x.id === izbranaId) ?? PUBLIKACII[0];
    const vsichki = tekstNaPost(nov).length;
    setPost(nov);
    setPubNomer((n) => n + 1);
    setOdobrena(false);
    otvori("post");
    if (malkoDvizhenie) {
      setMislene(false);
      setPokazani(vsichki);
      return;
    }
    setMislene(true);
    setPokazani(0);
    chakane.current = window.setTimeout(() => {
      chakane.current = null;
      setMislene(false);
      taimer.current = window.setInterval(() => {
        setPokazani((n) => {
          const sled = n + 9;
          if (sled >= vsichki) {
            spri();
            return vsichki;
          }
          return sled;
        });
      }, 28);
    }, 900);
  };

  const pokajiVednaga = () => {
    spri();
    setMislene(false);
    setPokazani(dalzhina);
  };

  const odobri = () => setOdobrena(true);

  const odobriDen = (i: number) => setOdobreniDni((d) => (d.includes(i) ? d : [...d, i]));

  const komStatus = (id: string, s: KomStatus) => setKom((k) => ({ ...k, [id]: s }));

  const zapaziPopravka = (id: string) => {
    setZapomnih(true);
    komStatus(id, "chernova");
  };

  const otnachalo = () => {
    spri();
    setStapka("belezhka");
    setVidyani(["belezhka"]);
    setPosoka("ofisi");
    setIzbranaId("o1");
    setMoiRed("");
    setPost(null);
    setPokazani(0);
    setMislene(false);
    setOdobrena(false);
    setBroi(3);
    setOdobreniDni([]);
    setKom(Object.fromEntries(KOMENTARI.map((k) => [k.id, "chernova" as KomStatus])));
    setZapomnih(false);
  };

  return {
    malkoDvizhenie,
    stapka,
    vidyani,
    otvori,
    posoka,
    smeniPosoka,
    izbranaId,
    izberi,
    moiRed,
    setMoiRed,
    post,
    pubNomer,
    pokazani,
    mislene,
    pishe,
    napishi,
    pokajiVednaga,
    odobrena,
    odobri,
    broi,
    setBroi,
    odobreniDni,
    odobriDen,
    kom,
    komStatus,
    zapomnih,
    zapaziPopravka,
    otnachalo,
  };
}

export type Mashina = ReturnType<typeof useMashina>;
