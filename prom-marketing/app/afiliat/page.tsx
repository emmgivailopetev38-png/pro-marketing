import Link from "next/link";
import { KlientKarta, Sumite } from "@/components/afiliat/Klienti";
import { Glava, Karta, Podzaglavie } from "@/components/afiliat/Rama";
import { SpodeliLink } from "@/components/afiliat/Spodeli";
import { Vhodna } from "@/components/afiliat/Vhodna";
import { segashen } from "@/lib/afiliat/baza";
import { linkUrl } from "@/lib/afiliat/link";
import { moyatPregled } from "@/lib/afiliat/moyat";
import { REDAT_ZA_PARITE } from "@/lib/afiliat/rules";

export default async function AfiliatPage() {
  const a = await segashen();
  if (!a) return <Vhodna />;
  const p = await moyatPregled(a);
  const etiketi = new Map(p.linkove.map((l) => [l.id, l.etiket ?? l.cel]));
  return (
    <>
      <Glava title={`Здравей, ${a.full_name.split(" ")[0]}`} sub="Тук са парите ти и клиентите, които си ни препоръчал. Статусът се обновява сам, щом екипът ни се чуе с човека." />
      <Sumite smetka={p.smetka} vPregovori={p.vPregovori} />
      <p className="mt-3 text-[14px] text-[var(--v2-muted)]">{REDAT_ZA_PARITE}</p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Link href="/afiliat/zapishi" className="v2-btn v2-btn-primary is-lg justify-center">
          ➕ Запиши клиент
        </Link>
        <Link href="/afiliat/materiali" className="v2-btn is-lg justify-center">
          📦 Материали за споделяне
        </Link>
      </div>

      {p.linkove[0] ? (
        <>
          <Podzaglavie>🔗 Твоят линк</Podzaglavie>
          <Karta>
            <p className="v2-mono mb-3 break-all text-[15px] text-[var(--v2-cyan-2)]">{linkUrl(p.linkove[0].kod)}</p>
            <SpodeliLink kod={p.linkove[0].kod} />
          </Karta>
        </>
      ) : null}

      <Podzaglavie>📋 Последните ти клиенти</Podzaglavie>
      {p.klienti.length ? (
        <div className="grid gap-3 md:grid-cols-2">
          {p.klienti.slice(0, 4).map((k) => (
            <KlientKarta key={k.id} k={k} link={k.link_id ? etiketi.get(k.link_id) : null} />
          ))}
        </div>
      ) : (
        <p className="text-[15.5px] text-[var(--v2-muted)]">Още няма. Запиши първия човек, с когото си говорил, или пусни линка си в група.</p>
      )}
    </>
  );
}
