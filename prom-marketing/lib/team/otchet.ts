import "server-only";
import { allRows } from "@/lib/supabase/all-rows";
import { createServiceClient } from "@/lib/supabase/service";
import { toEur } from "@/lib/crm/fx";
import { dashGranici, loadDashMaterial, type DashMaterial } from "./dashboard";
import { dashPeriod } from "./dashboard-rules";
import type { DashChovek } from "./dashboard-types";
import { listMembers } from "./repository";
import type { Viewer } from "./manager-rules";
import { OWNER_REF } from "./napredak-rules";
import type { TeamActor } from "./session";
import {
  NULA_CLOSER,
  NULA_SETTER,
  avtoZaPeriod,
  dniZaIzgled,
  dnesSofia,
  eShef,
  eodLenta,
  izgledDen,
  izgledDnevnik,
  izgledMesec,
  izgledSedmica,
  parseOtchetVid,
  prozorecMs,
  vidZaRolya,
  zapisOtReda,
  type DenDanni,
  type EodForma,
  type EodLenta,
  type EodVid,
  type EodZapis,
  type OtchetDanni,
  type OtchetGledasht,
  type TablicaChisla,
} from "./otchet-rules";

/**
 * „Отчет EOD“ (/ekip/otchet, 11.12.2026) — четенето и записът. Правилата са в otchet-rules.ts.
 *
 * Автоматичните числа идват от loadDashMaterial + buildDashboard — същото четене и същите
 * правила като „Табло“ (lib/team/dashboard.ts), затова за същия човек и период са същите.
 * Дописаното от човека е в ekip_eod (миграция 20261211130000_ekip_eod.sql), само през сървъра.
 * Няма ли още таблицата — числата се виждат, а записът казва, че модулът не е включен в базата.
 */

const NA_ZAYAVKA = 150;
const POLETA = "chovek_key, member_id, den, vid, messages_sent, cash_collected, revenue_generated, rating, objections, struggles, created_by, updated_at";
/** + бележката и знакът „от таблицата“ (миграция 20261211160000_ekip_eod_sheet.sql) */
const POLETA_SHEET = `${POLETA}, notes, sheet_synced_at`;

export function gledashtOt(actor: TeamActor): OtchetGledasht {
  return actor.kind === "owner" ? { kind: "owner", key: OWNER_REF.key } : { kind: "member", key: actor.member.slug, role: actor.member.role, org: actor.member.org ?? null };
}

export function viewerOt(actor: TeamActor): Viewer {
  return actor.kind === "owner" ? { kind: "owner" } : { kind: "member", member: actor.member };
}

function nyamaTablica(code: string | undefined): boolean {
  return code === "42P01" || code === "PGRST205";
}

/** Отчетите за дните [ot, do]. vklyuchena = false, ако таблицата още я няма. */
export async function loadEodZapisi(ot: string, doD: string): Promise<{ zapisi: EodZapis[]; vklyuchena: boolean }> {
  try {
    const sb = createServiceClient();
    let r = await allRows<Record<string, unknown>>((from, to) =>
      sb.from("ekip_eod").select(POLETA_SHEET).gte("den", ot).lte("den", doD).order("den", { ascending: true }).order("chovek_key", { ascending: true }).range(from, to)
    );
    // Миграцията за таблицата на Рей още не е приложена → без бележката (колоната я няма).
    if (r.error && /column .*(notes|sheet_synced_at).* does not exist|42703/i.test(r.error)) {
      r = await allRows<Record<string, unknown>>((from, to) =>
        sb.from("ekip_eod").select(POLETA).gte("den", ot).lte("den", doD).order("den", { ascending: true }).order("chovek_key", { ascending: true }).range(from, to)
      );
    }
    if (r.error) {
      // allRows връща само текста — „relation … does not exist“ / „Could not find the table“ значи, че я няма.
      const lipsva = /does not exist|could not find the table|PGRST205|42P01/i.test(r.error);
      if (!lipsva) console.error("[otchet] ekip_eod:", r.error);
      return { zapisi: [], vklyuchena: !lipsva };
    }
    return { zapisi: r.rows.map(zapisOtReda).filter((z): z is EodZapis => !!z), vklyuchena: true };
  } catch (e) {
    console.error("[otchet] ekip_eod:", e);
    return { zapisi: [], vklyuchena: true };
  }
}

