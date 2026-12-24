/* Един блок от ръководство → HTML. Сървърен: целият текст, числата и връзките
   са в страницата без JavaScript (само плейърът на видеото има клиентска част). */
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

type Tabl = Extract<GuideBlock, { type: "table" }>;

function Tablica({ head, rows, grafikaZaglavie }: Omit<Tabl, "type">) {
  const ch = chislovaKolona(head, rows);
  // Етикет + число: графиката вече казва всичко, освен ако в клетка има връзка.
  const dubl = Boolean(ch) && head.length === 2 && !rows.flat().some((c) => c.includes("]("));
  return (
    <>
      {ch ? (
        <Grafika
          zaglavie={grafikaZaglavie ?? `${head[ch.kolona]}: ${head[0].toLowerCase()}`}
          edinica={ch.edinica}
          redove={ch.redove}
          iztochnik={dubl ? <span className="is-pk">Числата са от таблицата отдолу.</span> : "Числата са от таблицата отдолу."}
        />
      ) : null}
      <div className={`pmA-tablica rk-tablica${dubl ? " is-dubl" : ""}`} tabIndex={0} role="group" aria-label={head.filter(Boolean).join(", ")}>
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
            {rows.map((r) => (
              <tr key={r.join("|")}>
                {r.map((c, i) => (
                  <td key={`${i}-${c}`} data-et={head[i]}>
                    <Tekst text={c.replace(/(\d) (?=[\d€%])/g, "$1\u00a0")} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export function Blok({ b }: { b: GuideBlock }) {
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
      return <Tablica head={b.head} rows={b.rows} grafikaZaglavie={b.grafikaZaglavie} />;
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
