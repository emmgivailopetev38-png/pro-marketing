import "server-only";
import rangove from "@/scripts/seo/rank-history.json";
import { createServiceClient } from "@/lib/supabase/service";
import { loadDashboard } from "@/lib/team/dashboard";
import { loadMarketing } from "@/lib/team/marketing";
import { broiNeprocheteni, chetiNastroiki } from "./baza";
import { chislaDnes, oblastiDnes, type VhodDnes } from "./oblasti";
import { PULS_TEMI, type PulsDnes, type PulsNastroiki, type PulsSabitie, type PulsTema, type PulsUstroistvo } from "./types";

const KOLONI = "id, created_at, tema, vazhnost, zaglavie, tekst, url, izvor, procheteno_at";
const PO_PODRAZBIRANE = 50;
const MAKS = 200;

/** Лентата, най-новите първи. `predi` = ISO на последното видяно (за „Още“). */
export async function spisakPuls(a: { tema?: PulsTema | null; predi?: string | null; limit?: number } = {}): Promise<PulsSabitie[]> {
  const n = Number.isFinite(a.limit) ? Math.trunc(a.limit!) : PO_PODRAZBIRANE;
  let q = createServiceClient()
    .from("puls_sabitia")
    .select(KOLONI)
    .order("created_at", { ascending: false })
    .limit(Math.min(MAKS, Math.max(1, n)));
  if (a.tema) q = q.eq("tema", a.tema);
  if (a.predi) q = q.lt("created_at", a.predi);
  const { data, error } = await q;
  if (error) {
    console.error("[puls] лентата:", error.message);
    return [];
  }
  return (data ?? []) as PulsSabitie[];
}

/** Липсващ или счупен източник → `inache`; останалото на екрана пак се вижда. */
async function opitai<T>(kakvo: string, f: () => Promise<T>, inache: T): Promise<T> {
  try {
    return await f();
  } catch (e) {
    console.error(`[puls] ${kakvo}:`, e instanceof Error ? e.message : "грешка");
    return inache;
  }
}

async function neprocheteniPoTema(): Promise<Pick<VhodDnes, "neprocheteni" | "neprocheteniVazhni">> {
  const { data, error } = await createServiceClient()
    .from("puls_sabitia")
    .select("tema, vazhnost")
    .is("procheteno_at", null)
    .order("created_at", { ascending: false })
    .limit(1000);
  if (error) throw new Error(error.message);
  const r: Pick<VhodDnes, "neprocheteni" | "neprocheteniVazhni"> = { neprocheteni: {}, neprocheteniVazhni: {} };
  for (const x of (data ?? []) as { tema: PulsTema; vazhnost: string }[]) {
    r.neprocheteni[x.tema] = (r.neprocheteni[x.tema] ?? 0) + 1;
    if (x.vazhnost === "vazhno") r.neprocheteniVazhni[x.tema] = (r.neprocheteniVazhni[x.tema] ?? 0) + 1;
  }
  return r;
}

async function poslednoPoTema(): Promise<VhodDnes["poslednoPoTema"]> {
  const r = await Promise.all(
    PULS_TEMI.filter((t) => t !== "obzor").map(async (t) => [t, (await spisakPuls({ tema: t, limit: 1 }))[0] ?? null] as const)
  );
  return Object.fromEntries(r);
}

async function posledenSinhron(): Promise<string | null> {
  const { data, error } = await createServiceClient()
    .from("ad_spend_ads_daily")
    .select("synced_at")
    .not("synced_at", "is", null)
    .order("synced_at", { ascending: false })
    .limit(1);
  if (error) throw new Error(error.message);
  return (data?.[0] as { synced_at: string } | undefined)?.synced_at ?? null;
}

/** Числата и областите за екрана „Днес“. Никога не хвърля — липсващ източник = „—“. */
export async function pulsDnes(now: Date = new Date()): Promise<PulsDnes> {
  const [tablo, dnes, sedmica, sinhron, broyachi, posledni, neprocheteni] = await Promise.all([
    opitai("таблото", () => loadDashboard({ viewer: { kind: "owner" }, p: "dnes", now }), null),
    opitai("рекламите днес", () => loadMarketing("dnes", now), null),
    opitai("рекламите 7 дни", () => loadMarketing("7d", now), null),
    opitai("синхрона", posledenSinhron, null),
    opitai("непрочетените", neprocheteniPoTema, { neprocheteni: {}, neprocheteniVazhni: {} }),
    opitai("последните", poslednoPoTema, {}),
    opitai("броя", broiNeprocheteni, 0),
  ]);
  const v: VhodDnes = {
    tablo,
    razhod: dnes?.reklami ? { eur: dnes.reklami.obshto, sinhron: dnes.reklami.sinhron } : null,
    eurNaSreshta: sedmica?.eurNaSreshta ?? null,
    posledenSinhron: sinhron,
    rangove: rangove as VhodDnes["rangove"],
    ...broyachi,
    poslednoPoTema: posledni,
  };
  return { smetnatoV: now.toISOString(), chisla: chislaDnes(v), oblasti: oblastiDnes(v, now), neprocheteni };
}

export async function pulsNastroiki(): Promise<PulsNastroiki> {
  return chetiNastroiki();
}

export async function pulsUstroistva(): Promise<PulsUstroistvo[]> {
  const { data, error } = await createServiceClient()
    .from("puls_abonamenti")
    .select("id, ustroistvo, created_at, posledno_ok_at")
    .order("created_at", { ascending: false });
  if (error) {
    console.error("[puls] устройствата:", error.message);
    return [];
  }
  return (data ?? []) as PulsUstroistvo[];
}
