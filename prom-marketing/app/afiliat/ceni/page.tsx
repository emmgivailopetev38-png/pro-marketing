import { OtvoriPomoshtnika } from "@/components/afiliat/pomoshtnik/OtvoriPomoshtnika";
import { Glava, Karta, Podzaglavie } from "@/components/afiliat/Rama";
import { Kalkulator } from "@/components/targovci/Kalkulator";
import { samoVlyazal } from "@/lib/afiliat/moyat";
import { PRAG_POVISHENA, PAKETI, evro, komisiona, procentZaSdelka } from "@/lib/site/targovci";

export default async function CeniPage() {
  await samoVlyazal();
  return (
    <>
      <Glava title="💶 Цени и моите %" sub="Цените са без ДДС. До всяка е колко получаваш ти: 10 %, а от 5-ата затворена сделка 12 %." />
      <OtvoriPomoshtnika kam="smetachka">Искаш да сметнеш комисионната си? Питай помощника</OtvoriPomoshtnika>
      <div className="grid gap-4 md:grid-cols-2">
        {PAKETI.map((u) => (
          <Karta key={u.id}>
            <h2 className="text-[18px] font-bold leading-snug">{u.ime}</h2>
            <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--v2-muted)]">{u.kakvo}</p>
            <ul className="mt-4 flex flex-col gap-3 border-t border-[var(--v2-line)] pt-4">
              {(u.niva ?? []).map((n) => (
                <li key={n.suma}>
                  <p className="text-[15px] font-semibold">
                    {evro(n.suma)} <span className="font-normal text-[var(--v2-muted)]">· {n.koga}</span>
                  </p>
                  <p className="text-[16px] font-extrabold" style={{ color: "var(--v2-mint)" }}>
                    твоите {evro(komisiona(n.suma))} · от 5-ата {evro(komisiona(n.suma, procentZaSdelka(PRAG_POVISHENA)))}
                  </p>
                </li>
              ))}
              {u.mesechnoKakvo ? (
                <li>
                  <p className="text-[15px] font-semibold">
                    и {evro(u.mesechno)} на месец <span className="font-normal text-[var(--v2-muted)]">· {u.mesechnoKakvo}</span>
                  </p>
                  <p className="text-[16px] font-extrabold" style={{ color: "var(--v2-mint)" }}>
                    твоите {evro(komisiona(u.mesechno))} на месец, докато клиентът плаща
                  </p>
                </li>
              ) : null}
            </ul>
            <p className="mt-4 text-[14px] leading-relaxed text-[var(--v2-muted)]">
              Срок: {u.srok}. Плащане: {u.plashtane}. {u.sledTova}
            </p>
          </Karta>
        ))}
      </div>
      <Podzaglavie>Сметни си сам</Podzaglavie>
      <Kalkulator />
    </>
  );
}
