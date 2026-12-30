import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { upsertContactAndLog } from "@/lib/contacts/repository";
import { AFILIAT_AKTIVNOST, AFILIAT_IZVOR, AFILIAT_TEST_IZVOR, afiliatIzvorLabel, eAfiliatLiid } from "@/lib/leads/afiliat";
import { notifyTeamNewLead } from "@/lib/team/notify";
import { nameriVBazata, type NameremDublikat } from "@/lib/team/ruchen-liid";
import { routeNewLead } from "@/lib/team/routing";
import type { Afiliat } from "./baza";
import { MAX_ZAPISI_NA_DEN, zakrilaDo } from "./rules";
import { tgPreporaka } from "./saobshtenia";

/* „➕ Запиши клиент“: афилиейтът вписва човек, с когото е говорил. Новият става картон по
   пътя на ръчния лийд (lib/team/ruchen-liid.ts); завареният не се пипа, а чака Ивайло. */

export interface NovKlient {
  ime: string;
  telefon: string;
  phoneKey: string;
  firma: string | null;
  grad: string | null;
  deynost: string | null;
  belezhka: string;
  govoriliNa: string;
  /** Бързото записване: часът се записва веднага след това, затова „звънни му днес“ не тръгва, а се връща като `izvesti`. */
  sledvaChas?: boolean;
}

export type ZapisRezultat = { ok: true; sastoyanie: "priet" | "dublikat"; /** редът в „Моите клиенти“; null, ако не се е записал */ id: string | null; /** само при `sledvaChas`: известието до екипа, ако часът не мине */ izvesti?: () => Promise<void> } | { ok: false; greshka: string };

const NE_MINA = "Записът не мина. Опитай пак след малко.";
const dataBg = (iso: string) => iso.split("-").reverse().join(".");

