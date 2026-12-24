import { ChevronDown, Video } from "lucide-react";
import Link from "next/link";

import { DenOs } from "@/components/admin/viz/DenOs";
import { TochkiPoDni } from "@/components/admin/viz/TochkiPoDni";
import { Zatamnenie } from "@/components/admin/viz/Zatamnenie";
import { izvodZaDenya, zhiviteDnes, type Dnes, type PurvoRed, type RedDnes } from "@/lib/admin/tablo/dnes";
import type { TabloModel } from "@/lib/admin/tablo/model";
import { CEL_KLIENTI, CEL_MESEC, type Povtaryashto } from "@/lib/admin/tablo/pari";
import { broi, chislo, evro } from "@/lib/viz/format";

import { NESMETNATO, Vrazka } from "./Obshti";

function Cel({ m }: { m: Povtaryashto | null }) {
  return (
    <section className="tbl-pult-cel" aria-labelledby="tbl-cel">
      <h2 id="tbl-cel" className="tbl-h3">Всеки месец влизат</h2>
      {m ? (
        <>
          <Zatamnenie stoinost={m.obshto} cel={CEL_MESEC} mesta={CEL_KLIENTI} zaeti={m.plashtat} mestaIme="абонамента с такса" razmer={286} />
          <p className="tbl-sredata"><Vrazka href="/admin/recurring">GPS {evro(m.gps)}, абонаменти {evro(m.abonamenti)}</Vrazka></p>
          <p className="tbl-drebno tbl-sredata">Сумата е с GPS таксите и еднократните услуги. В „Абонаменти“ ги няма.</p>
        </>
      ) : (
        <p className="tbl-prazno">{NESMETNATO}</p>
      )}
    </section>
  );
}

function Spisak({ redove, losho }: { redove: RedDnes[]; losho?: boolean }) {
  return (
    <ul className="tbl-spisak">
      {redove.map((r) => (
        <li key={r.id}>
          <Link href={r.href} prefetch={false}>
            <b>{r.ime}</b>
            <small>{r.pod}</small>
          </Link>
          {r.vraga ? <a href={r.vraga} target="_blank" rel="noreferrer" className="tbl-vrazka">Влез</a> : null}
          <span data-losho={losho || undefined}>{r.kogato}</span>
        </li>
      ))}
    </ul>
  );
}

