import type { Metadata } from "next";
import { Glava } from "@/components/afiliat/Rama";
import { SkriptChat } from "@/components/afiliat/SkriptChat";
import { CEL_PREZENTACIA, linkoveSPrezentacia } from "@/lib/afiliat/baza";
import { linkUrl } from "@/lib/afiliat/link";
import { samoVlyazal } from "@/lib/afiliat/moyat";
import { chasoveZaPartnyor } from "@/lib/afiliat/sreshta";
import { otkazZaSreshta } from "@/lib/afiliat/sreshta-rules";

/* /afiliat/skript · партньорът работи като сетър по чат (30.12.2026): въпросите един по един,
   отговорите му влизат в следващите съобщения и накрая му записва час, без да излиза от страницата. */

export const metadata: Metadata = { title: "Скрипт за чат", robots: { index: false, follow: false } };

export default async function SkriptPage() {
  const a = await samoVlyazal();
  const otkaz = otkazZaSreshta({ proben: a.test, stage: null, followup_status: null, predstoyashta: null });
  const [linkove, chasove] = await Promise.all([
    linkoveSPrezentacia(a.id),
    chasoveZaPartnyor().catch((e: unknown) => {
      console.error("[afiliat] часовете не се заредиха:", e instanceof Error ? e.message : e);
      return null;
    }),
  ]);
  // Същият избор като в „Материали“: без готов линк влиза началната, после първият.
  const kod = (linkove.find((l) => l.cel === CEL_PREZENTACIA) ?? linkove.find((l) => l.cel === "/") ?? linkove[0])?.kod;
  return (
    <>
      <Glava title="💬 Скрипт за чат" sub="Дръж чата с човека отворен до тази страница. Питаш го по ред, вписваш какво ти е отговорил и накрая му записваш час. Останалото е работа на консултанта." />
      <SkriptChat profil={a.id} az={a.full_name} prezentacia={kod ? linkUrl(kod) : null} chasove={chasove ?? []} neSeZaredi={chasove === null} otkaz={otkaz} />
    </>
  );
}
