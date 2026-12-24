"use client";

import { catchError, type ErrorInfo } from "next/error";
import { useEffect } from "react";

import { useNovOpit } from "./nov-opit";

type Svoistva = { chast: string };

/**
 * Какво се вижда на мястото на част от страницата, която не се е заредила.
 * Нарочно е малко и спокойно: останалото на страницата работи.
 */
function Rezerva({ chast }: Svoistva, { error, retry, reset }: ErrorInfo) {
  const { opitai, chaka, bezMrezha } = useNovOpit(retry, reset);
  useEffect(() => {
    console.error(`[admin] Частта „${chast}“ не се зареди.`, error);
  }, [chast, error]);

  return (
    <div role="status" className="cc-panel flex flex-wrap items-center justify-between gap-3 p-4">
      <p className="text-sm">
        <strong>Частта „{chast}“ не се зареди.</strong>{" "}
        {bezMrezha ? "Няма интернет. Опитай пак, когато се върне." : "Останалото на страницата работи."}
      </p>
      <button type="button" className="cc-btn" disabled={chaka} onClick={opitai}>
        {chaka ? "Опитвам…" : "Опитай пак"}
      </button>
    </div>
  );
}

/** Граница за грешки около една част от страницата. Ползва се през `Pazi`. */
export const Granica = catchError(Rezerva);
