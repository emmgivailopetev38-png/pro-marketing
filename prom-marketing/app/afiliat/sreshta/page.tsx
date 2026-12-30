import type { Metadata } from "next";
import Link from "next/link";
import { Glava } from "@/components/afiliat/Rama";
import { ZapishiSreshta } from "@/components/afiliat/ZapishiSreshta";
import { samoVlyazal } from "@/lib/afiliat/moyat";
import { chasoveZaPartnyor } from "@/lib/afiliat/sreshta";
import { otkazZaSreshta } from "@/lib/afiliat/sreshta-rules";

/* /afiliat/sreshta · бързо записване по чат (30.12.2026, Ивайло: „И да ги сетват директно по чат“):
   нов човек и час с едно попълване. За вече записан клиент е /afiliat/sreshta/<id>. */

export const metadata: Metadata = { title: "Запиши среща", robots: { index: false, follow: false } };

export default async function NovaSreshtaPage() {
  const a = await samoVlyazal();
  const otkaz = otkazZaSreshta({ proben: a.test, stage: null, followup_status: null, predstoyashta: null });
  const chasove = otkaz
    ? []
    : await chasoveZaPartnyor().catch((e: unknown) => {
        console.error("[afiliat] часовете не се заредиха:", e instanceof Error ? e.message : e);
        return null;
      });
  return (
    <>
      <Glava title="📅 Запиши среща" sub="Човек от чата ти каза „да“. Избираш му час, пишеш името и телефона и срещата е записана. Консултацията е безплатна, онлайн, 60 минути, с консултант от екипа на Ивайло Петев." />
      <p className="mb-6 text-[15.5px]">
        Не знаеш какво да питаш?{" "}
        <Link href="/afiliat/skript" className="font-semibold text-[var(--v2-cyan-2)] underline underline-offset-4">
          Отвори скрипта за чат
        </Link>
      </p>
      <ZapishiSreshta klientId={null} chasove={chasove ?? []} neSeZaredi={chasove === null} otkaz={otkaz} />
    </>
  );
}
