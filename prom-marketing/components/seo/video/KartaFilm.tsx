/* Картата на един филм: плакатът с дължината върху него, заглавието, датата.
   - golyama   първият в темата и героят на хъба: голям плакат + описанието;
   - red       останалите в темата: плакат вляво, заглавие вдясно (плейлист);
   - karta     „Още видеа“ под един филм;
   - lenta     началната, стълбовете и ръководствата (FilmiLenta.tsx). */
import "./karta-film.css";
import Image from "next/image";
import Link from "next/link";
import { dalzhina, patFilm, plakatFilm, type Film } from "@/lib/seo/filmi";
import { AiEtiket } from "./AiEtiket";

const SIZES = {
  golyama: "(min-width: 1240px) 640px, (min-width: 1024px) 54vw, 92vw",
  red: "(min-width: 1024px) 220px, (min-width: 640px) 240px, 40vw",
  karta: "(min-width: 1240px) 380px, (min-width: 640px) 45vw, 92vw",
  lenta: "(min-width: 1240px) 380px, (min-width: 1024px) 31vw, (min-width: 640px) 240px, 40vw",
} as const;

export function KartaFilm({
  f,
  vid = "karta",
  zaglavie: Z = "h3",
  parva = false,
}: {
  f: Film;
  vid?: keyof typeof SIZES;
  zaglavie?: "h2" | "h3" | "h4";
  /** Плакатът е LCP елементът на страницата. Само за един филм. */
  parva?: boolean;
}) {
  return (
    <Link href={patFilm(f)} className={`fv-karta is-${vid}`}>
      <span className="fv-karta-kadar">
        <Image
          src={plakatFilm(f)}
          alt=""
          width={1280}
          height={720}
          sizes={SIZES[vid]}
          preload={parva}
          fetchPriority={parva ? "high" : undefined}
          loading={parva ? undefined : "lazy"}
        />
        <span className="fv-dalzhina">
          <svg viewBox="0 0 10 12" width="9" height="11" aria-hidden>
            <path d="M0 0v12l10-6z" fill="currentColor" />
          </svg>
          {dalzhina(f.sekundi)}
        </span>
      </span>
      <span className="fv-karta-telo">
        <Z>{f.zaglavie}</Z>
        {vid === "golyama" ? <span className="fv-karta-opis">{f.description}</span> : null}
        <span className="fv-karta-dolu">
          <AiEtiket f={f} />
        </span>
      </span>
    </Link>
  );
}
