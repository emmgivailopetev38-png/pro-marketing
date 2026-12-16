import "server-only";
import { allRows } from "@/lib/supabase/all-rows";
import { createServiceClient } from "@/lib/supabase/service";
import { dashGranici, loadDashMaterial, type DashMaterial } from "./dashboard";
import { dashPeriod } from "./dashboard-rules";
import { addDays, avtoZaPeriod, dnesSofia, zapisOtReda, type AvtoPeriod, type EodVid, type EodZapis } from "./otchet-rules";
import {
  KOLONA_V_BAZATA,
  KOLONI_ZA_REY,
  SHEET_AVTOR,
  SHEET_DNI,
  SHEET_LIST,
  SHEET_START,
  crmRedove,
  imenaOtSettings,
  kluch,
  novoSastoyanie,
  planZaLista,
  procetiList,
  redZaRey,
  sPromenite,
  sastoyanieOtReda,
  sastoyanieRazlichno,
  sastoyanieZaBazata,
  vnesiRed,
  type ChovekPole,
  type ListPlan,
  type SheetList,
  type SheetListVhod,
  type SheetRed,
  type SheetSastoyanie,
  type Vnos,
} from "./otchet-sheet-rules";
import { zaOtbelyazvane } from "./otchet-tablica-status";

/**
 * Синхронът с таблицата на Рей — четенето и записът. Правилата са в otchet-sheet-rules.ts;
 * маршрутът е app/api/ekip/otchet-sheet, скриптът — scripts/eod-sinhron/Code.gs.
 *
 * Числата от бутоните са същото смятане като „Дневник“ (avtoZaPeriod ден по ден върху
 * loadDashMaterial, гледано като собственика). Отчетите са в ekip_eod, паметта на синхрона —
 * в ekip_eod_sheet (миграция 20261211160000_ekip_eod_sheet.sql). Без паметта синхронът не
 * внася нищо: всяко пускане би било „първо“ и старата клетка би затрила поправка в CRM-а.
 */

const VIDOVE: readonly EodVid[] = ["setter", "closer"];
const POLETA_EOD = "id, chovek_key, member_id, den, vid, messages_sent, cash_collected, revenue_generated, rating, objections, struggles, created_by, updated_at, notes, sheet_synced_at";
const POLETA_SAST = "vid, den, chovek_key, red, ime, sheet_hash, h, c, n, chisla";
const NE_E_GOTOVA = "Базата не е готова за синхрона с таблицата: приложи миграцията 20261211160000_ekip_eod_sheet.sql.";
const NA_ZAYAVKA = 500;

export interface SheetPostVhod {
  /** скриптът има право да пише в таблицата (Рей е дал „Editor“) */
  mozhePishe: boolean;
  /** датите-текст („11.12.26“) да се пишат като истински дати, за да ги броят отчетите на Рей */
  popraviDati: boolean;
  /** падащите списъци с имена от листа „Settings“ */
  settings?: { setters?: string[]; closers?: string[] };
  listove: { setter?: SheetListVhod | null; closer?: SheetListVhod | null };
}

export interface SinhronOtgovor {
  dnes: string;
  ot: string;
  mozhePishe: boolean;
  /** колко отчета в CRM-а са поправени/създадени от таблицата */
  vneseni: number;
  /** колко реда таблицата е прочела (с дата и познато име) */
  procheteni: number;
  /** нови редове и клетки за писане по плана */
  novi: number;
  kletki: number;
  preduprezhdenia: string[];
  plan: Record<EodVid, ListPlan>;
}

/** Прозорецът, в който синхронът пише: от 11.12.2026 или 35 дни назад, до днес (по София). */
export function prozorecNaSinhrona(now: Date): { ot: string; dnes: string } {
  const dnes = dnesSofia(now);
  const ot = addDays(dnes, -SHEET_DNI);
  return { ot: ot > SHEET_START ? ot : SHEET_START, dnes };
}

async function material(ot: string, dnes: string, now: Date): Promise<DashMaterial> {
  const { loadFrom } = dashGranici(dashPeriod({ ot, do: dnes, now }), now);
  // Лийдовете не трябват → leadFrom = сега (празно четене). Собственикът вижда всичко.
  return loadDashMaterial({ viewer: { kind: "owner" }, loadFrom, leadFrom: now.toISOString(), now });
}

