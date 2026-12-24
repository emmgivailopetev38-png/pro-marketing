import type { GotovBlok } from "@/lib/dogovori/tipove";
import { zaEkrana } from "./tekst-rules";

/**
 * Текстът на договора на екран: същите блокове, които рисува и PDF-ът. Само React възли, без суров
 * HTML: каквото е писал търговецът или клиентът, излиза като текст.
 * Цветовете са за бял лист и са изписани, за да е еднакъв листът в светлата и тъмната тема на /ekip.
 */
export function DogovorTekst({ blokove, podpisi }: { blokove: readonly GotovBlok[]; podpisi?: React.ReactNode }) {
  return (
    <div className="space-y-3 text-base leading-7 text-[#0b1220] [overflow-wrap:anywhere]">
      {zaEkrana(blokove).map((b, i) => {
        switch (b.vid) {
          case "zaglavie":
            return b.nivo === 1 ? (
              <h2 key={i} className="border-b border-[#a5f3fc] pb-1.5 pt-6 text-xl font-bold leading-snug text-[#0e7490]">
                {b.tekst}
              </h2>
            ) : (
              <h3 key={i} className="pt-3 text-lg font-bold leading-snug">
                {b.tekst}
              </h3>
            );
          case "chlen":
            return (
              <h3 key={i} className="pt-4 text-[17px] font-bold leading-snug">
                Чл. {b.nomer}. {b.zaglavie}
              </h3>
            );
          case "abzac":
            return (
              <p key={i} className={`whitespace-pre-line ${b.debel ? "font-semibold" : ""}`}>
                {b.tekst}
              </p>
            );
          case "alineya":
            return (
              <p key={i} className="whitespace-pre-line">
                {b.nomer && <span className="font-semibold">{b.nomer} </span>}
                {b.tekst}
              </p>
            );
          case "spisak":
            return (
              <ul key={i} role="list" className="space-y-1.5 pl-1 sm:pl-4">
                {b.tochki.map((t, j) => (
                  <li key={j} className="flex gap-2">
                    <span className="min-w-5 shrink-0">{t.nomer}</span>
                    <span className="min-w-0 whitespace-pre-line">{t.tekst}</span>
                  </li>
                ))}
              </ul>
            );
          case "tablica": {
            const obshto = b.koloni.reduce((s, k) => s + k.dyal, 0);
            // на телефон се свива само най-широката колона; в другите думите не се режат
            const shiroka = Math.max(...b.koloni.map((k) => k.dyal));
            return (
              <div key={i} role="region" aria-label={`Таблица: ${b.koloni.map((k) => k.tekst).join(", ")}`} tabIndex={0} className="overflow-x-auto rounded-lg border border-[#cbd5e1]">
                <table className="w-full border-collapse text-left text-sm leading-6 [overflow-wrap:break-word]" style={{ minWidth: b.koloni.length > 3 ? 560 : undefined }}>
                  <thead>
                    <tr className="bg-[#ecfeff] text-[#0e7490]">
                      {b.koloni.map((k, j) => (
                        <th key={j} scope="col" style={{ width: `${(k.dyal / obshto) * 100}%` }} className={`px-2.5 py-2 align-top font-semibold ${k.dyasno ? "text-right" : ""}`}>
                          {k.tekst}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {b.redove.map((r, x) => (
                      <tr key={x} className="border-t border-[#e2e8f0]">
                        {r.map((k, j) => (
                          <td key={j} className={`whitespace-pre-line px-2.5 py-2 align-top ${b.koloni[j]?.dyal === shiroka ? "[overflow-wrap:anywhere]" : ""} ${b.koloni[j]?.dyasno ? "text-right tabular-nums" : ""}`}>
                            {k}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          }
          case "nova_stranica":
            return <hr key={i} className="!my-8 border-[#e2e8f0]" />;
          case "podpisi":
            return <div key={i}>{podpisi ?? <p className="text-sm text-[#475569]">[Място за подписите на двете страни]</p>}</div>;
        }
      })}
    </div>
  );
}
