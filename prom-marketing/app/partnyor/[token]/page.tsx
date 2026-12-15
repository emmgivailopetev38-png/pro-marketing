import { notFound } from "next/navigation";
import { loadPartnerData, partnerByToken, touchPartner } from "@/lib/partnyor/repository";
import { isValidToken } from "@/lib/partnyor/rules";
import { PartnyorApp } from "@/components/partnyor/PartnyorApp";
import { PT_CSS } from "@/components/partnyor/stil";

export const dynamic = "force-dynamic";

/**
 * /partnyor/<token> — порталът на външния партньор (15.12.2026, първата: Камелия).
 * ⛔ Изолиран: партньорът не е в екипа, фирмите му не са в CRM-а, говори само с Ивайло.
 * Невалиден или спрян линк → 404.
 */
export default async function PartnyorPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!isValidToken(token)) notFound();
  const partner = await partnerByToken(token);
  if (!partner) notFound();
  const data = await loadPartnerData(partner);
  await touchPartner(partner);
  return (
    <div className="pt-root">
      <style dangerouslySetInnerHTML={{ __html: PT_CSS }} />
      <PartnyorApp token={token} data={data} />
    </div>
  );
}
