"use client";

/* Галерия „Зад кадър" за /uspehi: истински кадри + слайдове от презентацията.
   Филтър по категория и увеличение при клик (Esc / клик затваря). */

import Image from "next/image";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { Snimka } from "@/lib/site/uspehi";

const KAT: { k: "vsichki" | Snimka["kategoria"]; t: string }[] = [
  { k: "vsichki", t: "Всички" },
  { k: "teren", t: "На терен" },
  { k: "prezentacia", t: "Презентацията на срещите" },
  { k: "sabitia", t: "Събития" },
];

export function Galeria({ snimki }: { snimki: Snimka[] }) {
  const [kat, setKat] = useState<(typeof KAT)[number]["k"]>("vsichki");
  const [otvorena, setOtvorena] = useState<Snimka | null>(null);
  const vidimi = snimki.filter((s) => kat === "vsichki" || s.kategoria === kat);
  const imaKat = new Set(snimki.map((s) => s.kategoria));

  useEffect(() => {
    if (!otvorena) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOtvorena(null);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [otvorena]);

  return (
    <div>
      <div className="pb-hapove mb-8" role="tablist" aria-label="Филтър на галерията">
        {KAT.filter((c) => c.k === "vsichki" || imaKat.has(c.k)).map((c) => (
          <button
            key={c.k}
            type="button"
            role="tab"
            aria-selected={kat === c.k}
            onClick={() => setKat(c.k)}
            className="pb-hap"
          >
            {c.t}
          </button>
        ))}
      </div>

      <div className="pb-galeria">
        {/* 22.12.2026: изправените и легналите кадри са в отделни редове, иначе колоните свършват на различна височина */}
        {[...vidimi].sort((a, b) => Number(a.width > a.height) - Number(b.width > b.height)).map((s) => (
          <figure key={s.src} className={`v2-card ${s.width > s.height ? "e-legnala" : ""}`} style={{ padding: 0 }}>
            <button type="button" onClick={() => setOtvorena(s)} className="block w-full" aria-label={`Увеличи: ${s.etiket}`}>
              <Image src={s.src} alt={s.alt} width={s.width} height={s.height} loading="lazy" sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px" className="h-auto w-full transition duration-500 hover:scale-[1.02]" />
            </button>
            <figcaption className="border-t px-4 py-3 text-[15.5px] font-semibold leading-snug" style={{ borderColor: "var(--v2-line)", color: "var(--v2-ink)" }}>
              {s.etiket}
            </figcaption>
          </figure>
        ))}
      </div>

      {otvorena && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={otvorena.etiket}
          onClick={() => setOtvorena(null)}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          style={{ background: "rgba(18,61,36,0.96)" }}
        >
          <button type="button" aria-label="Затвори" className="absolute right-4 top-4 rounded-full p-2.5" style={{ background: "#ffffff", color: "var(--pm-g)" }}>
            <X className="h-6 w-6" />
          </button>
          <figure className="flex max-h-full max-w-5xl flex-col items-center gap-3">
            <Image src={otvorena.src} alt={otvorena.alt} width={otvorena.width} height={otvorena.height} sizes="90vw" className="h-auto max-h-[82vh] w-auto rounded-2xl" />
            <figcaption className="text-center text-sm font-semibold text-white">{otvorena.etiket}</figcaption>
          </figure>
        </div>
      )}
    </div>
  );
}
