import Link from "next/link";
import { KlientKarta, Sumite } from "@/components/afiliat/Klienti";
import { OtvoriPomoshtnika } from "@/components/afiliat/pomoshtnik/OtvoriPomoshtnika";
import { Glava, Podzaglavie } from "@/components/afiliat/Rama";
import { moyatPregled, samoVlyazal } from "@/lib/afiliat/moyat";
import { REDAT_ZA_PARITE } from "@/lib/afiliat/rules";
import { evro } from "@/lib/site/targovci";

export default async function KlientiPage() {
  const p = await moyatPregled(await samoVlyazal());
  const etiketi = new Map(p.linkove.map((l) => [l.id, l.etiket ?? l.cel]));
  return (
    <>
      <Glava title="📋 Моите клиенти" sub={REDAT_ZA_PARITE} />
      <OtvoriPomoshtnika kam="statusi">Не знаеш какво значи някой статус? Питай помощника</OtvoriPomoshtnika>
      <Link href="/afiliat/sreshta" className="v2-btn mb-5" style={{ padding: "13px 18px", fontSize: 14.5 }}>
        📅 Запиши среща на нов човек
      </Link>
      <Sumite smetka={p.smetka} vPregovori={p.vPregovori} />
      <div className="mt-6 grid gap-3 md:grid-cols-2">
        {p.klienti.map((k) => (
          <KlientKarta key={k.id} k={k} link={k.link_id ? etiketi.get(k.link_id) : null} />
        ))}
      </div>
      {p.klienti.length === 0 ? (
        <Link href="/afiliat/zapishi" className="v2-btn v2-btn-primary is-lg justify-center">
          ➕ Запиши първия си клиент
        </Link>
      ) : null}
      {p.dvizhenia.length ? (
        <>
          <Podzaglavie>Движения по сметката</Podzaglavie>
          <ul className="flex flex-col gap-2 text-[15px]">
            {p.dvizhenia.map((d) => (
              <li key={d.id} className="flex flex-wrap justify-between gap-2 border-b border-[var(--v2-line)] py-2">
                <span className="text-[var(--v2-muted)]">
                  {d.na_data.split("-").reverse().join(".")} · {d.vid === "izplashtane" ? "✅ Изплатено" : "➕ Начислено"}
                  {d.belezhka ? ` · ${d.belezhka}` : ""}
                </span>
                <b>{evro(d.suma_eur)}</b>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </>
  );
}
