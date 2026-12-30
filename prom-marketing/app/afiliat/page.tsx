import Link from "next/link";
import { KlientKarta, Sumite } from "@/components/afiliat/Klienti";
import { Glava, Karta, Podzaglavie } from "@/components/afiliat/Rama";
import { SpodeliLink, SpodeliTekst } from "@/components/afiliat/Spodeli";
import { Vhodna } from "@/components/afiliat/Vhodna";
import { CEL_SRESHTA, ETIKET_SRESHTA, ePrezentacia, segashen } from "@/lib/afiliat/baza";
import { linkUrl } from "@/lib/afiliat/link";
import { moyatPregled } from "@/lib/afiliat/moyat";
import { REDAT_ZA_PARITE } from "@/lib/afiliat/rules";
import { evro } from "@/lib/site/targovci";

export default async function AfiliatPage() {
  const a = await segashen();
  if (!a) return <Vhodna />;
  const p = await moyatPregled(a);
  const etiketi = new Map(p.linkove.map((l) => [l.id, l.etiket ?? l.cel]));
  const sreshta = p.linkove.find((l) => l.cel === CEL_SRESHTA && l.etiket === ETIKET_SRESHTA) ?? null;
  const prezentacia = p.linkove.find((l) => ePrezentacia(l.cel)) ?? null;
  const kamSaita = p.linkove.find((l) => !ePrezentacia(l.cel) && l.cel !== CEL_SRESHTA) ?? null;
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

      {sreshta ? (
        <>
          <Podzaglavie>📅 Линк за среща</Podzaglavie>
          <Karta>
            <p className="mb-3 max-w-[70ch] text-[15px] leading-relaxed text-[var(--v2-muted)]">За човек, който вече ти каза „да“. Води го право към календара и той сам си избира ден и час за безплатната консултация. Запише ли се оттам и още не е говорил с нас, излиза в „Моите клиенти“ като твой.</p>
            <p className="v2-mono break-all text-[15px] text-[var(--v2-cyan-2)]">{linkUrl(sreshta.kod)}</p>
            <SpodeliTekst tekst={linkUrl(sreshta.kod)} />
          </Karta>
        </>
      ) : null}

      {prezentacia ? (
        <>
          <Podzaglavie>📊 Моята презентация</Podzaglavie>
          <Karta>
            <p className="mb-3 max-w-[70ch] text-[15px] leading-relaxed text-[var(--v2-muted)]">За човек, който първо иска да види какво правим. И там има календар, в който сам си избира ден и час. Записаният през този линк също се води твой.</p>
            <p className="v2-mono mb-3 break-all text-[15px] text-[var(--v2-cyan-2)]">{linkUrl(prezentacia.kod)}</p>
            <SpodeliLink kod={prezentacia.kod} />
          </Karta>
        </>
      ) : null}

      {kamSaita ? (
        <>
          <Podzaglavie>🔗 Твоят линк към сайта</Podzaglavie>
          <Karta>
            <p className="v2-mono mb-3 break-all text-[15px] text-[var(--v2-cyan-2)]">{linkUrl(kamSaita.kod)}</p>
            <SpodeliLink kod={kamSaita.kod} />
          </Karta>
        </>
      ) : null}

      <Podzaglavie>👥 Моят екип</Podzaglavie>
      <Karta>
        <p className="text-[17px] font-bold">{p.ekip.length === 0 ? "Още нямаш хора в екипа" : p.ekip.length === 1 ? "1 човек в екипа ти" : `${p.ekip.length} души в екипа ти`}</p>
        <p className="mb-3 mt-1 max-w-[70ch] text-[15px] leading-relaxed text-[var(--v2-muted)]">
          Можеш да каниш хора, които също препоръчват клиенти, и да следиш как върви всеки от тях.{p.smetka.otEkipa > 0 ? ` Досега от екипа ти: ${evro(p.smetka.otEkipa)}.` : ""}
        </p>
        <Link href="/afiliat/ekip" className="v2-btn">
          {p.ekip.length ? "Отвори екипа" : "Покани първия човек"}
        </Link>
      </Karta>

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
