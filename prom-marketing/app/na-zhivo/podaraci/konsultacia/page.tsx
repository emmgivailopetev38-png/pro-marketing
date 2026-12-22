import { Panel3D } from "@/components/scena3d/Glava3D";
import type { Metadata } from "next";
import { TombolaPicker } from "@/components/booking/TombolaPicker";
import { tombolaSlots } from "@/lib/team/tombola-konsultacia";

/**
 * 🎟 Томболата от обучението (29.11.2026): тримата печеливши избират час за
 * 30 минути лично с Ивайло. Ивайло: „само след обяд… до сряда“. Чистият адрес
 * е ivailopetev.com/podaraci/konsultacia (rewrite в lib/uebinar/domen.ts).
 */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Безплатната консултация · Томболата",
  robots: { index: false, follow: false },
};

export default async function Page() {
  const days = await tombolaSlots().catch(() => []);
  return (
    <main className="min-h-screen bg-[#030308] text-[#f5f7ff]">
      <div className="mx-auto max-w-3xl px-4 py-10 md:px-8 md:py-14">
        <p className="text-center text-5xl">🎟️</p>
        <h1 className="mt-4 text-center font-display text-3xl font-extrabold md:text-4xl">Честито! Печелиш 30 минути с Ивайло</h1>
        <p className="mx-auto mt-3 max-w-xl text-center text-[#a5b0c8]">
          Ти си от тримата изтеглени на обучението. Избери си час (следобед, до сряда) и попълни телефона, с който се записа — по него те познаваме.
        </p>
        <div className="mt-8 rounded-2xl border border-amber-500/20 bg-[#0a0a1f]/60 p-2 md:p-4">
          <TombolaPicker days={days} />
        </div>
        <Panel3D vid="sreshta" ton="tamno" className="!my-8" />
        <p className="mt-6 text-center text-sm text-[#5a6480]">Правим заедно твоя план за първия клиент. Нищо не се продава на тази среща.</p>
      </div>
    </main>
  );
}
