import type { Metadata } from "next";
import Image from "next/image";
import { RazgovorPicker } from "@/components/booking/RazgovorPicker";
import { publicCloserSlots } from "@/lib/team/public-booking";
import { isoToSofiaLocal, sofiaLocalToIso } from "@/lib/team/time";
import { createServiceClient } from "@/lib/supabase/service";
import { NA_ZHIVO_METADATA } from "../obshto";

/**
 * ivailopetev.com/razgovor — „Запази си разговор“ от презентацията на
 * уебинара. Стефчо (29.11, Viber): един календар без избор на оператор —
 * „нека автоматично им избира оператор, не те да си избират“ — и часове
 * само до 72 ч напред. Системата разпределя срещата между консултантите.
 * Показва се през rewrite в lib/uebinar/domen.ts; адресът остава /razgovor.
 * 01.12: зелената тема на фунията (layout.tsx), ?ime= и ?email= предпопълват формата.
 */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: "Стратегическа консултация · Ивайло Петев" },
  description: "Запази си час: гледаме твоята ситуация и правиш първата крачка от плана. Безплатно, по телефона или в Google Meet.",
  robots: { index: false, follow: false },
  icons: NA_ZHIVO_METADATA.icons,
  // Споделен във Viber/WhatsApp, линкът показваше OG картата на promarketing.pw
  // („AI автоматизация за бизнеса“). Тук е фунията на Ивайло — нейната снимка.
  openGraph: {
    title: "Стратегическа консултация · Ивайло Петев",
    description: "Запази си час: гледаме твоята ситуация и правиш първата крачка от плана. Безплатно.",
    images: [{ url: "https://ivailopetev.com/ivailo/og.jpg?v=0312", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Стратегическа консултация · Ивайло Петев",
    images: ["https://ivailopetev.com/ivailo/og.jpg?v=0312"],
  },
};

/** Седмицата почва в понеделник 00:00 софийско време. */
function mondayIso(todayKey: string): string | null {
  const d = new Date(`${todayKey}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return sofiaLocalToIso(`${d.toISOString().slice(0, 10)}T00:00`);
}

/**
 * Колко души са си записали разговор от /razgovor от понеделник насам
 * (bookWithCloser пише „Записа се сам от /razgovor“ в бележките). Грешка → 0 (редът не се показва).
 */
async function weekBookings(todayKey: string): Promise<number> {
  try {
    const from = mondayIso(todayKey);
    if (!from) return 0;
    const { count, error } = await createServiceClient()
      .from("bookings")
      .select("id", { count: "exact", head: true })
      .gte("created_at", from)
      // Бележките не са колона — пише ги upsertBooking в raw_payload JSON-а.
      .ilike("raw_payload->>notes", "%Записа се сам от /razgovor%")
      .not("status", "in", "(cancelled,rejected)");
    return error ? 0 : (count ?? 0);
  } catch {
    return 0;
  }
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function RazgovorPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const todayKey = isoToSofiaLocal(new Date()).slice(0, 10);
  const [siroko, week] = await Promise.all([
    // Грешка тук никога не чупи страницата — показва се празното състояние.
    publicCloserSlots(undefined, { all: true, maxHours: 336 }).catch(() => []),
    weekBookings(todayKey),
  ]);
  // Стефчо (29.11): часове само 72 ч напред. Ивайло (02.12): „винаги да може да
  // избере час“ → паднат ли свободните под 6, прозорецът сам се разширява (7 → 14 дни).
  const rezh = (h: number) => {
    const cut = Date.now() + h * 3_600_000;
    return siroko.map((c) => ({
      ...c,
      slots: c.slots.filter((s) => {
        const iso = sofiaLocalToIso(s);
        return !!iso && new Date(iso).getTime() <= cut;
      }),
    }));
  };
  const broiSlotove = (cs: typeof siroko) => cs.reduce((n, c) => n + c.slots.length, 0);
  let horizontDni = 3;
  let allClosers = rezh(72);
  if (broiSlotove(allClosers) < 6) {
    const poShiroko = rezh(168);
    if (broiSlotove(poShiroko) > broiSlotove(allClosers)) {
      allClosers = poShiroko;
      horizontDni = 7;
    }
  }
  if (broiSlotove(allClosers) < 6 && broiSlotove(siroko) > broiSlotove(allClosers)) {
    allClosers = siroko;
    horizontDni = 14;
  }
  const closers = allClosers.filter((c) => c.slots.length > 0);
  const ime = one(sp.ime).trim().slice(0, 120);
  const email = one(sp.email).trim().slice(0, 200);

  return (
    <main className="rz-main">
      <header className="rz-head">
        <div className="rz-col rz-head-in">
          <Image src="/images/ivailo/IMG_7318.jpeg" alt="Ивайло Петев" width={88} height={88} sizes="88px" className="rz-avatar" priority />
          <p className="rz-eyebrow">Обучението „Допълнителен доход с AI“ · следващата стъпка</p>
          <h1 className="rz-h1">Стратегическата ти консултация</h1>
          <p className="rz-lead">Гледаме твоята ситуация и правиш първата крачка от плана, на живо с екипа. Безплатно, по телефона или в Google Meet.</p>
          {week >= 5 ? <p className="rz-count">Тази седмица {week} души кандидатстваха за консултация</p> : null}
        </div>
      </header>
      <div className="rz-col">
        <RazgovorPicker closers={closers} todayKey={todayKey} horizontDni={horizontDni} prefillName={ime} prefillEmail={email} />
      </div>
    </main>
  );
}
