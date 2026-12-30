import Link from "next/link";
import type { zaEkrana } from "@/lib/afiliat/pregled";
import { dataSofia, type Smetka } from "@/lib/afiliat/rules";
import { pokaziZapishi } from "@/lib/afiliat/sreshta-rules";
import { evro } from "@/lib/site/targovci";
import { BelezhkaForma } from "./Belezhki";
import { Karta } from "./Rama";

export type KlientEkran = ReturnType<typeof zaEkrana>;

export function Sumite({ smetka, vPregovori }: { smetka: Smetka; vPregovori: number }) {
  const redove: [string, string, string][] = [
    ["💶 За изплащане", evro(smetka.zaIzplashtane), "var(--v2-mint)"],
    ["✅ Изплатено", evro(smetka.izplateno), "var(--v2-ink)"],
    ["🧮 В преговори", String(vPregovori), "var(--v2-ink)"],
  ];
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {redove.map(([ime, st, cvyat]) => (
        <Karta key={ime}>
          <p className="text-[14.5px] font-semibold text-[var(--v2-muted)]">{ime}</p>
          <p className="mt-1 text-[30px] font-extrabold leading-tight" style={{ color: cvyat }}>
            {st}
          </p>
        </Karta>
      ))}
      {smetka.utochnyavat ? (
        <p className="text-[14.5px] text-[var(--v2-muted)] sm:col-span-3">
          {smetka.utochnyavat === 1 ? "По 1 затворена сделка сумата се уточнява." : `По ${smetka.utochnyavat} затворени сделки сумата се уточнява.`}
        </p>
      ) : null}
    </div>
  );
}

export function KlientKarta({ k, link }: { k: KlientEkran; link?: string | null }) {
  const podrobnosti = [k.firma, k.grad, k.deynost, k.telefon].filter(Boolean).join(" · ");
  const kom = k.komisiona;
  return (
    <Karta>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className="text-[17px] font-bold">{k.ime}</p>
        <p className="text-[13.5px] text-[var(--v2-muted)]">
          {k.kak === "link" ? `през линк${link ? ` „${link}“` : ""}` : "записан от теб"} · {dataSofia(k.data)}
        </p>
      </div>
      {podrobnosti ? <p className="mt-1 text-[14.5px] text-[var(--v2-muted)]">{podrobnosti}</p> : null}
      <p className="mt-3 text-[16px] font-semibold">{k.statusTekst}</p>
      {pokaziZapishi(k) ? (
        <Link href={`/afiliat/sreshta/${k.id}`} className="v2-btn mt-3" style={{ padding: "13px 18px", fontSize: 14.5 }}>
          📅 Запиши среща
        </Link>
      ) : null}
      {kom ? (
        <p className="mt-1 text-[15.5px] font-bold" style={{ color: "var(--v2-mint)" }}>
          {kom.suma == null ? (kom.sledZakrila ? "Затворен след 90-те дни. Ивайло ще прегледа комисионната." : "Комисионна: сумата се уточнява") : `Сделка ${evro(kom.baza ?? 0)} без ДДС · твоите ${evro(kom.suma)} (${String(Math.round(kom.procent * 1000) / 10).replace(".", ",")} %)`}
        </p>
      ) : null}
      {k.belezhka ? <p className="mt-2 whitespace-pre-line text-[14px] leading-relaxed text-[var(--v2-muted)]">{k.belezhka}</p> : null}
      <div className="mt-4 border-t border-[var(--v2-line)] pt-3">
        <p className="text-[14.5px] font-bold">📝 Бележки за бизнеса{k.belezhki.length ? ` · ${k.belezhki.length}` : ""}</p>
        {k.belezhki.length ? (
          <ul className="mt-2 grid gap-2.5">
            {k.belezhki.map((b) => (
              <li key={b.id} className="border-l-2 border-[var(--v2-cyan-2)] pl-3">
                <p className="text-[12.5px] text-[var(--v2-muted)]">
                  {dataSofia(b.data)}
                  {b.vKartona ? " · екипът ни я вижда" : ""}
                </p>
                {b.tekst ? <p className="whitespace-pre-line break-words text-[14.5px] leading-relaxed">{b.tekst}</p> : null}
                {b.snimki.length ? (
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {b.snimki.map((sn, i) => (
                      <li key={sn.id}>
                        <a href={sn.url} target="_blank" rel="noopener noreferrer" aria-label={`Отвори снимка ${i + 1} в цял размер`}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={sn.url} alt="" loading="lazy" className="h-20 w-20 rounded-lg border border-[var(--v2-line)] bg-white object-cover" />
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-[14px] leading-relaxed text-[var(--v2-muted)]">
            {k.status === "dublikat" ? "Научиш ли нещо за фирмата, запиши го тук или качи снимка. Ивайло го вижда, докато преглежда клиента." : "Научиш ли нещо ново за фирмата, запиши го тук или качи снимка. Търговецът ни го вижда в картона преди обаждането."}
          </p>
        )}
        <details className="mt-2">
          <summary className="cursor-pointer py-2 text-[14.5px] font-semibold text-[var(--v2-cyan-2)]">➕ Добави бележка или снимка</summary>
          <BelezhkaForma klientId={k.id} ime={k.ime} />
        </details>
      </div>
    </Karta>
  );
}
