"use client";

import { useEffect, useRef, useState } from "react";
import type { Conversation } from "@elevenlabs/client";
import { isInAppBrowser } from "@/lib/voice/in-app-browser";
import { AGENT_ID, TAVAN_SEK, type Replika } from "./danni";

/* Живият разговор с AI рецепцията (ElevenLabs, публичен агент, от браузъра).
   Редът в клика: getUserMedia (синхронно, заради iOS) → import на SDK-то → startSession.
   Микрофонът и сесията се затварят при „Край“, на 3:00, при pagehide и при напускане. */

export type Faza = "gotov" | "svarzva" | "govori" | "slusha" | "krai" | "greshka";
export type Greshka = "vgraden" | "mikrofon" | "drugo";
export type ZhivaReplika = Replika & { id: number };
export type Kraen = { chas: string; sek: number };

type Opit = {
  otkazan: boolean;
  svarzan: boolean;
  razgovor: Conversation | null;
  stream: MediaStream | null;
  nachalo: number;
  tik: ReturnType<typeof setInterval> | null;
  sigurnost: ReturnType<typeof setTimeout> | null;
};

function spriStream(opit: Opit) {
  opit.stream?.getTracks().forEach((t) => t.stop());
  opit.stream = null;
}

function zatvori(opit: Opit) {
  opit.otkazan = true;
  if (opit.tik) clearInterval(opit.tik);
  if (opit.sigurnost) clearTimeout(opit.sigurnost);
  opit.tik = null;
  opit.sigurnost = null;
  spriStream(opit);
  const r = opit.razgovor;
  opit.razgovor = null;
  if (r) void r.endSession().catch(() => {});
}

function chasSega() {
  return new Date().toLocaleTimeString("bg-BG", { hour: "2-digit", minute: "2-digit", hour12: false });
}

export function useRazgovor() {
  const [faza, setFaza] = useState<Faza>("gotov");
  const [greshka, setGreshka] = useState<Greshka | null>(null);
  const [repliki, setRepliki] = useState<ZhivaReplika[]>([]);
  const [sek, setSek] = useState(0);
  const [kraen, setKraen] = useState<Kraen | null>(null);
  const tekusht = useRef<Opit | null>(null);

  useEffect(() => {
    const izhod = () => {
      const opit = tekusht.current;
      tekusht.current = null;
      if (opit) zatvori(opit);
    };
    window.addEventListener("pagehide", izhod);
    return () => {
      window.removeEventListener("pagehide", izhod);
      izhod();
    };
  }, []);

  function provali(opit: Opit, g: Greshka) {
    if (tekusht.current !== opit) return;
    tekusht.current = null;
    zatvori(opit);
    setGreshka(g);
    setFaza("greshka");
  }

  function priklyuchi(opit: Opit) {
    if (tekusht.current !== opit) return;
    tekusht.current = null;
    const svarzan = opit.svarzan;
    const trae = svarzan ? Math.min(TAVAN_SEK, Math.round((Date.now() - opit.nachalo) / 1000)) : 0;
    zatvori(opit);
    if (!svarzan) {
      setGreshka("drugo");
      setFaza("greshka");
      return;
    }
    setKraen({ chas: chasSega(), sek: trae });
    setFaza("krai");
  }

  async function svarzhi(opit: Opit, mikrofon: Promise<MediaStream>) {
    opit.sigurnost = setTimeout(() => provali(opit, "drugo"), 20_000);
    try {
      opit.stream = await mikrofon;
    } catch {
      provali(opit, "mikrofon");
      return;
    }
    if (opit.otkazan) {
      spriStream(opit);
      return;
    }
    try {
      const { Conversation } = await import("@elevenlabs/client");
      if (opit.otkazan) return;
      const pusni = (vid: "webrtc" | "websocket") =>
        Conversation.startSession({
          agentId: AGENT_ID,
          connectionType: vid,
          onConnect: () => {
            if (tekusht.current !== opit || opit.svarzan) return;
            opit.svarzan = true;
            opit.nachalo = Date.now();
            if (opit.sigurnost) clearTimeout(opit.sigurnost);
            opit.sigurnost = null;
            setFaza("slusha");
            opit.tik = setInterval(() => {
              const s = Math.floor((Date.now() - opit.nachalo) / 1000);
              setSek(Math.min(s, TAVAN_SEK));
              if (s >= TAVAN_SEK) priklyuchi(opit);
            }, 250);
          },
          onMessage: ({ message, role }) => {
            if (tekusht.current !== opit || !message.trim()) return;
            setRepliki((r) => [...r, { id: r.length, ot: role === "agent" ? "ai" : "gost", tekst: message.trim() }]);
          },
          onModeChange: ({ mode }) => {
            if (tekusht.current === opit && opit.svarzan) setFaza(mode === "speaking" ? "govori" : "slusha");
          },
          onDisconnect: () => {
            if (opit.svarzan) priklyuchi(opit);
          },
          onError: () => {
            if (opit.svarzan) priklyuchi(opit);
          },
        });

      let razgovor: Conversation;
      try {
        razgovor = await pusni("webrtc");
      } catch {
        if (opit.otkazan) return;
        razgovor = await pusni("websocket");
      }
      // SDK-то отваря свой микрофон; нашият поток е бил само за разрешението в клика.
      spriStream(opit);
      if (opit.otkazan || tekusht.current !== opit) {
        await razgovor.endSession().catch(() => {});
        return;
      }
      opit.razgovor = razgovor;
    } catch {
      provali(opit, "drugo");
    }
  }

  /** Вика се директно в обработчика на клика. */
  function start() {
    if (tekusht.current) return;
    const ua = navigator.userAgent;
    if (isInAppBrowser(ua) || /Viber/i.test(ua)) {
      setGreshka("vgraden");
      setFaza("greshka");
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setGreshka("drugo");
      setFaza("greshka");
      return;
    }
    const mikrofon = navigator.mediaDevices.getUserMedia({ audio: true });
    const opit: Opit = {
      otkazan: false,
      svarzan: false,
      razgovor: null,
      stream: null,
      nachalo: 0,
      tik: null,
      sigurnost: null,
    };
    tekusht.current = opit;
    setRepliki([]);
    setSek(0);
    setKraen(null);
    setGreshka(null);
    setFaza("svarzva");
    void svarzhi(opit, mikrofon);
  }

  function kraj() {
    const opit = tekusht.current;
    if (!opit) return;
    if (opit.svarzan) priklyuchi(opit);
    else {
      tekusht.current = null;
      zatvori(opit);
      setFaza("gotov");
    }
  }

  return { faza, greshka, repliki, sek, kraen, start, kraj };
}

export type Razgovor = ReturnType<typeof useRazgovor>;

export function mmss(s: number) {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
