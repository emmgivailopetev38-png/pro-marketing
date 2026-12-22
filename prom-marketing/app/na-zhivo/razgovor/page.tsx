import { Glava3D, Panel3D } from "@/components/scena3d/Glava3D";
import type { Metadata } from "next";
import { RazgovorPicker } from "@/components/booking/RazgovorPicker";
import { publicCloserSlots } from "@/lib/team/public-booking";
import { KRATKI_OTZIVI_TEKST, kratkiOtzivi } from "@/lib/uebinar/otzivi-kratki";
import { NA_ZHIVO_METADATA } from "../obshto";

/**
 * ivailopetev.com/razgovor — „Запишете си разговор“ от презентацията на
 * уебинара. Стефчо (29.11, Viber): един календар без избор на оператор —
 * „нека автоматично им избира оператор, не те да си избират“ — и часове
 * само до 72 ч напред. Системата разпределя срещата между консултантите.
 * Показва се през rewrite в lib/uebinar/domen.ts; адресът остава /razgovor.
 */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Запишете си разговор · Ивайло Петев",
  description: "Запазете си час за разговор: гледаме вашата ситуация и правите първата крачка. Безплатно, по телефона или в Google Meet.",
  robots: { index: false, follow: false },
  icons: NA_ZHIVO_METADATA.icons,
  // Споделен във Viber/WhatsApp, линкът показва снимката на фунията, не общата на promarketing.pw.
  openGraph: {
    title: "Запишете си разговор · Ивайло Петев",
    description: "Запазете си час: гледаме вашата ситуация и правите първата крачка. Безплатно.",
    images: [{ url: "https://ivailopetev.com/ivailo/og.jpg?v=0312", width: 1200, height: 630 }],
  },
};

export default async function RazgovorPage() {
  // Грешка тук никога не чупи страницата — показва се „часовете се изчерпаха“.
  // Ивайло (03.12, преди уебинара): следващите 6 дни по графиците на екипа,
  // както са си ги отбелязали (съботата на втория клоузър влиза; неделя никой
  // не е отбелязал, затова я няма). Падна maxHours:72, което режеше до 2 дни.
  const posleden = new Date(Date.now() + 6 * 86_400_000).toISOString().slice(0, 10);
  const closers = (await publicCloserSlots(undefined, { all: true }).catch(() => []))
    .map((c) => ({ ...c, slots: c.slots.filter((s) => s.slice(0, 10) <= posleden) }))
    .filter((c) => c.slots.length > 0);
  // Видео отзивите под календара (Ивайло, 04.12.2026) — общи с /konsultacia (lib/uebinar/otzivi-kratki.ts).
  const otzivi = kratkiOtzivi();
  return (
    <main className="min-h-screen bg-[#030308] text-[#f5f7ff]">
      <div className="mx-auto max-w-5xl px-4 py-10 md:px-8 md:py-14">
        <h1 className="mb-8 text-center font-display text-3xl font-extrabold md:text-4xl">Запишете си разговор</h1>
        <div className="rounded-2xl border border-cyan-500/15 bg-[#0a0a1f]/60 p-2 md:p-4">
          <RazgovorPicker closers={closers} />
        </div>

        <Panel3D vid="sreshta" ton="tamno" className="!mt-8 max-[899px]:!hidden" />

        {otzivi.length > 0 && (
          <section className="mt-12" aria-labelledby="otzivi-zaglavie">
            <Glava3D vid="otziv" ton="tamno">
              <h2 id="otzivi-zaglavie" className="text-center font-display text-2xl font-extrabold md:text-3xl">
                {KRATKI_OTZIVI_TEKST.title}
              </h2>
              <p className="mt-2 text-center text-sm text-[#f5f7ff]/60">{KRATKI_OTZIVI_TEKST.sub}</p>
            </Glava3D>
            <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
              {otzivi.map((o) => (
                <figure key={o.id} className="flex flex-col gap-2 rounded-2xl border border-cyan-500/15 bg-[#0a0a1f]/60 p-2 md:p-3">
                  <p className="min-h-[3.75em] text-sm font-bold leading-snug md:text-base">{o.kontekst}</p>
                  <video
                    controls
                    preload="none"
                    playsInline
                    poster={o.poster}
                    src={o.src}
                    className="aspect-[9/16] w-full rounded-xl bg-black object-cover"
                  />
                  <figcaption className="flex flex-col text-xs leading-snug md:text-sm">
                    <strong>{o.koi}</strong>
                    <span className="text-[#f5f7ff]/60">{o.usluga}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}
        {/* Телефон: отзивите са веднага под часовете, макетът е накрая. */}
        <Panel3D vid="sreshta" ton="tamno" className="is-samo-tel !mt-8" />
      </div>
    </main>
  );
}