/**
 * Писаното на ръка в таблицата на Рей за дните [ot, do] (паметта на синхрона, ekip_eod_sheet):
 * ключ `${den}|${vid}|${човек}` → числата. Няма таблицата/грешка → празно (Дневникът е същият като преди).
 */
async function loadTablica(ot: string, doD: string): Promise<Map<string, TablicaChisla>> {
  const out = new Map<string, TablicaChisla>();
  try {
    const sb = createServiceClient();
    const r = await allRows<{ den: string; vid: string; chovek_key: string; chisla: TablicaChisla | null }>((from, to) =>
      sb.from("ekip_eod_sheet").select("den, vid, chovek_key, chisla").gte("den", ot).lte("den", doD).order("den", { ascending: true }).order("chovek_key", { ascending: true }).range(from, to)
    );
    if (r.error) return out;
    for (const x of r.rows) {
      if (x.chisla && typeof x.chisla === "object" && Object.keys(x.chisla).length > 0) out.set(`${String(x.den).slice(0, 10)}|${x.vid}|${x.chovek_key}`, x.chisla);
    }
  } catch {
    // Таблицата я няма → без сравнението с таблицата.
  }
  return out;
}

/** Материалът на таблото за дните [ot, do] — със същите граници като „Табло“ с „Свой период“ ?ot=&do=. */
async function material(viewer: Viewer, ot: string, doD: string, now: Date): Promise<DashMaterial> {
  const { loadFrom } = dashGranici(dashPeriod({ ot, do: doD, now }), now);
  // Лийдовете не трябват на отчета → leadFrom = сега (празно четене).
  return loadDashMaterial({ viewer, loadFrom, leadFrom: now.toISOString(), now });
}

/**
 * Какво CRM-ът знае за парите на човека в деня — предлага се попълнено, човекът поправя.
 *  revenue — стойността на сделките, отбелязани като спечелени в деня (същата „Стойност“ като в „Табло“);
 *  cash    — плащанията (таблица payments, без „ignored“), влезли в деня от картоните на човека:
 *            чия е сделката по картона, иначе чий е картонът (owner_id).
 */
async function predlozhiPari(m: DashMaterial, chovek: DashChovek, vid: EodVid, den: string, stoinost: number | null): Promise<DenDanni["predlozhenie"]> {
  const { from, to } = prozorecMs(den, den);
  let cash: number | null = null;
  try {
    const sb = createServiceClient();
    const r = await allRows<{ contact_id: string | null; amount: number | null; currency: string | null; match_status: string | null }>((f, t) =>
      sb
        .from("payments")
        .select("contact_id, amount, currency, match_status")
        .not("contact_id", "is", null)
        .gte("paid_at", new Date(from).toISOString())
        .lte("paid_at", new Date(to).toISOString())
        .order("paid_at", { ascending: true })
        .range(f, t)
    );
    if (r.error) console.error("[otchet] плащанията:", r.error);
    const plashtania = r.rows.filter((p) => p.contact_id && p.match_status !== "ignored");
    if (plashtania.length > 0) {
      const sdelkaNa = new Map<string, string>();
      for (const d of m.vhod.sdelki) sdelkaNa.set(d.contactId, d.personKey);
      const bezSdelka = [...new Set(plashtania.map((p) => p.contact_id!).filter((id) => !sdelkaNa.has(id)))];
      const slugNa = new Map(m.members.map((x) => [x.id, x.slug]));
      const sobstvenik = new Map<string, string>();
      for (let i = 0; i < bezSdelka.length; i += NA_ZAYAVKA) {
        const { data } = await sb.from("contacts").select("id, owner_id").in("id", bezSdelka.slice(i, i + NA_ZAYAVKA));
        for (const c of (data ?? []) as Array<{ id: string; owner_id: string | null }>) {
          if (c.owner_id && slugNa.has(c.owner_id)) sobstvenik.set(c.id, slugNa.get(c.owner_id)!);
        }
      }
      let suma = 0;
      for (const p of plashtania) {
        const chiy = sdelkaNa.get(p.contact_id!) ?? sobstvenik.get(p.contact_id!) ?? null;
        if (chiy === chovek.key) suma += toEur(p.amount, p.currency).amount_eur ?? 0;
      }
      if (suma > 0) cash = Math.round(suma * 100) / 100;
    }
  } catch (e) {
    console.error("[otchet] плащанията:", e);
  }
  const revenue = vid === "closer" && stoinost !== null && stoinost > 0 ? stoinost : null;
  const chasti = [revenue !== null ? "revenue = сделките, спечелени този ден" : null, cash !== null ? "cash = плащанията, влезли този ден от неговите картони" : null].filter(Boolean);
  return { cash, revenue, otkade: chasti.length ? `От CRM-а: ${chasti.join(" · ")}. Поправи, ако не е вярно.` : null };
}

