"use client";

import { useEffect, useState, type SyntheticEvent } from "react";
import { AUDIO_SEK } from "./razgovor";

/* Същата логика като във v1: записът или собствен часовник („Без звук“), всичко се смята от t. */

export type Razgovor = {
  t: number;
  sviri: boolean;
  tih: boolean;
  greshka: boolean;
  pusnato: boolean;
  dalzhina: number;
  pusni: () => void;
  pauza: () => void;
  prevarti: (x: number) => void;
  smeniTih: () => void;
  otnachalo: () => void;
  nulirai: () => void;
  priGreshka: () => void;
  priMetadata: (e: SyntheticEvent<HTMLAudioElement>) => void;
  priKrai: () => void;
};

/**
 * Времето на разговора. Докато свири записът, се чете от audio.currentTime (requestAnimationFrame).
 * „Без звук“ (или ако записът липсва / play() е отказан) движи същото време със собствен часовник.
 */
export function useRazgovor(): {
  razgovor: Razgovor;
  zakachi: (el: HTMLAudioElement | null) => void;
} {
  // <audio> е в състояние (callback ref), а не в useRef: подава се надолу, без да се чете ref по време на рендер.
  const [audio, setAudio] = useState<HTMLAudioElement | null>(null);
  const [t, setT] = useState(0);
  const [sviri, setSviri] = useState(false);
  const [tih, setTih] = useState(false);
  const [greshka, setGreshka] = useState(false);
  const [pusnato, setPusnato] = useState(false);
  const [dalzhina, setDalzhina] = useState(AUDIO_SEK);
  const [otchet, setOtchet] = useState({ ot: 0, koga: 0 });

  const tihOt = (ot: number) => setOtchet({ ot, koga: performance.now() });

  const kamTih = (ot: number) => {
    setGreshka(true);
    setTih(true);
    tihOt(ot);
  };

  const sKursor = (a: HTMLAudioElement, x: number) => {
    try {
      a.currentTime = x;
    } catch {
      // Някои браузъри не дават да се мести, преди да има метаданни.
    }
  };

  const pusniZapisa = (a: HTMLAudioElement, ot: number) => {
    if (Math.abs(a.currentTime - ot) > 0.25) sKursor(a, ot);
    a.play().catch((e: unknown) => {
      if (e instanceof DOMException && e.name === "AbortError") return;
      kamTih(ot);
    });
  };

  const otNachaloAkoE = () => (t >= dalzhina - 0.05 ? 0 : t);

  const pusni = () => {
    const ot = otNachaloAkoE();
    setT(ot);
    setPusnato(true);
    setSviri(true);
    if (tih || greshka) {
      tihOt(ot);
      return;
    }
    if (audio) pusniZapisa(audio, ot);
    else kamTih(ot);
  };

  const pauza = () => {
    audio?.pause();
    setSviri(false);
  };

  const prevarti = (x: number) => {
    setT(x);
    if (tih) tihOt(x);
    else if (audio) sKursor(audio, x);
  };

  const smeniTih = () => {
    if (!tih) {
      audio?.pause();
      setTih(true);
      const ot = sviri ? t : otNachaloAkoE();
      setT(ot);
      tihOt(ot);
      if (!sviri) {
        setPusnato(true);
        setSviri(true);
      }
      return;
    }
    if (greshka) return;
    setTih(false);
    if (sviri && audio) pusniZapisa(audio, t);
  };

  const otnachalo = () => {
    audio?.pause();
    setSviri(false);
    setT(0);
    if (audio) sKursor(audio, 0);
  };

  const nulirai = () => {
    otnachalo();
    setPusnato(false);
    setTih(greshka);
  };

  const priGreshka = () => kamTih(t);

  const priMetadata = (e: SyntheticEvent<HTMLAudioElement>) => {
    const d = e.currentTarget.duration;
    if (Number.isFinite(d) && d > 0) setDalzhina(d);
  };

  const priKrai = () => {
    setSviri(false);
    setT(dalzhina);
  };

  useEffect(() => {
    if (!sviri) return;
    let raf = 0;
    const tik = (sega: number) => {
      const x =
        !tih && audio
          ? audio.currentTime
          : Math.max(0, otchet.ot + (sega - otchet.koga) / 1000);
      if (x >= dalzhina) {
        setT(dalzhina);
        setSviri(false);
        return;
      }
      setT(Math.round(x * 20) / 20);
      raf = window.requestAnimationFrame(tik);
    };
    raf = window.requestAnimationFrame(tik);
    return () => window.cancelAnimationFrame(raf);
  }, [sviri, tih, dalzhina, audio, otchet]);

  useEffect(() => () => audio?.pause(), [audio]);

  return {
    razgovor: {
      t,
      sviri,
      tih,
      greshka,
      pusnato,
      dalzhina,
      pusni,
      pauza,
      prevarti,
      smeniTih,
      otnachalo,
      nulirai,
      priGreshka,
      priMetadata,
      priKrai,
    },
    zakachi: setAudio,
  };
}