function poDni(m: DashMaterial, ot: string, dnes: string, now: Date): Array<{ den: string; avto: AvtoPeriod }> {
  const out: Array<{ den: string; avto: AvtoPeriod }> = [];
  for (let d = ot; d <= dnes; d = addDays(d, 1)) out.push({ den: d, avto: avtoZaPeriod(m.vhod, d, d, now, () => true) });
  return out;
}

interface Bazata {
  zapisi: EodZapis[];
  /** ключ → id на реда в ekip_eod */
  ids: Map<string, string>;
  sast: SheetSastoyanie[];
}

/** Отчетите и паметта за [ot, do]. strogo — без новите колони/таблица → грешка (POST); иначе — без тях (GET). */
async function chetiBazata(ot: string, doD: string, strogo: boolean): Promise<Bazata | { greshka: string }> {
  const sb = createServiceClient();
  const [eod, sast] = await Promise.all([
    allRows<Record<string, unknown>>((from, to) =>
      sb.from("ekip_eod").select(POLETA_EOD).gte("den", ot).lte("den", doD).order("den", { ascending: true }).order("chovek_key", { ascending: true }).range(from, to)
    ),
    allRows<Record<string, unknown>>((from, to) =>
      sb.from("ekip_eod_sheet").select(POLETA_SAST).gte("den", ot).lte("den", doD).order("den", { ascending: true }).order("chovek_key", { ascending: true }).range(from, to)
    ),
  ]);
  if (eod.error || sast.error) {
    console.error("[otchet-sheet] базата:", eod.error ?? sast.error);
    if (strogo) return { greshka: NE_E_GOTOVA };
  }
  const zapisi: EodZapis[] = [];
  const ids = new Map<string, string>();
  for (const r of eod.error ? [] : eod.rows) {
    const z = zapisOtReda(r);
    if (!z) continue;
    zapisi.push(z);
    if (typeof r.id === "string") ids.set(kluch(z.vid, z.den, z.chovekKey), r.id);
  }
  return { zapisi, ids, sast: sast.error ? [] : sast.rows.map(sastoyanieOtReda).filter((s): s is SheetSastoyanie => !!s) };
}

type Sb = ReturnType<typeof createServiceClient>;

/** Записва внесеното от таблицата в отчета (поправя съществуващ или създава нов). */
async function zapishiOtchet(
  sb: Sb,
  r: { vid: EodVid; den: string; chovekKey: string; memberId: string | null },
  id: string | undefined,
  promeni: Vnos["promeni"],
  now: Date
): Promise<{ ok: boolean; id?: string }> {
  const red: Record<string, unknown> = { sheet_synced_at: now.toISOString(), updated_at: now.toISOString() };
  for (const [f, v] of Object.entries(promeni)) {
    if (f === "messages" && r.vid !== "setter") continue;
    red[KOLONA_V_BAZATA[f as ChovekPole]] = v;
  }
  if (id) {
    const { error } = await sb.from("ekip_eod").update(red).eq("id", id);
    if (error) console.error("[otchet-sheet] отчетът:", error.message);
    return { ok: !error, id };
  }
  const { data, error } = await sb
    .from("ekip_eod")
    .insert({ chovek_key: r.chovekKey, member_id: r.memberId, den: r.den, vid: r.vid, created_by: SHEET_AVTOR, ...red })
    .select("id")
    .single();
  if (error?.code === "23505") {
    // Някой е попълнил формата в CRM-а точно сега — става поправка.
    const { error: e2 } = await sb.from("ekip_eod").update(red).eq("chovek_key", r.chovekKey).eq("den", r.den).eq("vid", r.vid);
    return { ok: !e2 };
  }
  if (error) console.error("[otchet-sheet] отчетът:", error.message);
  return { ok: !error, id: (data as { id?: string } | null)?.id };
}

function prazno(s: SheetSastoyanie): boolean {
  const e = (o: object) => Object.keys(o).length === 0;
  return s.red === null && s.sheetHash === null && e(s.h) && e(s.c) && e(s.n) && e(s.chisla);
}

/**
 * POST от скрипта: внася листовете в CRM-а и връща плана какво да се пише в тях.
 * Редът: прочитане → внасяне (таблицата печели, ако е променена) → числата и дописаното от
 * CRM-а → планът → паметта. Връща { greshka, status }, ако базата не е готова.
 */
