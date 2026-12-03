import type { Metadata } from "next";
import { RazgovorPicker } from "@/components/booking/RazgovorPicker";
import { publicCloserSlots } from "@/lib/team/public-booking";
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
  return (
    <main className="min-h-screen bg-[#030308] text-[#f5f7ff]">
      <div className="mx-auto max-w-5xl px-4 py-10 md:px-8 md:py-14">
        <h1 className="mb-8 text-center font-display text-3xl font-extrabold md:text-4xl">Запишете си разговор</h1>
        <div className="rounded-2xl border border-cyan-500/15 bg-[#0a0a1f]/60 p-2 md:p-4">
          <RazgovorPicker closers={closers} />
        </div>
      </div>
    </main>
  );
}
