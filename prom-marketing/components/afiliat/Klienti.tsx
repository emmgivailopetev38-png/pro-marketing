import type { zaEkrana } from "@/lib/afiliat/pregled";
import { dataSofia, type Smetka } from "@/lib/afiliat/rules";
import { evro } from "@/lib/site/targovci";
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
      {kom ? (
        <p className="mt-1 text-[15.5px] font-bold" style={{ color: "var(--v2-mint)" }}>
          {kom.suma == null ? (kom.sledZakrila ? "Затворен след 90-те дни. Ивайло ще прегледа комисионната." : "Комисионна: сумата се уточнява") : `Сделка ${evro(kom.baza ?? 0)} без ДДС · твоите ${evro(kom.suma)} (${String(Math.round(kom.procent * 1000) / 10).replace(".", ",")} %)`}
        </p>
      ) : null}
      {k.belezhka ? <p className="mt-2 whitespace-pre-line text-[14px] leading-relaxed text-[var(--v2-muted)]">{k.belezhka}</p> : null}
    </Karta>
  );
}