function Den({ d }: { d: Dnes | null }) {
  if (!d) {
    return (
      <section className="tbl-pult-den" aria-labelledby="tbl-dnes">
        <h2 id="tbl-dnes" className="tbl-h3">Днес</h2>
        <p className="tbl-prazno">{NESMETNATO}</p>
      </section>
    );
  }
  const sledva = zhiviteDnes(d).find((s) => s.vraga && s.minutiDo > -s.minuti);
  return (
    <section className="tbl-pult-den" aria-labelledby="tbl-dnes">
      <div className="tbl-glava">
        <h2 id="tbl-dnes" className="tbl-h3">{izvodZaDenya(d)}</h2>
        <Vrazka href="/admin/bookings">Всички срещи</Vrazka>
      </div>
      <DenOs
        izvod={`${izvodZaDenya(d)}. ${d.zaChuvane ? `${broi(d.zaChuvane, "човек чака", "души чакат")} обаждане.` : "Никой не чака обаждане."}`}
        sega={d.sega}
        sreshti={d.dnes.map((s) => ({ chas: s.chas, ime: s.ime, firma: s.firma, minuti: s.minuti, href: s.href }))}
        propusnati={d.zaChuvane ? { broi: d.zaChuvane, nadpis: d.zaChuvane === 1 ? "чака обаждане" : "чакат обаждане", href: "/admin/follow-up" } : undefined}
        bezSreshti="Няма срещи за днес"
      />
      <div className="tbl-den-krak">
      {sledva ? (
        <a href={sledva.vraga!} target="_blank" rel="noreferrer" className="cc-btn tbl-vlez" aria-label={`Влез в срещата с ${sledva.ime} в ${sledva.chas}`}>
          <Video size={16} aria-hidden /> Влез в {sledva.chas}
        </a>
      ) : null}
      <details className="tbl-oshte">
        <summary>
          <ChevronDown size={16} aria-hidden />
          <span>{broi(d.angazhimenti, "ангажимент", "ангажимента")} до утре</span>
          <span data-losho={d.prosrocheni > 0 || undefined}>{d.prosrocheni ? broi(d.prosrocheni, "просрочено", "просрочени") : "нищо просрочено"}</span>
        </summary>
        <div className="tbl-oshte-telo">
          {d.sreshtiSpisak.length + d.obazhdaniyaSpisak.length === 0 ? <p className="tbl-drebno">Днес и утре са свободни.</p> : null}
          {d.sreshtiSpisak.length ? <><h3>Срещи</h3><Spisak redove={d.sreshtiSpisak} /></> : null}
          {d.obazhdaniyaSpisak.length ? <><h3>За обаждане</h3><Spisak redove={d.obazhdaniyaSpisak} /></> : null}
          {d.obazhdaniyaBroi > d.obazhdaniyaSpisak.length ? <p className="tbl-drebno">Тук са {chislo(d.obazhdaniyaSpisak.length)} от {chislo(d.obazhdaniyaBroi)}.</p> : null}
          {d.prosrocheni ? (
            <>
              <h3>Просрочени</h3>
              <Spisak redove={d.prosrocheniSpisak} losho />
              {d.prosrocheni > d.prosrocheniSpisak.length ? <Vrazka href="/admin/clients">Виж всички {chislo(d.prosrocheni)}</Vrazka> : null}
            </>
          ) : (
            <p className="tbl-drebno">Няма просрочени обаждания.</p>
          )}
        </div>
      </details>
      </div>
    </section>
  );
}

function Purvo({ redove, bez }: { redove: PurvoRed[] | null; bez: string[] }) {
  return (
    <section className="tbl-pult-purvo" aria-labelledby="tbl-purvo">
      <h2 id="tbl-purvo" className="tbl-h3">Първо направи</h2>
      {!redove ? (
        <p className="tbl-prazno">{NESMETNATO}</p>
      ) : redove.length === 0 ? (
        <p className="tbl-prazno">{bez.length ? "Няма нищо спешно в това, което се зареди" : "Няма нищо спешно"}</p>
      ) : (
        <ol className="tbl-purvo">
          {redove.map((r, i) => (
            <li key={r.kluch}>
              <b className="viz-cifra" data-losho={r.losho || undefined}>{chislo(r.broi)}</b>
              <span>
                <strong>{r.ime}</strong>
                <small>{r.pod}</small>
              </span>
              <Link href={r.href} prefetch={false} className={`cc-btn ${i === 0 ? "cc-btn-primary" : ""}`} aria-label={`${r.buton}: ${r.broi} ${r.ime}`}>
                {r.buton}
              </Link>
              {r.dni && r.dni.some((d) => d > 0) ? (
                <div className="tbl-purvo-tochki">
                  <TochkiPoDni izvod={`${r.broi} ${r.ime}, ${r.pod}`} dni={r.dni} platniOt={1} maksRedove={3} />
                </div>
              ) : null}
            </li>
          ))}
        </ol>
      )}
      {redove && bez.length ? <p className="tbl-drebno tbl-purvo-bez">Не се заредиха: {bez.join(", ")}.</p> : null}
    </section>
  );
}

/** Пултът под реката: целта за месеца, денят и какво чака решение. */
export function Pult({ m }: { m: Pick<TabloModel, "povtaryashto" | "dnes" | "purvo" | "purvoBez"> }) {
  return (
    <div className="cc-panel tbl-pult">
      <Cel m={m.povtaryashto} />
      <Den d={m.dnes} />
      <Purvo redove={m.purvo} bez={m.purvoBez} />
    </div>
  );
}