export async function sinhronSTablicata(vhod: SheetPostVhod, now: Date = new Date()): Promise<SinhronOtgovor | { greshka: string; status: number }> {
  const { ot, dnes } = prozorecNaSinhrona(now);
  const [m, baza] = await Promise.all([material(ot, dnes, now), chetiBazata(SHEET_START, dnes, true)]);
  if ("greshka" in baza) return { greshka: baza.greshka, status: 503 };
  const hora = m.vhod.hora;
  const listove: Record<EodVid, SheetList> = {
    setter: procetiList(vhod.listove.setter, "setter", hora, dnes),
    closer: procetiList(vhod.listove.closer, "closer", hora, dnes),
  };
  const pred = [...listove.setter.preduprezhdenia, ...listove.closer.preduprezhdenia];
  const zapisi = new Map(baza.zapisi.map((z) => [kluch(z.vid, z.den, z.chovekKey), z]));
  const base = new Map(baza.sast.map((s) => [kluch(s.vid, s.den, s.chovekKey), s]));
  const redNa = new Map<string, SheetRed>();
  for (const vid of VIDOVE) for (const r of listove[vid].redove) redNa.set(kluch(vid, r.den, r.chovekKey), r);
  const memberNa = new Map(hora.map((c) => [c.key, c.memberId]));

  // ── 1. Внасянето: каквото е променено в таблицата → в CRM-а.
  const sb = createServiceClient();
  const vnosi = new Map<string, Vnos>();
  const provaleni = new Set<string>();
  let vneseni = 0;
  for (const [k, r] of redNa) {
    const v = vnesiRed(r, zapisi.get(k), base.get(k));
    vnosi.set(k, v);
    if (Object.keys(v.promeni).length === 0) continue;
    const kade = { vid: r.vid, den: r.den, chovekKey: r.chovekKey, memberId: memberNa.get(r.chovekKey) ?? null };
    const ok = await zapishiOtchet(sb, kade, baza.ids.get(k), v.promeni, now);
    if (!ok.ok) {
      provaleni.add(k);
      pred.push(`${SHEET_LIST[r.vid]} ред ${r.red}: не се записа в CRM-а — пак при следващото пускане`);
      continue;
    }
    if (ok.id) baza.ids.set(k, ok.id);
    zapisi.set(k, { ...sPromenite(zapisi.get(k), kade, v.promeni), otTablicata: now.toISOString() });
    vneseni += 1;
  }

  // ── 2. Какво казва CRM-ът (след внасянето).
  const imena: Record<EodVid, Map<string, string>> = {
    setter: imenaOtSettings(vhod.settings?.setters ?? [], hora, "setter"),
    closer: imenaOtSettings(vhod.settings?.closers ?? [], hora, "closer"),
  };
  // Без „Settings“ — имената, както вече са написани в листа.
  for (const vid of VIDOVE) {
    for (const r of listove[vid].redove) {
      const ime = (r.displej.ime ?? "").trim();
      if (ime && !imena[vid].has(r.chovekKey)) imena[vid].set(r.chovekKey, ime);
    }
  }
  const vTablicata = new Set([...redNa.keys()].filter((k) => k.split("|")[1] >= ot));
  const crm = crmRedove({ poDni: poDni(m, ot, dnes, now), zapisi: [...zapisi.values()], hora, dnes, imena, vTablicata });

  // ── 3. Планът за всеки лист.
  const planove = {
    setter: planZaLista(listove.setter, crm.setter, base, { popraviDati: vhod.popraviDati }),
    closer: planZaLista(listove.closer, crm.closer, base, { popraviDati: vhod.popraviDati }),
  };
  pred.push(...planove.setter.preduprezhdenia, ...planove.closer.preduprezhdenia);

  // ── 3б. Кои отчети вече са в таблицата: редът е там, планът няма да пише в него → „В таблицата ✓“.
  const sPlanZaPisane = new Set<string>([...planove.setter.napisano.keys(), ...planove.closer.napisano.keys(), ...planove.setter.noviRedove.keys(), ...planove.closer.noviRedove.keys()]);
  const prenesheni = zaOtbelyazvane({
    mozhePishe: vhod.mozhePishe,
    zapisi: [...zapisi].map(([k, z]) => ({ k, updatedAt: z.updatedAt, syncedAt: z.otTablicata ?? null })),
    vTablicata: new Set(redNa.keys()),
    sPlanZaPisane,
    provaleni,
  });
  const idNaPrenesenite = prenesheni.map((k) => baza.ids.get(k)).filter((id): id is string => !!id);
  for (let i = 0; i < idNaPrenesenite.length; i += NA_ZAYAVKA) {
    const { error } = await sb.from("ekip_eod").update({ sheet_synced_at: now.toISOString() }).in("id", idNaPrenesenite.slice(i, i + NA_ZAYAVKA));
    if (error) {
      console.error("[otchet-sheet] отбелязването:", error.message);
      pred.push("Часът на пренасяне не се записа — следващото пускане ще опита пак.");
      break;
    }
  }

  // ── 4. Паметта.
  const kluchove = new Set<string>([...redNa.keys(), ...crm.setter.map((c) => kluch("setter", c.den, c.chovekKey)), ...crm.closer.map((c) => kluch("closer", c.den, c.chovekKey))]);
  const zaZapis: Record<string, unknown>[] = [];
  for (const k of kluchove) {
    const [vid, den, chovekKey] = k.split("|") as [EodVid, string, string];
    const b = base.get(k);
    const s = novoSastoyanie({
      vid,
      den,
      chovekKey,
      base: b,
      red: redNa.get(k),
      vnos: vnosi.get(k),
      vnosProvalen: provaleni.has(k),
      plan: planove[vid],
      mozhePishe: vhod.mozhePishe,
      ime: imena[vid].get(chovekKey) ?? null,
    });
    if (!b && prazno(s)) continue;
    if (sastoyanieRazlichno(s, b)) zaZapis.push(sastoyanieZaBazata(s, now));
  }
  for (let i = 0; i < zaZapis.length; i += NA_ZAYAVKA) {
    const { error } = await sb.from("ekip_eod_sheet").upsert(zaZapis.slice(i, i + NA_ZAYAVKA), { onConflict: "vid,den,chovek_key" });
    if (error) {
      console.error("[otchet-sheet] паметта:", error.message);
      pred.push("Паметта на синхрона не се записа — следващото пускане ще сравни наново.");
      break;
    }
  }

  const plan = { setter: planove.setter.plan, closer: planove.closer.plan };
  return {
    dnes,
    ot,
    mozhePishe: vhod.mozhePishe,
    vneseni,
    procheteni: redNa.size,
    novi: plan.setter.novi.length + plan.closer.novi.length,
    kletki: plan.setter.kletki.length + plan.closer.kletki.length,
    preduprezhdenia: pred,
    plan,
  };
}

