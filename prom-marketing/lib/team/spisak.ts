import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { dashGranici, loadDashMaterial } from "./dashboard";
import { dashPeriod, dashPeriodOtMomenti, proizhodOtIzvor } from "./dashboard-rules";
import type { DashChovek, DashPeriod } from "./dashboard-types";
import type { Viewer } from "./manager-rules";
import { nachaloNaBiznesa } from "./nachalo";
import { spisakRedove, type Spisak } from "./spisak-rules";
import { parseSpisakFiltri, type SpisakFiltri } from "./spisak-metriki";
import { LICHEN_KONTAKT, SVOI_METRIKI, skritZaChlen, spisakFiltriZa, type SpisakDostap } from "./spisak-prava";
import { izklyucheniyaNaEkipa } from "./za-ekipa";

/**
 * „Откъде идва числото“ (/ekip/spisak) — четенето. Същото четене като „Табло“
 * (dashGranici + loadDashMaterial) за същия период → същите числа; после само имената
 * на хората (contacts.full_name), които не са дошли с материала.
 */

const NA_ZAYAVKA = 150;

type Param = string | string[] | undefined;
const one = (v: Param): string | null => (Array.isArray(v) ? v[0] : v)?.trim() || null;

export interface SpisakDanni {
  period: DashPeriod;
  filtri: SpisakFiltri;
  spisak: Spisak;
  /** имената зад ?kto= / ?zapisal= / ?vodi= */
  hora: Map<string, DashChovek>;
  smetnatoV: string;
}

/** null = този зрител няма право на тези редове (spisak-prava) — страницата го връща. */
export async function loadSpisak(a: { viewer: Viewer; dostap: SpisakDostap; sp: Record<string, Param>; now?: Date }): Promise<SpisakDanni | null> {
  const now = a.now ?? new Date();
  // Отказът е преди тежкото четене: без право или с метрика извън собствените обаждания не товарим таблото.
  if (a.dostap.vid === "nyama") return null;
  if (a.dostap.vid === "svoi" && !SVOI_METRIKI.has(parseSpisakFiltri(a.sp).m)) return null;
  const p = one(a.sp.p);
  const ot = one(a.sp.ot);
  const doD = one(a.sp.do);
  const nachalo = p === "vsichko" || (ot && doD) ? await nachaloNaBiznesa(now) : null;
  // ?oti=&doi= — точни моменти (плъзгащият прозорец на „Напредък“); иначе периодите на таблото.
  const period = dashPeriodOtMomenti(one(a.sp.oti), one(a.sp.doi), now) ?? dashPeriod({ p, ot, do: doD, now, nachalo });
  const { loadFrom, leadFrom } = dashGranici(period, now);
  const m = await loadDashMaterial({ viewer: a.viewer, loadFrom, leadFrom, now });
  const filtri = spisakFiltriZa(a.dostap, parseSpisakFiltri(a.sp), new Set(m.vhod.hora.map((c) => c.key)));
  if (!filtri) return null;
  const spisak = spisakRedove(m.vhod, filtri, { period, now, vizhdaPari: m.vizhdaPari });

  // Имената (и откъде са дошли) на хората, които редовете още нямат.
  // За член се чете източникът на ВСЕКИ картон в списъка: личните контакти на Ивайло излизат без име и без линк.
  const chlen = a.viewer.kind !== "owner";
  const lipsvat = [...new Set(spisak.grupi.flatMap((g) => g.redove).filter((r) => r.kontaktId && (chlen || !r.ime || !r.proizhod)).map((r) => r.kontaktId!))];
  if (lipsvat.length > 0) {
    const sb = createServiceClient();
    const kontakti = new Map<string, { full_name: string | null; source: string | null }>();
    const chunks: string[][] = [];
    for (let i = 0; i < lipsvat.length; i += NA_ZAYAVKA) chunks.push(lipsvat.slice(i, i + NA_ZAYAVKA));
    const [res, reklamni] = await Promise.all([
      Promise.all(chunks.map((ids) => sb.from("contacts").select("id, full_name, source").in("id", ids))),
      chlen ? izklyucheniyaNaEkipa(sb) : Promise.resolve(new Set<string>()),
    ]);
    for (const r of res) {
      if (r.error) console.error("[spisak] имената:", r.error.message);
      for (const c of (r.data ?? []) as Array<{ id: string; full_name: string | null; source: string | null }>) kontakti.set(c.id, c);
    }
    const zaChetene = new Set(lipsvat);
    for (const g of spisak.grupi)
      for (const r of g.redove) {
        if (!r.kontaktId || !zaChetene.has(r.kontaktId)) continue;
        const k = kontakti.get(r.kontaktId);
        // Картонът го няма (изтрит) → без линк, вместо линк към празна страница.
        if (!k) {
          if (!res.some((x) => x.error)) r.kontaktId = null;
          continue;
        }
        if (skritZaChlen(a.viewer.kind, k.source) && !reklamni.has(r.kontaktId)) {
          r.kontaktId = null;
          r.ime = LICHEN_KONTAKT;
          continue;
        }
        if (!r.ime) r.ime = k.full_name;
        if (!r.proizhod) r.proizhod = proizhodOtIzvor(k.source);
      }
  }

  return { period, filtri, spisak, hora: new Map(m.vhod.hora.map((c) => [c.key, c])), smetnatoV: now.toISOString() };
}
