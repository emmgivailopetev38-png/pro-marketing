import type { Metadata } from "next";
import { TeamCalendars } from "@/components/booking/TeamCalendars";
import { publicCloserSlots } from "@/lib/team/public-booking";

/**
 * ivailopetev.com/razgovor — „Запишете си разговор“ от презентацията на
 * уебинара. Ивайло (29.11.2026): „само една чиста страница, календар и да се
 * запишат среща“ — без телефона на агента, без карти и обяснения отдолу.
 * Показва се през rewrite в lib/uebinar/domen.ts; адресът остава /razgovor.
 */
export const dynamic = "force-dynamic";
const GEORGI_SLUG = "konsultacia-georgi";

export const metadata: Metadata = {
  title: "Запишете си разговор · Ивайло Петев",
  robots: { index: false, follow: false },
};

export default async function RazgovorPage() {
  // Грешка тук никога не чупи страницата — остава само календарът на Георги.
  const others = (await publicCloserSlots().catch(() => [])).filter((c) => c.slots.length > 0);
  const startWith = others.length && Math.random() < 0.5 ? 1 : 0;
  return (
    <main className="min-h-screen bg-[#030308] text-[#f5f7ff]">
      <div className="mx-auto max-w-5xl px-4 py-10 md:px-8 md:py-14">
        <h1 className="mb-8 text-center font-display text-3xl font-extrabold md:text-4xl">Запишете си разговор</h1>
        <div className="rounded-2xl border border-cyan-500/15 bg-[#0a0a1f]/60 p-2 md:p-4">
          <TeamCalendars
            calLink={`promarketing/${GEORGI_SLUG}`}
            guests={["george.mandadzhiev@gmail.com"]}
            firstName="Георги"
            others={others}
            startWith={startWith}
          />
        </div>
      </div>
    </main>
  );
}
