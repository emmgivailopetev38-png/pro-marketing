import type { EkipChovek, EkipDanni } from "@/lib/afiliat/ekip";
import { PRAZEN_EKIP, ekipPari, pokanaTekst } from "@/lib/afiliat/ekip-tekstove";
import { linkUrl } from "@/lib/afiliat/link";
import { dataSofia } from "@/lib/afiliat/rules";
import { evro } from "@/lib/site/targovci";
import { EkipDobavi, EkipSaobshtenie } from "./EkipDobavi";
import { Karta, Podzaglavie } from "./Rama";
import { SpodeliLink } from "./Spodeli";

const TIHO = "text-[14.5px] leading-relaxed text-[var(--v2-muted)]";

function Chovek({ c }: { c: EkipChovek }) {
  const broiki: [string, number][] = [
    ["Записани клиенти", c.klienti],
    ["Срещи", c.sreshti],
    ["Затворени сделки", c.sdelki],
  ];
  return (
    <Karta>
      <p className="text-[17px] font-bold">{c.ime}</p>
      <p className={`mt-1 ${TIHO}`}>
        {[c.grad, c.ot ? `в екипа от ${dataSofia(c.ot)}` : null, c.posledno ? `последно тук ${dataSofia(c.posledno)}` : "още не е влизал"].filter(Boolean).join(" · ")}
      </p>
      <dl className="mt-4 grid grid-cols-3 gap-2">
        {broiki.map(([ime, n]) => (
          <div key={ime} className="flex flex-col-reverse justify-end">
            <dt className="text-[13px] leading-snug text-[var(--v2-muted)]">{ime}</dt>
            <dd className="text-[26px] font-extrabold leading-tight">{n}</dd>
          </div>
        ))}
      </dl>
    </Karta>
  );
}

/** „Моят екип“: само показва; данните идват готови от moyatEkip. */
export function EkipEkran({ d }: { d: EkipDanni }) {
  const prazen = d.hora.length === 0 && d.chakat.length === 0;
  return (
    <>
      {prazen ? (
        <ol className="grid gap-3 md:grid-cols-3">
          {PRAZEN_EKIP.map((x, i) => (
            <li key={x.zaglavie}>
              <Karta className="h-full">
                <p className="text-[16.5px] font-bold">
                  {i + 1}. {x.zaglavie}
                </p>
                <p className={`mt-1 ${TIHO}`}>{x.tekst}</p>
              </Karta>
            </li>
          ))}
        </ol>
      ) : null}

      <Podzaglavie>💶 Пари от екипа</Podzaglavie>
      <Karta>
        <p className="max-w-[70ch] text-[15.5px] leading-relaxed">{ekipPari(d.procent)}</p>
        <p className={`mt-1 ${TIHO}`}>Комисионната за клиента остава изцяло за този, който го е довел.</p>
        {d.procent && d.procent > 0 ? (
          <>
            <p className="mt-3 text-[14.5px] font-semibold text-[var(--v2-muted)]">От екипа ти</p>
            <p className="text-[30px] font-extrabold leading-tight" style={{ color: "var(--v2-mint)" }}>
              {evro(d.otEkipa)}
            </p>
            <p className={TIHO}>Сумата е включена в „За изплащане“ на началния екран.</p>
          </>
        ) : null}
      </Karta>

      <Podzaglavie id="pokani">✉️ Покани човек</Podzaglavie>
      {d.kod ? (
        <Karta>
          <p className={`mb-3 max-w-[70ch] ${TIHO}`}>Който си направи профил през този линк, влиза в екипа ти. Прати линка или готовото съобщение.</p>
          <p className="v2-mono mb-3 break-all text-[15px] text-[var(--v2-cyan-2)]">{linkUrl(d.kod)}</p>
          <SpodeliLink kod={d.kod} />
          <EkipSaobshtenie tekst={pokanaTekst(d.kod)} />
        </Karta>
      ) : (
        <p className={TIHO}>Линкът ти за покана не се зареди. Отвори страницата пак след малко.</p>
      )}

      <Podzaglavie id="dobavi">➕ Добави човек</Podzaglavie>
      <EkipDobavi kod={d.kod} />

      {d.hora.length ? (
        <>
          <Podzaglavie id="hora">👥 Хората ми · {d.hora.length}</Podzaglavie>
          <div className="grid gap-3 md:grid-cols-2">
            {d.hora.map((c) => (
              <Chovek key={c.id} c={c} />
            ))}
          </div>
        </>
      ) : null}

      {d.chakat.length ? (
        <>
          <Podzaglavie id="chakat">⏳ Чакат регистрация · {d.chakat.length}</Podzaglavie>
          <div className="grid items-start gap-3 md:grid-cols-2">
            {d.chakat.map((c) => (
              <Karta key={c.id}>
                <p className="text-[17px] font-bold">{c.ime}</p>
                <p className={`mt-1 ${TIHO}`}>
                  {c.telefon} · добавен на {dataSofia(c.ot)}
                </p>
                {c.pregled ? (
                  <p className="mt-2 text-[15px] font-semibold">Вече има профил. Ивайло преглежда.</p>
                ) : d.kod ? (
                  <details className="mt-2">
                    <summary className="cursor-pointer py-2 text-[14.5px] font-semibold text-[var(--v2-cyan-2)]">Прати пак</summary>
                    <EkipSaobshtenie tekst={pokanaTekst(d.kod, c.ime)} />
                  </details>
                ) : null}
              </Karta>
            ))}
          </div>
        </>
      ) : null}
    </>
  );
}