export async function zapishiKlient(a: Afiliat, d: NovKlient): Promise<ZapisRezultat> {
  if (d.phoneKey === a.phone_key) return { ok: false, greshka: "Това е твоят телефон. Запиши телефона на клиента." };
  const sb = createServiceClient();

  const [{ data: moi, error: moiErr }, { count, error: broiErr }] = await Promise.all([
    sb.from("afiliat_klienti").select("id").eq("afiliat_id", a.id).eq("kak", "forma").eq("phone_key", d.phoneKey).limit(1),
    sb.from("afiliat_klienti").select("id", { count: "exact", head: true }).eq("afiliat_id", a.id).eq("kak", "forma").gte("created_at", new Date(Date.now() - 86_400_000).toISOString()),
  ]);
  if (moiErr || broiErr) {
    console.error("[afiliat] проверката:", (moiErr ?? broiErr)?.message);
    return { ok: false, greshka: NE_MINA };
  }
  if (moi?.length) return { ok: false, greshka: "Вече го записа. Виж го в „Моите клиенти“." };
  if ((count ?? 0) >= MAX_ZAPISI_NA_DEN) return { ok: false, greshka: `Днес стигна ${MAX_ZAPISI_NA_DEN} записа. Продължи утре.` };

  const red = {
    afiliat_id: a.id,
    kak: "forma" as const,
    person: d.ime,
    company: d.firma,
    phone: d.telefon,
    phone_key: d.phoneKey,
    city: d.grad,
    industry: d.deynost,
    belezhka: d.belezhka,
    govorili_na: d.govoriliNa,
    zakrila_do: zakrilaDo(),
  };

  const dublikat = async (contactId: string): Promise<ZapisRezultat> => {
    const { data, error } = await sb.from("afiliat_klienti").insert({ ...red, contact_id: contactId, sastoyanie: "dublikat" }).select("id").single();
    if (error) {
      console.error("[afiliat] дубликатът:", error.message);
      return { ok: false, greshka: NE_MINA };
    }
    await tgPreporaka(a, { vid: "dublikat", ime: d.ime, telefon: d.telefon, firma: d.firma, grad: d.grad, belezhka: d.belezhka, contactId });
    return { ok: true, sastoyanie: "dublikat", id: (data as { id: string } | null)?.id ?? null };
  };

  let zavaren: NameremDublikat | null;
  try {
    zavaren = await nameriVBazata(sb, { telefon: d.telefon, imeil: null });
  } catch (e) {
    console.error("[afiliat] търсенето в CRM-а:", e);
    return { ok: false, greshka: NE_MINA };
  }
  if (zavaren?.vid === "kontakt") return dublikat(zavaren.id);
  // В студения списък фирмата е само име и телефон: човекът е на афилиейта, а Ивайло вижда бележка.
  const vStudenite = zavaren ? `Фирмата е и в студените обаждания (${zavaren.etap}, при ${zavaren.pri}).` : null;

  const t0 = Date.now();
  const izvor = a.test ? AFILIAT_TEST_IZVOR : AFILIAT_IZVOR;
  const c = await upsertContactAndLog({ full_name: d.ime, email: null, phone: d.telefon, company: d.firma, source: izvor, source_ref: a.id, initial_stage: "lead" });
  if (!c.contact_id) return { ok: false, greshka: NE_MINA };
  const contactId = c.contact_id;

  // Надбягване: междувременно друг е създал същия картон → не е нашият.
  const { data: rodeno } = await sb.from("contacts").select("source, source_ref, created_at").eq("id", contactId).maybeSingle();
  const r = rodeno as { source: string; source_ref: string | null; created_at: string } | null;
  if (!r || !eAfiliatLiid(r.source) || r.source_ref !== a.id || Date.parse(r.created_at) < t0 - 10_000) return dublikat(contactId);

  const { data: kl, error: kErr } = await sb.from("afiliat_klienti").insert({ ...red, contact_id: contactId, sastoyanie: "priet" }).select("id").single();
  // 23505 = двойно подаване: първата заявка вече е записала препоръката и е известила екипа.
  if (kErr?.code === "23505") {
    const { data: parvi } = await sb.from("afiliat_klienti").select("id").eq("afiliat_id", a.id).eq("contact_id", contactId).limit(1).maybeSingle();
    return { ok: true, sastoyanie: "priet", id: (parvi as { id: string } | null)?.id ?? null };
  }
  if (kErr) console.error("[afiliat] препоръката не се записа, картонът е", contactId, kErr.message);

  const koi = [a.full_name, a.city, a.phone].filter(Boolean).join(" · ");
  const telo = [`Говорили са на ${dataBg(d.govoriliNa)}.`, d.grad ? `Град: ${d.grad}` : null, d.deynost ? `С какво се занимава: ${d.deynost}` : null, d.belezhka].filter(Boolean).join("\n");
  const [{ error: upErr }, { error: actErr }] = await Promise.all([
    sb.from("contacts").update({ notes: `🤝 От афилиейт ${koi}\n${telo}`, business: d.deynost }).eq("id", contactId),
    sb.from("contact_activities").insert({
      contact_id: contactId,
      activity_type: AFILIAT_AKTIVNOST,
      title: `🤝 Препоръчан от ${koi}`,
      body: telo,
      metadata: { afiliat_id: a.id, afiliat_ime: a.full_name, afiliat_grad: a.city, afiliat_tel: a.phone, kak: "forma" },
      occurred_at: new Date().toISOString(),
      created_by: `Афилиейт ${a.full_name}`,
    }),
  ]);
  if (upErr) console.error("[afiliat] картонът:", upErr.message);
  if (actErr) console.error("[afiliat] активността:", actErr.message);

  const izvestiEkipa = () =>
    notifyTeamNewLead({
      contactId,
      fullName: d.ime,
      email: null,
      phone: d.telefon,
      sourceLabel: afiliatIzvorLabel({ ime: a.full_name, grad: a.city }),
      podzaglavie: d.sledvaChas
        ? `${a.full_name}${a.city ? ` (${a.city})` : ""} говори с човека по чат и той иска среща, но часът не се записа. Звънни му днес и уговорете час.`
        : `${a.full_name}${a.city ? ` (${a.city})` : ""} вече е говорил с човека. Звънни му днес и кажи, че се обаждаш по препоръка.`,
      extra: [
        { label: "Фирма", value: d.firma },
        { label: "Град", value: d.grad },
        { label: "С какво се занимава", value: d.deynost },
        { label: "Какво са си говорили", value: d.sledvaChas ? null : d.belezhka },
      ],
    }).catch(() => {});
  if (!a.test) {
    await routeNewLead(contactId, { split: false }).catch((e) => console.error("[afiliat] разпределянето:", e));
    if (!d.sledvaChas) await izvestiEkipa();
  }
  const zabelezhka = [vStudenite, kErr ? "Препоръката НЕ се записа в профила му, картонът е създаден." : null].filter(Boolean).join(" ");
  await tgPreporaka(a, { vid: "nov", ime: d.ime, telefon: d.telefon, firma: d.firma, grad: d.grad, belezhka: d.belezhka, contactId, zabelezhka });
  return { ok: true, sastoyanie: "priet", id: (kl as { id: string } | null)?.id ?? null, ...(d.sledvaChas && !a.test ? { izvesti: izvestiEkipa } : {}) };
}
