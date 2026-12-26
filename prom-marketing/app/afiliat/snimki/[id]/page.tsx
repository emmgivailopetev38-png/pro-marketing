import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Glava, Karta } from "@/components/afiliat/Rama";
import { segashen } from "@/lib/afiliat/baza";
import { broiSnimki, dataSofia, kratkoIme } from "@/lib/afiliat/rules";
import { belezhkaSasSnimki } from "@/lib/afiliat/snimki";
import { partnerContactScope } from "@/lib/team/messages";
import { getTeamActor } from "@/lib/team/session";

/* /afiliat/snimki/<бележка> · снимките и скрийншотите към една бележка за бизнеса (26.12.2026).
   Линкът стои в картона на клиента и в известието до Ивайло. Отваря я Ивайло, човек от екипа
   (щом бележката е в картона) или афилиейтът, който я е писал. За всеки друг страницата липсва. */

export const metadata: Metadata = { title: "Снимки към бележката", robots: { index: false, follow: false } };

type Props = { params: Promise<{ id: string }> };

const LINK = "font-semibold text-[var(--v2-cyan-2)] underline underline-offset-4";

export default async function SnimkiKamBelezhka({ params }: Props) {
  const { id } = await params;
  const [ekip, a] = await Promise.all([getTeamActor(), segashen()]);
  if (!ekip && !a) {
    return (
      <>
        <Glava title="Снимки към бележката" sub="Виждат се след вход." />
        <Karta>
          <p className="text-[15.5px] leading-relaxed">
            От екипа си:{" "}
            <Link href="/ekip" className={LINK}>
              влез в екипната част
            </Link>{" "}
            и отвори линка пак.
          </p>
          <p className="mt-2 text-[15.5px] leading-relaxed">
            Бележката е твоя:{" "}
            <Link href="/afiliat/vhod" className={LINK}>
              влез в профила си
            </Link>
            .
          </p>
        </Karta>
      </>
    );
  }
  const b = await belezhkaSasSnimki(id);
  if (!b) notFound();
  // Човек от външна фирма вижда само клиентите от своя обхват; за нашите обхватът е null.
  const obhvat = ekip?.kind === "member" && b.v_kartona ? await partnerContactScope(ekip) : null;
  const otEkipa = ekip?.kind === "owner" || (ekip?.kind === "member" && b.v_kartona && (obhvat === null || (!!b.contact_id && obhvat.has(b.contact_id))));
  if (!otEkipa && a?.id !== b.afiliat_id) notFound();
  // Афилиейтът вижда клиента както в „Моите клиенти“: дошлият през линк е само „Иван П.“, без фирма.
  const skrit = !otEkipa && b.kak === "link";
  const klient = skrit ? kratkoIme(b.klient) : b.klient;
  const firma = skrit ? null : b.firma;

  const koi = [b.afiliat, b.grad].filter(Boolean).join(", ");
  return (
    <>
      <Glava title={[klient, firma].filter(Boolean).join(" · ") || "Снимки към бележката"} sub={`Бележка от ${koi || "афилиейт"} · ${dataSofia(b.created_at)}${b.snimki.length ? ` · ${broiSnimki(b.snimki.length)}` : ""}`} />
      {b.tekst ? (
        <Karta className="mb-4 max-w-[760px]">
          <p className="whitespace-pre-line break-words text-[15.5px] leading-relaxed">{b.tekst}</p>
        </Karta>
      ) : null}
      {b.snimki.length ? (
        <ul className="grid max-w-[760px] gap-4">
          {b.snimki.map((sn, i) => (
            <li key={sn.id}>
              <a href={sn.url} target="_blank" rel="noopener noreferrer" aria-label={`Отвори снимка ${i + 1} в цял размер`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={sn.url} alt={`Снимка ${i + 1} към бележката`} className="w-full rounded-xl border border-[var(--v2-line)] bg-white" />
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[15px] text-[var(--v2-muted)]">Към тази бележка няма снимки.</p>
      )}
    </>
  );
}