type Sp = Record<string, string | undefined>;

export async function loadOtchet(a: { actor: TeamActor; sp: Sp; bezIzhodHref: string; now?: Date }): Promise<OtchetDanni> {
  const now = a.now ?? new Date();
  const g = gledashtOt(a.actor);
  const vid = parseOtchetVid(a.sp.vid, g);
  const dni = dniZaIzgled(vid, a.sp, now);
  const [m, z, tablica] = await Promise.all([
    material(viewerOt(a.actor), dni.ot, dni.doAvto, now),
    loadEodZapisi(dni.ot, dni.doZapisi),
    vid === "dnevnik" ? loadTablica(dni.ot, dni.doAvto) : Promise.resolve(new Map<string, TablicaChisla>()),
  ]);
  // Парите: както в „Табло“ (seesMoneyOf) + всеки своите.
  const vizhdaPari = (c: DashChovek) => m.vizhdaPari(c) || c.key === g.key;
  const vhod = { vhod: m.vhod, zapisi: z.zapisi, g, now, vizhdaPari, sp: a.sp, tablica };

  let izgled: OtchetDanni["izgled"];
  if (vid === "den") {
    const d = izgledDen({ ...vhod, imeNaGledashtia: a.actor.name, vklyuchena: z.vklyuchena });
    if (d.pokaziPari) d.predlozhenie = await predlozhiPari(m, d.chovek, d.eodVid, d.den, d.closer?.stoinost ?? null);
    izgled = d;
  } else if (vid === "sedmica") izgled = izgledSedmica(vhod);
  else if (vid === "mesec") izgled = izgledMesec(vhod);
  else izgled = izgledDnevnik(vhod);

  return { gledasht: g, shef: eShef(g), dnes: dnesSofia(now), bazaVklyuchena: z.vklyuchena, bezIzhodHref: a.bezIzhodHref, izgled, smetnatoV: now.toISOString() };
}

// ── Записът ─────────────────────────────────────────────────────────────────

const NE_E_VKLYUCHENO = "Отчетът още не е включен в базата. Кажи на Ивайло.";
const OPITAI_PAK = "Не се записа. Опитай пак след малко.";

/**
 * Записва (или поправя) отчета. `paziPari` = true → пишещият не вижда парите на човека:
 * cash и revenue не се пипат. В `auto` остава снимка на автоматичните числа в момента на записа.
 */
