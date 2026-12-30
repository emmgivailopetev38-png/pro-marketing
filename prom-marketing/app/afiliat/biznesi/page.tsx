import { BiznesiEkran } from "@/components/afiliat/BiznesiEkran";
import { Glava } from "@/components/afiliat/Rama";
import { CEL_PREZENTACIA, CEL_SRESHTA, ETIKET_SRESHTA, linkoveSPrezentacia } from "@/lib/afiliat/baza";
import { linkUrl } from "@/lib/afiliat/link";
import { samoVlyazal } from "@/lib/afiliat/moyat";

export default async function BiznesiPage() {
  const linkove = await linkoveSPrezentacia((await samoVlyazal()).id);
  const kodZa = (cel: string) => linkove.find((l) => l.cel === cel)?.kod;
  // Същият избор като в „Материали“: без готов линк влиза началната, после първият.
  const prezentacia = kodZa(CEL_PREZENTACIA) ?? kodZa("/") ?? linkove[0]?.kod;
  const sreshta = linkove.find((l) => l.cel === CEL_SRESHTA && l.etiket === ETIKET_SRESHTA)?.kod ?? kodZa(CEL_SRESHTA);
  const kodove: Record<string, string> = {};
  for (const l of linkove) kodove[l.cel] ??= l.kod;
  return (
    <>
      <Glava title="🎯 Кои бизнеси да търсиш" sub="Избери бранш и прати първото съобщение, то е без линк. Каже ли човекът „да“, пращаш линка за среща." />
      <BiznesiEkran d={{ prezentacia: prezentacia ? linkUrl(prezentacia) : null, sreshta: sreshta ? linkUrl(sreshta) : null, kodove }} />
    </>
  );
}
