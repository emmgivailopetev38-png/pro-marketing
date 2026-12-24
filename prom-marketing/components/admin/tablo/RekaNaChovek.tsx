import Link from "next/link";

import { STAPKI_CHOVEK, type Ekip } from "@/lib/admin/tablo/ekip";
import { lentaNaChovek } from "@/lib/admin/tablo/lenta-chovek";
import { chislo } from "@/lib/viz/format";
import { cvyatNaStapka } from "@/lib/viz/reka";

const N = STAPKI_CHOVEK.length;

/** Малка река за всеки човек в общ мащаб: стесни ли се, там се губят хората. Нулата е пунктир. */
export function RekiNaHorata({ hora, naiMnogo, id }: { hora: Ekip["hora"]; naiMnogo: number; id: string }) {
  return (
    <div className="tbl-hora">
      <div className="tbl-hora-glava" aria-hidden>
        <span />
        {STAPKI_CHOVEK.map((s) => <span key={s.kluch}>{s.ime}</span>)}
      </div>
      <ul>
        {hora.map((h, i) => {
          const l = lentaNaChovek(h.stapki, naiMnogo);
          return (
            <li key={h.kluch} data-bez={h.bezRabota || undefined}>
              <Link href={h.href} prefetch={false} aria-label={`${h.ime}: ${STAPKI_CHOVEK.map((s, k) => `${s.ime} ${h.stapki[k]}`).join(", ")}`}>
                <span className="tbl-hora-ime">
                  <b>{h.ime}</b>
                  {h.bezRabota ? <small>без работа</small> : null}
                </span>
                <span className="tbl-hora-reka" aria-hidden>
                  <svg viewBox="0 0 600 44" preserveAspectRatio="none">
                    <defs>
                      <linearGradient id={`${id}-${i}`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="600" y2="0">
                        {STAPKI_CHOVEK.map((s, k) => <stop key={s.kluch} offset={k / (N - 1)} style={{ stopColor: cvyatNaStapka(k, N) }} />)}
                      </linearGradient>
                    </defs>
                    {l.suho.map(([ot, doo]) => <line key={ot} x1={ot} x2={doo} y1="22" y2="22" className="tbl-suho" />)}
                    {l.patishta.map((d) => <path key={d} d={d} fill={`url(#${id}-${i})`} />)}
                  </svg>
                  {h.stapki.map((n, k) => (
                    <span key={k} data-nula={n === 0 || undefined}>
                      <b className="viz-cifra">{chislo(n)}</b>
                      <small>{STAPKI_CHOVEK[k].ime}</small>
                    </span>
                  ))}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
