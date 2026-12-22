/* ---------------------------------------------------------------------------
   UspehiV3 — „Резултати, които се виждат" на началната страница (03.11.2026).
   Числа само от CRM/Meta с дата + 2 видеа (4:5) + линк към /uspehi.
   Данните са в lib/site/uspehi.ts. Сървърен компонент; видеото е клиентско.
--------------------------------------------------------------------------- */

import { Glava3D } from "@/components/scena3d/Glava3D";
import Image from "next/image";
import Link from "next/link";
import { CHISLA, GALERIA, VIDEA, redChisla } from "@/lib/site/uspehi";
import { VideoKarta } from "@/components/uspehi/VideoKarta";
import { ZhivoChislo } from "@/components/landing/v2/zhivo/ZhivoChislo";

export function ChislaRed() {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {CHISLA.map((c) => (
        <div key={c.tekst} className="v2-card pm-zh-chislo-karta flex flex-col gap-1 p-5">
          <ZhivoChislo v={c.stoinost} className="v2-grad text-[clamp(2rem,4.5vw,3rem)] font-extrabold leading-none tracking-tight" />
          <span className="text-[14px] font-semibold leading-snug" style={{ color: "var(--v2-ink)" }}>{c.tekst}</span>
          <span className="v2-mono mt-1 text-[10px] uppercase tracking-[0.16em]" style={{ color: "var(--v2-faint)" }}>{c.iztochnik}</span>
        </div>
      ))}
    </div>
  );
}

export function UspehiV3() {
  const dve = VIDEA.filter((v) => v.format === "4x5");
  const kadar = GALERIA.find((s) => s.src.includes("gradina-kostyum")) ?? GALERIA[0];
  return (
    <section id="uspehi" className="v2-section" style={{ paddingBlock: "clamp(48px, 7vw, 96px)" }}>
      {/* 20.12.2026 — бавна зелена аврора на тъмния фон (app/v2/zhivo.css) */}
      <div aria-hidden className="pm-zh-avrora"><span /><span /></div>
      <div className="v2-wrap">
        <Glava3D vid="uspeh" ton="noshtno">
          <div className="v2-head" style={{ marginBottom: "clamp(24px, 4vw, 40px)" }}>
            <p className="v2-eyebrow">Успехи</p>
            <h2 className="v2-title-plain">Резултати, които се виждат</h2>
            <p className="v2-mono text-[12.5px] sm:text-sm" style={{ color: "var(--v2-muted)" }}>{redChisla()}</p>
          </div>
        </Glava3D>

        <ChislaRed />

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {dve.map((v) => (
            <VideoKarta key={v.slug} v={v} kade="nachalo" />
          ))}
          <Link href="/uspehi" className="pm-uspehi-vsichki sm:col-span-2 lg:col-span-1">
            <Image src={kadar.src} alt={kadar.alt} fill sizes="(max-width: 1023px) 100vw, 350px" className="object-cover" />
            <span className="pm-uspehi-vsichki-tekst">
              Всички успехи, видеа и галерия <span aria-hidden>→</span>
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