export async function zapishiEod(a: { forma: EodForma; actor: TeamActor; paziPari: boolean; now?: Date }): Promise<{ ok: true; nov: boolean } | { ok: false; error: string }> {
  const now = a.now ?? new Date();
  const f = a.forma;
  const members = await listMembers();
  const member = members.find((x) => x.slug === f.chovekKey) ?? null;
  if (!member && f.chovekKey !== OWNER_REF.key) return { ok: false, error: "Непознат човек. Опресни страницата." };

  // Снимката на автоматичните числа — същото смятане като на екрана.
  let auto: Record<string, unknown> = {};
  try {
    const m = await material(viewerOt(a.actor), f.den, f.den, now);
    const av = avtoZaPeriod(m.vhod, f.den, f.den, now, () => false);
    if (f.vid === "setter") {
      auto = { ...(av.setteri.find((r) => r.chovek.key === f.chovekKey)?.avto ?? NULA_SETTER) };
    } else {
      const c = av.closeri.find((r) => r.chovek.key === f.chovekKey)?.avto ?? NULA_CLOSER;
      // Без стойността в €: снимката е за проверка на броевете, парите си имат своите полета.
      auto = { sreshti: c.sreshti, dojdoha: c.dojdoha, neDoshli: c.neDoshli, bezIzhod: c.bezIzhod, dq: c.dq, kachestveni: c.kachestveni, zatvoreni: c.zatvoreni };
    }
    auto.smetnato = now.toISOString();
  } catch (e) {
    console.error("[otchet] снимката:", e);
  }

  try {
    const sb = createServiceClient();
    const { data: ima, error: e1 } = await sb.from("ekip_eod").select("id").eq("chovek_key", f.chovekKey).eq("den", f.den).eq("vid", f.vid).limit(1);
    if (e1) return { ok: false, error: nyamaTablica(e1.code) ? NE_E_VKLYUCHENO : OPITAI_PAK };
    const red: Record<string, unknown> = {
      chovek_key: f.chovekKey,
      member_id: member?.id ?? null,
      den: f.den,
      vid: f.vid,
      messages_sent: f.vid === "setter" ? f.messagesSent : null,
      rating: f.rating,
      objections: f.objections,
      struggles: f.struggles,
      auto,
      updated_at: now.toISOString(),
    };
    if (!a.paziPari) {
      red.cash_collected = f.cash;
      red.revenue_generated = f.revenue;
    }
    if (ima && ima.length > 0) {
      const { error } = await sb.from("ekip_eod").update(red).eq("id", (ima[0] as { id: string }).id);
      if (error) return { ok: false, error: nyamaTablica(error.code) ? NE_E_VKLYUCHENO : OPITAI_PAK };
      return { ok: true, nov: false };
    }
    const { error } = await sb.from("ekip_eod").insert({ ...red, created_by: a.actor.name.slice(0, 120) });
    if (error) {
      // Двама натиснаха едновременно — уникалният ключ спира втория; пробва се като поправка.
      if (error.code === "23505") {
        const { error: e2 } = await sb.from("ekip_eod").update(red).eq("chovek_key", f.chovekKey).eq("den", f.den).eq("vid", f.vid);
        return e2 ? { ok: false, error: OPITAI_PAK } : { ok: true, nov: false };
      }
      return { ok: false, error: nyamaTablica(error.code) ? NE_E_VKLYUCHENO : OPITAI_PAK };
    }
    return { ok: true, nov: true };
  } catch {
    return { ok: false, error: OPITAI_PAK };
  }
}

// ── Лентата в „Табло“ ───────────────────────────────────────────────────────

/** „Попълни дневния отчет“ / „Не са попълнили днес: …“. Евтино: членовете + днешните редове. */
export async function loadEodLenta(actor: TeamActor, now: Date = new Date()): Promise<EodLenta> {
  try {
    const g = gledashtOt(actor);
    const dnes = dnesSofia(now);
    const [members, z] = await Promise.all([listMembers(), loadEodZapisi(dnes, dnes)]);
    if (!z.vklyuchena) return null;
    const popalneni = new Set(z.zapisi.map((x) => `${x.vid}|${x.chovekKey}`));
    const ochakvani = members
      .filter((m) => m.active && vidZaRolya(m.role))
      .map((m) => ({ key: m.slug, name: m.full_name, vid: vidZaRolya(m.role)! }))
      .sort((a, b) => a.name.localeCompare(b.name, "bg"));
    const moiVid = g.kind === "member" ? vidZaRolya(g.role) : null;
    return eodLenta(g, now, { azPopalnil: !!moiVid && popalneni.has(`${moiVid}|${g.key}`), ochakvani, popalneni });
  } catch {
    return null;
  }
}
