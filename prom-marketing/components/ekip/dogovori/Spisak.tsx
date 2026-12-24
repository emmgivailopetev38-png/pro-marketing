"use client";
import Link from "next/link";
import { useId, useState } from "react";
import { CopyLink } from "../KalendarTools";
import { EK_CARD, EK_EMPTY, ekBadge } from "../ui";
import { pariDogovor } from "@/lib/dogovori/pari-rules";
import { type EfektivenStatus, STATUS_ETIKET, STATUS_TON } from "@/lib/dogovori/status-rules";
import { Deistvia } from "./Deistvia";
import { imaDeistvia } from "./deistvia-rules";
import { DE_BUTON_2, DE_POLE, DE_SIVO } from "./vid";

export interface RedSpisak {
  id: string;
  nomer: string;
  /** името на образеца */
  obrazec: string;
  klient: string;
  status: EfektivenStatus;
  zamenen: boolean;
  cena_kraina: number | null;
  cena_mesechno: number | null;
  /** чернова, предадена на Ивайло */
  chaka_ivailo: boolean;
  /** чернова, в която нищо не липсва */
  gotova: boolean;
  /** заявен отказ, който Ивайло още не е решил */
  otkaz_chaka: boolean;
  /** линкът за подпис; null при чернова, при спрян договор и при чужд: с него може да се откаже договорът */
  adres: string | null;
  /** чака подпис, но образецът е сменен: линкът вече не работи */
  smenen: boolean;
  /** „подписан на 24.12.2026 г.“ */
  data: string;
  /** чий е; само за собственика и мениджъра */
  chiy: string | null;
  moga: boolean;
}

const NAVEDNAZH = 100;

export function Spisak({ redove, dnes, eSobstvenik }: { redove: RedSpisak[]; dnes: string; eSobstvenik: boolean }) {
  const uid = useId();
  const [q, setQ] = useState("");
  const [vsichki, setVsichki] = useState(false);
  const [kolko, setKolko] = useState(NAVEDNAZH);
  if (!redove.length) return <p className={EK_EMPTY}>Още няма договори. Избери образец горе и натисни „Нов договор“.</p>;
  const tarsi = q.trim().toLowerCase();
  const anulirani = redove.filter((r) => r.status === "anuliran").length;
  // търсенето гледа и анулираните: човек търси точно този договор
  const pokazani = redove.filter((r) => (tarsi ? `${r.klient} ${r.nomer}`.toLowerCase().includes(tarsi) : vsichki || r.status !== "anuliran"));
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1">
          <label htmlFor={uid} className="text-sm font-semibold">
            Търси по клиент или номер
          </label>
          <input id={uid} type="search" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" className={DE_POLE} />
        </div>
        {anulirani > 0 && (
          <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" checked={vsichki} onChange={(e) => setVsichki(e.target.checked)} className="size-5 shrink-0" />
            Покажи и анулираните ({anulirani})
          </label>
        )}
      </div>
      {!pokazani.length && <p className={EK_EMPTY}>{tarsi ? "Няма такъв договор." : "Всички договори тук са анулирани."}</p>}
      <ul className="space-y-3">
        {pokazani.slice(0, kolko).map((r) => (
          <li key={r.id} className={`${EK_CARD} space-y-3`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <Link href={`/ekip/dogovori/${r.id}`} className="font-semibold underline-offset-2 [overflow-wrap:anywhere] hover:underline">
                  {r.klient || "Без име"}
                </Link>
                <p className={`text-xs ${DE_SIVO}`}>
                  № {r.nomer}, {r.obrazec}
                </p>
                <p className={`text-xs ${DE_SIVO}`}>
                  {[r.data, r.chiy].filter(Boolean).join(", ")}
                </p>
              </div>
              <div className="flex flex-col items-start gap-1 sm:items-end">
                <span className={ekBadge(STATUS_TON[r.status])}>{STATUS_ETIKET[r.status]}</span>
                {r.chaka_ivailo && <span className={ekBadge("amber")}>чака Ивайло</span>}
                {r.otkaz_chaka && <span className={ekBadge("rose")}>заявен отказ</span>}
                {r.cena_kraina !== null && <span className="text-sm font-semibold tabular-nums">{pariDogovor(r.cena_kraina)} с ДДС</span>}
                {r.cena_mesechno !== null && <span className="text-xs tabular-nums">{pariDogovor(r.cena_mesechno)} на месец без ДДС</span>}
              </div>
            </div>
            {r.smenen && <p className="text-sm text-amber-200">Образецът е сменен. Този линк вече не работи, {r.moga ? "натисни „Анулирай и направи нов“ от „Още действия“." : "търговецът прави нов договор."}</p>}
            <div className="flex flex-wrap items-center gap-2">
              {r.adres && !r.smenen && <CopyLink url={r.adres} label="Копирай линка" />}
              {r.status === "chernova" && r.moga && (
                <Link href={r.gotova ? `/ekip/dogovori/${r.id}` : `/ekip/dogovori/nov?id=${r.id}`} className={DE_BUTON_2}>
                  {!r.gotova ? "Довърши" : r.chaka_ivailo && !eSobstvenik ? "Отвори" : "Изпрати"}
                </Link>
              )}
              <a href={`/ekip/dogovori/${r.id}/pdf`} target="_blank" rel="noopener noreferrer" className={DE_BUTON_2}>
                PDF
              </a>
            </div>
            {r.moga && imaDeistvia(r.status, r.zamenen) && (
              <details>
                <summary className={`min-h-11 cursor-pointer py-3 text-sm ${DE_SIVO}`}>Още действия</summary>
                <div className="mt-2">
                  <Deistvia id={r.id} status={r.status} zamenen={r.zamenen} dnes={dnes} />
                </div>
              </details>
            )}
          </li>
        ))}
      </ul>
      {pokazani.length > kolko && (
        <button type="button" onClick={() => setKolko((x) => x + NAVEDNAZH)} className={DE_BUTON_2}>
          Покажи още ({pokazani.length - kolko})
        </button>
      )}
    </div>
  );
}