/**
 * GET: какво CRM-ът иска да има в таблицата за прозореца — по колоните на Рей (без формулите му).
 * Имената са както последно са видени в листа; още ги няма → както са в CRM-а.
 */
export async function redoveZaTablicata(now: Date = new Date()): Promise<{
  ot: string;
  do: string;
  koloni: Record<EodVid, string[]>;
  setter: Array<Record<string, string | number | null>>;
  closer: Array<Record<string, string | number | null>>;
}> {
  const { ot, dnes } = prozorecNaSinhrona(now);
  const [m, baza] = await Promise.all([material(ot, dnes, now), chetiBazata(ot, dnes, false)]);
  const b = "greshka" in baza ? { zapisi: [], ids: new Map<string, string>(), sast: [] as SheetSastoyanie[] } : baza;
  const imena: Record<EodVid, Map<string, string>> = { setter: new Map(), closer: new Map() };
  const vTablicata = new Set<string>();
  for (const s of b.sast) {
    if (s.ime) imena[s.vid].set(s.chovekKey, s.ime);
    if (s.red !== null) vTablicata.add(kluch(s.vid, s.den, s.chovekKey));
  }
  const crm = crmRedove({ poDni: poDni(m, ot, dnes, now), zapisi: b.zapisi, hora: m.vhod.hora, dnes, imena, vTablicata });
  const imeCrm = new Map(m.vhod.hora.map((c) => [c.key, c.name]));
  return {
    ot,
    do: dnes,
    koloni: { setter: KOLONI_ZA_REY.setter.map((x) => x[1]), closer: KOLONI_ZA_REY.closer.map((x) => x[1]) },
    setter: crm.setter.map((r) => redZaRey(r, imeCrm.get(r.chovekKey) ?? r.chovekKey)),
    closer: crm.closer.map((r) => redZaRey(r, imeCrm.get(r.chovekKey) ?? r.chovekKey)),
  };
}
