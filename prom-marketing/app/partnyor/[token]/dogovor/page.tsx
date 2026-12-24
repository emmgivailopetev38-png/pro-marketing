import { notFound } from "next/navigation";
import { loadPartnerData, partnerByToken } from "@/lib/partnyor/repository";
import { PLASHTANE_VID, UUID_RE, isValidToken, type PlashtaneVid } from "@/lib/partnyor/rules";
import { DOGOVOR_VIDOVE, IZPALNITEL, dogovorChlenove, eDogovorVid, vidZaUsluga, type DogovorVazlozhitel, type DogovorVid } from "@/lib/partnyor/tekstove";
import { USLUGI, evro } from "@/lib/site/targovci";
import { imeNaUsluga } from "@/lib/partnyor/narachnik";
import { PechatButon } from "@/components/partnyor/PechatButon";

export const dynamic = "force-dynamic";

/**
 * /partnyor/<token>/dogovor?lead=<id> — примерен договор за услуга, попълнен с
 * данните на фирмата (и с последното искане за проформа/линк, ако има).
 * Печат → PDF от браузъра. Окончателният договор се потвърждава от Ивайло.
 */

const CSS = `
body{background:#fff}
.dg{max-width:780px;margin:0 auto;padding:28px 22px 60px;color:#111;font:400 15px/1.6 Georgia,"Times New Roman",serif;background:#fff}
.dg h1{font-size:22px;text-align:center;margin:12px 0 4px}
.dg .sub{text-align:center;color:#555;margin:0 0 20px}
.dg .warn{border:1px dashed #b45309;color:#92400e;background:#fffbeb;padding:8px 12px;border-radius:8px;font:600 13px/1.4 system-ui,sans-serif;text-align:center}
.dg h2{font-size:16px;margin:18px 0 4px}
.dg p{margin:4px 0}
.dg .strani{display:grid;gap:12px;margin-top:16px}
.dg .podpisi{display:grid;grid-template-columns:1fr 1fr;gap:28px;margin-top:44px}
.dg .podpisi div{border-top:1px solid #111;padding-top:6px;font-size:14px}
.dg-print{display:block;margin:0 auto 16px;font:600 16px/1 system-ui,sans-serif;padding:14px 20px;border-radius:12px;border:0;background:#0b1020;color:#fff;cursor:pointer}
@media print{.dg-print{display:none}.dg{padding:0}}
`;

const L = "____________________";

export default async function DogovorPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ lead?: string | string[]; vid?: string | string[] }> }) {
  const { token } = await params;
  if (!isValidToken(token)) notFound();
  const partner = await partnerByToken(token);
  if (!partner) notFound();
  const q = await searchParams;
  const leadId = Array.isArray(q.lead) ? q.lead[0] : q.lead;
  const vidParam = Array.isArray(q.vid) ? q.vid[0] : q.vid;
  let vid: DogovorVid = eDogovorVid(vidParam) ? vidParam : "izrabotka";

  let v: DogovorVazlozhitel = { firma: "", eik: "", mol: "", adres: "", email: "", telefon: "", usluga: "", suma: "", vid: "" };
  if (leadId && UUID_RE.test(leadId)) {
    const data = await loadPartnerData(partner);
    const lead = data.leads.find((l) => l.id === leadId);
    if (!lead) notFound();
    const plat = data.activities.find((a) => a.lead_id === lead.id && a.kind === "payment_request")?.meta as Record<string, unknown> | undefined;
    const str = (k: string) => (typeof plat?.[k] === "string" ? (plat[k] as string) : "");
    const usl = USLUGI.find((u) => u.id === str("usluga"));
    if (!eDogovorVid(vidParam) && usl) vid = vidZaUsluga(usl.id);
    // Маркетингът е с месечна такса 1 800 €: не излиза с члена „Поддръжка 50 €“, дори видът да е избран на ръка.
    if (usl?.id === "marketing" && vid === "izrabotka") vid = "marketing";
    // И обратното: искане за друга услуга не излиза с таксата за маркетинга.
    if (usl && usl.id !== "marketing" && vid === "marketing") vid = vidZaUsluga(usl.id);
    const suma = typeof plat?.suma === "number" ? plat.suma : lead.deal_value_eur;
    const plVid = str("vid") as PlashtaneVid;
    v = {
      firma: str("firma") || lead.company,
      eik: str("eik"),
      mol: str("mol") || lead.person || "",
      adres: str("adres"),
      email: str("email") || lead.email || "",
      telefon: lead.phone ?? "",
      usluga: usl ? imeNaUsluga(usl) : "",
      suma: suma ? evro(suma).replace(" €", "") : "",
      vid: Object.hasOwn(PLASHTANE_VID, plVid) ? `с ${PLASHTANE_VID[plVid].toLowerCase()}` : "",
    };
  }

  const dnes = new Date().toLocaleDateString("bg-BG", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Europe/Sofia" });

  return (
    <div className="dg">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <PechatButon />
      <p className="warn">Примерен договор. Окончателният се потвърждава от Ивайло.</p>
      <h1>{DOGOVOR_VIDOVE[vid].zaglavie}</h1>
      <p className="sub">Днес, {dnes.replace(/\s*г\.?$/, "")} г., между:</p>

      <div className="strani">
        <p>
          <b>{IZPALNITEL.ime}</b>, ЕИК {IZPALNITEL.eik}, ДДС № {IZPALNITEL.dds}, със седалище и адрес на управление {IZPALNITEL.adres}, представлявано от {IZPALNITEL.predstavlyavano}, наричано по-долу <b>Изпълнител</b>,
        </p>
        <p>и</p>
        <p>
          <b>{v.firma || L}</b>, ЕИК {v.eik || L}, с адрес {v.adres || L}, представлявано от {v.mol || L}, имейл {v.email || L}, телефон {v.telefon || L}, наричано по-долу <b>Възложител</b>,
        </p>
        <p>се сключи този договор:</p>
      </div>

      {dogovorChlenove(v, vid).map((c) => (
        <div key={c.zaglavie}>
          <h2>{c.zaglavie}</h2>
          <p>{c.tekst}</p>
        </div>
      ))}

      <div className="podpisi">
        <div>
          За Изпълнителя:
          <br />
          {IZPALNITEL.predstavlyavano}
        </div>
        <div>
          За Възложителя:
          <br />
          {v.mol || ""}
        </div>
      </div>
    </div>
  );
}
