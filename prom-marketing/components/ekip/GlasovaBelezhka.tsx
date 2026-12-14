"use client";
import { useEffect, useRef, useState } from "react";
import { GLASOVA_MAX_S, GLASOVA_MIN_S, glasovaSleda, izberiRecorderMime, vreme } from "@/lib/team/razgovor-zapis-rules";
import { kachiZapis } from "./zapis-kachi";

type Sastoyanie = { s: "idle" } | { s: "zapisva"; sek: number } | { s: "kachva" } | { s: "gotovo"; tekst: string } | { s: "greshka"; tekst: string };

/**
 * „🎙 Кажи какво стана“ — гласова бележка от микрофона (3–180 s). Качва се в частния бъкет,
 * преписва се и текстът влиза в полето за бележка, за да го поправиш и запазиш с изхода.
 * Без препис (няма ключ, грешка) в бележката влиза „🎙 гласова бележка 0:23“, а звукът стои в картона.
 */
export function GlasovaBelezhka({ contactId, onText, golqm = false }: { contactId: string; onText: (t: string) => void; golqm?: boolean }) {
  const [st, setSt] = useState<Sastoyanie>({ s: "idle" });
  const rec = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const startedAt = useRef(0);
  const tick = useRef<ReturnType<typeof setInterval> | null>(null);
  const stream = useRef<MediaStream | null>(null);

  const chisti = () => {
    if (tick.current) clearInterval(tick.current);
    tick.current = null;
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  };
  useEffect(() => () => chisti(), []);

  const spri = () => {
    if (rec.current && rec.current.state !== "inactive") rec.current.stop();
  };

  const zapochni = async () => {
    if (typeof window === "undefined" || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setSt({ s: "greshka", tekst: "Браузърът не може да записва. Отвори страницата в Chrome или Safari." });
      return;
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.current = s;
      const mime = izberiRecorderMime((t) => MediaRecorder.isTypeSupported(t));
      const r = mime ? new MediaRecorder(s, { mimeType: mime }) : new MediaRecorder(s);
      chunks.current = [];
      r.ondataavailable = (e) => {
        if (e.data.size) chunks.current.push(e.data);
      };
      r.onstop = async () => {
        const sek = (Date.now() - startedAt.current) / 1000;
        chisti();
        const blob = new Blob(chunks.current, { type: r.mimeType || mime || "audio/webm" });
        if (sek < GLASOVA_MIN_S) {
          setSt({ s: "greshka", tekst: `Под ${GLASOVA_MIN_S} секунди. Кажи още малко.` });
          return;
        }
        setSt({ s: "kachva" });
        const res = await kachiZapis({ contactId, vid: "glasova", file: blob, name: null, sekundi: Math.min(sek, GLASOVA_MAX_S) });
        if (!res.ok) {
          setSt({ s: "greshka", tekst: res.error });
          return;
        }
        const tekst = res.prepis ?? glasovaSleda(sek);
        onText(tekst);
        setSt({ s: "gotovo", tekst: res.prepis ? "✓ Преписано в бележката. Поправи го, ако трябва." : "✓ Запазено като звук (без препис)." });
      };
      rec.current = r;
      startedAt.current = Date.now();
      r.start(1000);
      setSt({ s: "zapisva", sek: 0 });
      tick.current = setInterval(() => {
        const sek = Math.floor((Date.now() - startedAt.current) / 1000);
        if (sek >= GLASOVA_MAX_S) spri();
        else setSt({ s: "zapisva", sek });
      }, 500);
    } catch {
      chisti();
      setSt({ s: "greshka", tekst: "Няма достъп до микрофона. Разреши го в браузъра и опитай пак." });
    }
  };

  const h = golqm ? "min-h-12 text-base" : "min-h-11 text-sm";
  if (st.s === "zapisva") {
    return (
      <button type="button" onClick={spri} className={`inline-flex ${h} items-center gap-2 rounded-xl border border-rose-400/70 bg-rose-500/20 px-4 py-2 font-semibold text-rose-100`}>
        <span className="animate-pulse">●</span> записва {vreme(st.sek)} · Спри
      </button>
    );
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={zapochni}
        disabled={st.s === "kachva"}
        className={`inline-flex ${h} items-center gap-1 rounded-xl border border-violet-400/60 bg-violet-500/15 px-4 py-2 font-semibold text-violet-100 disabled:opacity-60`}
      >
        {st.s === "kachva" ? "⏳ Качва и преписва…" : "🎙 Кажи какво стана"}
      </button>
      {st.s === "gotovo" && <span className="text-xs text-emerald-300">{st.tekst}</span>}
      {st.s === "greshka" && <span className="text-xs text-red-300">{st.tekst}</span>}
    </span>
  );
}
