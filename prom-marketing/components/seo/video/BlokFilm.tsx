/* Един блок от страницата на филм → HTML. Таблото и заданието са само тук;
   останалото минава през блоковете на ръководствата. Без JavaScript. */
import { Blok } from "@/components/seo/vizualno/Blok";
import type { FilmBlok } from "@/lib/seo/filmi";

function Znak({ ok }: { ok: boolean }) {
  return (
    <span className={`fv-znak ${ok ? "is-da" : "is-ne"}`}>
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden>
        <path
          d={ok ? "M5 12.5l4.6 4.6L19.5 7" : "M7 7l10 10M17 7L7 17"}
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="sr-only">{ok ? "намерено" : "пропуснато"}</span>
    </span>
  );
}

function Tablo({ b }: { b: Extract<FilmBlok, { type: "tablo" }> }) {
  return (
    <div className="fv-tablo">
      <table>
        <caption>{b.zaglavie}</caption>
        <thead>
          <tr>
            <td />
            {b.koloni.map((k) => (
              <th key={k} scope="col">
                {k}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {b.redove.map((r) => (
            <tr key={r.ime}>
              <th scope="row">
                {r.ime}
                {r.belezhka ? <small>{r.belezhka}</small> : null}
              </th>
              {r.ok.map((ok, i) => (
                <td key={b.koloni[i]}>
                  <Znak ok={ok} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">Общо</th>
            {b.koloni.map((k, i) => (
              <td key={k}>
                {b.redove.filter((r) => r.ok[i]).length} от {b.redove.length}
              </td>
            ))}
          </tr>
        </tfoot>
      </table>
      {b.belezhka ? <p>{b.belezhka}</p> : null}
    </div>
  );
}

export function BlokFilm({ b }: { b: FilmBlok }) {
  if (b.type === "tablo") return <Tablo b={b} />;
  if (b.type === "prompt") {
    return (
      <figure className="fv-zadanie">
        <figcaption>{b.ime ?? "Задание за копиране"}</figcaption>
        {/* user-select: all в CSS: едно натискане маркира целия текст. */}
        <p>{b.text}</p>
      </figure>
    );
  }
  return <Blok b={b} />;
}
