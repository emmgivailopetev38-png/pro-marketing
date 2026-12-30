import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Glava } from "@/components/afiliat/Rama";
import { ZapishiSreshta } from "@/components/afiliat/ZapishiSreshta";
import { samoVlyazal } from "@/lib/afiliat/moyat";
import { eUuid } from "@/lib/afiliat/rules";
import { chasoveZaPartnyor, zaSreshta } from "@/lib/afiliat/sreshta";
import { otkazZaSreshta } from "@/lib/afiliat/sreshta-rules";

/* /afiliat/sreshta/<ред в afiliat_klienti> · партньорът запазва час на свой клиент (30.12.2026).
   Чужд, неприет или дошъл през линк клиент → обратно към „Моите клиенти“. */

export const metadata: Metadata = { title: "Запиши среща", robots: { index: false, follow: false } };

export default async function SreshtaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const a = await samoVlyazal();
  const z = eUuid(id) ? await zaSreshta(a, id) : null;
  if (!z) redirect("/afiliat/klienti");
  const { klient, kontakt, predstoyashta } = z;
  const otkaz = otkazZaSreshta({ proben: a.test, stage: kontakt.stage, followup_status: kontakt.followup_status, predstoyashta: predstoyashta?.slot ?? null });
  const chasove = otkaz
    ? []
    : await chasoveZaPartnyor().catch((e: unknown) => {
        console.error("[afiliat] часовете не се заредиха:", e instanceof Error ? e.message : e);
        return null;
      });
  return (
    <>
      <Glava title="📅 Запиши среща" sub={`Безплатна консултация за ${klient.person}: онлайн, 60 минути, с консултант от екипа на Ивайло Петев. Избираш ден и час, а ние влизаме в срещата.`} />
      <ZapishiSreshta klientId={klient.id} ime={klient.person} chasove={chasove ?? []} neSeZaredi={chasove === null} otkaz={otkaz} veche={predstoyashta?.moya ? predstoyashta : null} />
    </>
  );
}
