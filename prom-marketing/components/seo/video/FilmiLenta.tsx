/* Лентата с филми извън /video: „Гледай как работи“ на началната и „Видео по
   темата“ в стълбовете и ръководствата. Сървърен компонент: само плакати и
   връзки, без плейър и без JavaScript. Един филм идва голям, с описанието. */
import type { CSSProperties } from "react";
import Link from "next/link";
import { patFilm, type Film } from "@/lib/seo/filmi";
import { KartaFilm } from "./KartaFilm";

const MAX = 3;

export function FilmiLenta({ filmi, zaglavie = "h3" }: { filmi: Film[]; zaglavie?: "h3" | "h4" }) {
  if (!filmi.length) return null;
  const karti = filmi.slice(0, MAX);
  return (
    <>
      {karti.length === 1 ? (
        <div className="fv-edin">
          <KartaFilm f={karti[0]} vid="golyama" zaglavie={zaglavie} />
        </div>
      ) : (
        <ul className="fv-trite" style={{ "--fv-broi": karti.length } as CSSProperties}>
          {karti.map((f) => (
            <li key={f.slug}>
              <KartaFilm f={f} vid="lenta" zaglavie={zaglavie} />
            </li>
          ))}
        </ul>
      )}
      <p className="fv-vrazki">
        {filmi.slice(MAX).map((f) => (
          <Link key={f.slug} href={patFilm(f)}>{f.zaglavie}</Link>
        ))}
        <Link href="/video">Всички видеа</Link>
      </p>
    </>
  );
}
