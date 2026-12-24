/* Един блок от ръководство → HTML. Сървърен: целият текст, числата и връзките
   са в страницата без JavaScript (само плейърът на видеото има клиентска част). */
import { Fragment, type ReactNode } from "react";
import { Tekst } from "@/components/seo/Tekst";
import { VrazkaKamFilm } from "@/components/seo/video/VrazkaKamFilm";
import type { GuideBlock } from "@/lib/seo/guides";
import { relVanshna } from "@/lib/seo/tekst";
import { Grafika } from "./Grafika";
import { VideoYT } from "./VideoYT";
import { chislovaKolona } from "./tablica";

const dataBg = (d: string) =>
  new Date(d).toLocaleDateString("bg-BG", { day: "numeric", month: "long", year: "numeric" });

const domejn = (url: string) => new URL(url).hostname.replace(/^www\./, "");

/** Карта по средата на висока таблица. Вижда се само на телефон, където редовете са един под друг. */
export type VTablica = { predRed: number; karta: ReactNode };

function Tablica({ head, rows, vTablica }: { head: string[]; rows: string[][]; vTablica?: VTablica }) {
  const ch = chislovaKolona(head, rows);
  return (
    <>
      {ch ? (
        <Grafika
          zaglavie={head[ch.kolona]}
          edinica={ch.edinica}
          redove={ch.redove}
          iztochnik="Числата са от таблицата отдолу."
        />
      ) : null}
      <div className="pmA-tablica rk-tablica" tabIndex={0} role="group" aria-label={head.filter(Boolean).join(", ")}>
        <table>
          <thead>
            <tr>
              {head.map((h, i) => (
                <th key={`${i}-${h}`} scope="col">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, n) => (
              <Fragment key={r.join("|")}>
                {vTablica?.predRed === n ? (
                  <tr className="rk-red-karta">
                    <td colSpan={head.length}>{vTablica.karta}</td>
                  </tr>
                ) : null}
                <tr>
                  {r.map((c, i) => (
                    <td key={`${i}-${c}`} data-et={head[i]}>
                      <Tekst text={c.replace(/(\d) (?=[\d€%])/g, "$1\u00a0")} />
                    </td>
                  ))}
                </tr>
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export function Blok({ b, vTablica }: { b: GuideBlock; vTablica?: VTablica }) {
  switch (b.type) {
    case "p":
      return (
        <p>
          <Tekst text={b.text} />
        </p>
      );
    case "h3":
      return <h3>{b.text}</h3>;
    case "ul":
      return (
        <ul className="pmA-spisak">
          {b.items.map((it) => (
            <li key={it}>
              <i aria-hidden />
              <span>
                <Tekst text={it} />
              </span>
            </li>
          ))}
        </ul>
      );
    case "ol":
      return (
        <ol className="pmA-spisak rk-stapki">
          {b.items.map((it, i) => (
            <li key={it}>
              <b>{i + 1}</b>
              <span>
                <Tekst text={it} />
              </span>
            </li>
          ))}
        </ol>
      );
    case "quote":
      return (
        <blockquote className="rk-citat">
          <Tekst text={b.text} />
        </blockquote>
      );
    case "table":
      return <Tablica head={b.head} rows={b.rows} vTablica={vTablica} />;
    case "grafika":
      return (
        <Grafika
          zaglavie={b.zaglavie}
          edinica={b.edinica}
          redove={b.redove}
          iztochnik={<>Източник: {b.iztochnik}</>}
        />
      );
    case "video":
      return (
        <figure className="rk-video">
          <VideoYT youtubeId={b.youtubeId} zaglavie={b.zaglavie} />
          <figcaption>
            <b>{b.zaglavie}</b>
            <span>{b.opisanie}</span>
            <VrazkaKamFilm youtubeId={b.youtubeId} />
          </figcaption>
        </figure>
      );
    case "iztochnici":
      return (
        <div className="rk-iztochnici">
          <p className="rk-izt-zagl">Източници</p>
          <ol>
            {b.items.map((it) => (
              <li key={it.url}>
                <a className="pmA-vrazka" href={it.url} target="_blank" rel={relVanshna(it.url)}>
                  {it.ime}
                </a>
                <span>
                  {domejn(it.url)}
                  {it.provereno ? `, проверено на ${dataBg(it.provereno)}` : ""}
                </span>
              </li>
            ))}
          </ol>
        </div>
      );
  }
}
