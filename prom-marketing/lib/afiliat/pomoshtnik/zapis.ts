import "server-only";
import { procentZaSdelka } from "@/lib/site/targovci";
import { allRows } from "@/lib/supabase/all-rows";
import { createServiceClient } from "@/lib/supabase/service";
import { CEL_PREZENTACIA, CEL_SRESHTA, ETIKET_PREZENTACIA, ETIKET_SRESHTA, linkoveSPrezentacia, type Afiliat, type Link } from "../baza";
import { nadLimit } from "../limiti";
import { linkUrl } from "../link";
import { moyatPregled } from "../moyat";
import { eUuid } from "../rules";
import { tgVaprosOtPomoshtnika } from "../saobshtenia";
import { imaKontakt, skriiKontakti, skriiSmetkiIEgn } from "./danni";
import { GOST, GOST_PROFIL, KLUCH_NERAZBRAN, NAI_DALAG_VAPROS, type Chisla, type Dopalnenie, type Kontekst, type NovOtgovor, type PratiRezultat, type ZaDnevnika, type Zaredeno } from "./tipove";

/* Дневникът на помощника (таблица afiliat_vaprosi) и „Прати на Ивайло“.
   Нищо тук не хвърля: помощникът отговаря и без база, и докато таблицата още я няма. */

const MIN = 60_000;
const DEN = 24 * 60 * MIN;
/** Един гост (по адрес, в паметта на инстанцията). Чатът му отговаря и над тавана, само не се записва. */
const NAI_MNOGO_GOST_NA_CHAS = 12;
const NAI_MNOGO_GOST_NA_DEN = 30;
/** Всички гости заедно, броени в базата: последната защита, ако някой сменя адреси или инстанции. */
const NAI_MNOGO_GOSTI_NA_DEN = 400;
const NAI_MNOGO_VAPROSI_NA_DEN = 200;
const NAI_MNOGO_PRATENI_NA_DEN = 5;
const NAI_MNOGO_DOPALNENIA = 300;
const NAI_MNOGO_NOVI = 5;
/** „Отговорите на Ивайло“: отговорените скоро въпроси, които човекът може да прочете пак. */
const DNI_OTGOVORENI = 14;
const NAI_MNOGO_OTGOVORENI = 5;
export const NAI_DALAG_OTGOVOR = 4000;
const NAI_DALAG_OSHTE = 2000;
export const DNI_ADMIN = 60;
export const DNI_PAZIM = 180;
const TEMA_PRATENO = "prateno";
const NE_TRAGNA = "Въпросът не тръгна. Опитай пак след малко или пиши на Ивайло във Viber.";

const T = "afiliat_vaprosi";
const greshka = (kakvo: string, e: unknown) => console.error(`[pomoshtnik] ${kakvo}:`, e instanceof Error ? e.message : ((e as { message?: string } | null)?.message ?? e));
const predi = (ms: number) => new Date(Date.now() - ms).toISOString();

/** Реже по цели знаци (емоджи не се чупи), защото базата брои знаци. */
const reji = (s: string, n: number) => Array.from(s).slice(0, n).join("");
const chist = (v: unknown, n: number) => reji(String(v ?? "").slice(0, n * 4).replace(/\u0000/g, "").replace(/\r\n?/g, "\n").trim(), n);
const DALGI_TIRETA = /(?<=\d\s?)[\u2010-\u2015\u2212](?=\s?\d)/g;
const VSYAKA_REDICA = /\+?\d[\d\s()./-]{6,}\d/g;
/** За дневника: без телефони и имейли, и когато номерът е „0888–123–456“ или „0888 - 123 - 456“. */
function bezKontakti(v: unknown): string {
  const skrit = skriiKontakti(String(v ?? "").slice(0, NAI_DALAG_VAPROS * 4).replace(DALGI_TIRETA, "-"));
  return chist(imaKontakt(skrit) ? skrit.replace(VSYAKA_REDICA, "[номер]") : skrit, NAI_DALAG_VAPROS);
}

const redoveOt = (oshte: string | null): string[] => (oshte ?? "").split("\n").map((r) => r.trim()).filter(Boolean);

/* ── Дневникът ─────────────────────────────────────────────────────────────── */

const gostNadLimita = (ip: string | null): boolean => {
  const koi = ip ?? "bez-ip";
  return nadLimit(`pomoshtnik-gost:${koi}`, NAI_MNOGO_GOST_NA_CHAS, 60 * MIN) || nadLimit(`pomoshtnik-gost-den:${koi}`, NAI_MNOGO_GOST_NA_DEN, DEN);
};

/** Записва един написан въпрос. Над лимита или при грешка мълчи: разговорът не зависи от записа. */
export async function zapishiVapros(a: Afiliat | null, v: ZaDnevnika, ip: string | null): Promise<void> {
  try {
    const tekst = bezKontakti(v.tekst);
    if (!tekst) return;
    if (a ? nadLimit(`pomoshtnik:${a.id}`, 60, 10 * MIN) : gostNadLimita(ip)) return;
    const sb = createServiceClient();
    // Лимитът горе е в паметта на една инстанция; дневният таван се брои в базата.
    const zaDenya = sb.from(T).select("id", { count: "exact", head: true }).gte("created_at", predi(DEN));
    const broi = await (a ? zaDenya.eq("afiliat_id", a.id) : zaDenya.is("afiliat_id", null));
    if (broi.error) return greshka("дневният таван", broi.error);
    if ((broi.count ?? 0) >= (a ? NAI_MNOGO_VAPROSI_NA_DEN : NAI_MNOGO_GOSTI_NA_DEN)) return;
    const tochki = Number.isFinite(v.tochki) ? Math.round(Math.min(999, Math.max(0, v.tochki)) * 100) / 100 : 0;
    const { error } = await sb.from(T).insert({ afiliat_id: a?.id ?? null, tekst, tema: chist(v.tema, 80) || KLUCH_NERAZBRAN, tochki, razbran: v.razbran === true });
    if (error) greshka("записът", error);
  } catch (e) {
    greshka("записът", e);
  }
}

/** „Прати на Ивайло“: ред в дневника (без контакти) и Telegram с пълния текст, но без сметки и ЕГН. */
export async function pratiNaIvailo(a: Afiliat, tekst: string): Promise<PratiRezultat> {
  try {
    const palen = chist(tekst, NAI_DALAG_VAPROS);
    if (palen.length < 5) return { ok: false, greshka: "Напиши въпроса с няколко думи." };
    const sb = createServiceClient();
    const prateniDnes = () => sb.from(T).select("id", { count: "exact", head: true }).eq("afiliat_id", a.id).eq("prateno", true).gte("created_at", predi(DEN));
    const dnes = await prateniDnes();
    if (dnes.error) {
      greshka("броят на пратените", dnes.error);
      return { ok: false, greshka: NE_TRAGNA };
    }
    if ((dnes.count ?? 0) >= NAI_MNOGO_PRATENI_NA_DEN) return { ok: false, greshka: `Днес вече прати ${NAI_MNOGO_PRATENI_NA_DEN} въпроса. Ивайло ще ги види; пробвай пак утре.` };
    const { data, error } = await sb.from(T).insert({ afiliat_id: a.id, tekst: bezKontakti(tekst), tema: TEMA_PRATENO, tochki: 0, razbran: false, prateno: true }).select("id").single();
    if (error || !data) {
      greshka("пратеният въпрос", error);
      return { ok: false, greshka: NE_TRAGNA };
    }
    const { id } = data as { id: string };
    // Успоредни заявки минават заедно през проверката горе. Затова се брои и след записа: излишният
    // ред се маха, преди да е тръгнало известие. Без брой също: иначе таванът не важи.
    const sled = await prateniDnes();
    if (sled.error || (sled.count ?? 0) > NAI_MNOGO_PRATENI_NA_DEN) {
      if (sled.error) greshka("броят след записа", sled.error);
      const iztrit = await sb.from(T).delete().eq("id", id).eq("afiliat_id", a.id);
      if (iztrit.error) greshka("излишният въпрос", iztrit.error);
      return { ok: false, greshka: sled.error ? NE_TRAGNA : "Твърде много въпроси наведнъж. Този не тръгна. Опитай пак след малко." };
    }
    // Редът вече чака в админа: падне ли Telegram, въпросът пак не се губи.
    await tgVaprosOtPomoshtnika(a, { id, tekst: skriiSmetkiIEgn(palen) });
    return { ok: true };
  } catch (e) {
    greshka("пратеният въпрос", e);
    return { ok: false, greshka: NE_TRAGNA };
  }
}

/* ── Какво знае помощникът при отваряне ────────────────────────────────────── */

async function kontekstNa(a: Afiliat): Promise<Kontekst> {
  // Прегледът носи и линковете; падне ли, линковете се четат отделно.
  const p = await moyatPregled(a).catch((e: unknown) => (greshka("числата", e), null));
  const linkove: Link[] = p?.linkove ?? (await linkoveSPrezentacia(a.id).catch((e: unknown) => (greshka("линковете", e), [])));
  const sreshta = linkove.find((l) => l.cel === CEL_PREZENTACIA && l.etiket === ETIKET_PREZENTACIA) ?? linkove.find((l) => l.cel === CEL_PREZENTACIA);
  const zaChas = linkove.find((l) => l.cel === CEL_SRESHTA && l.etiket === ETIKET_SRESHTA) ?? linkove.find((l) => l.cel === CEL_SRESHTA);
  const nachalo = linkove.find((l) => l.cel === "/");
  const zatvoreni = p?.klienti.filter((k) => k.status === "zatvoren").length ?? 0;
  const chisla: Chisla | null = p && {
    klienti: p.klienti.length,
    vPregovori: p.vPregovori,
    zatvoreni,
    procent: Math.round(procentZaSdelka(zatvoreni + 1) * 100),
    nachisleno: p.smetka.nachisleno,
    izplateno: p.smetka.izplateno,
    zaIzplashtane: p.smetka.zaIzplashtane,
    posledni: p.klienti.slice(0, 8).map((k) => ({ ime: k.ime, status: k.statusTekst, vid: k.status, komisiona: k.komisiona?.suma ?? null, ...(k.komisiona?.sledZakrila ? { sledZakrila: true } : {}) })),
    linkove: linkove.length,
    klikove: linkove.reduce((s, l) => s + (Number(l.clicks) || 0), 0),
  };
  const imeCyalo = a.full_name.trim() || null;
  return {
    vlyazal: true,
    ime: imeCyalo?.split(/\s+/)[0] ?? null,
    imeCyalo,
    grad: a.city?.trim() || null,
    linkPrezentacia: sreshta ? linkUrl(sreshta.kod) : null,
    linkSreshta: zaChas ? linkUrl(zaChas.kod) : null,
    linkNachalo: nachalo ? linkUrl(nachalo.kod) : null,
    chisla,
  };
}

async function dopalneniata(): Promise<Dopalnenie[]> {
  try {
    const { data, error } = await createServiceClient()
      .from(T)
      .select("id, tekst, oshte, otgovor")
      .eq("za_vsichki", true)
      .not("otgovor", "is", null)
      .order("otgovoren_at", { ascending: false })
      .limit(NAI_MNOGO_DOPALNENIA);
    if (error) throw error;
    return ((data ?? []) as { id: string; tekst: string; oshte: string | null; otgovor: string }[]).map((r) => ({ id: r.id, vapros: r.tekst, oshte: redoveOt(r.oshte), otgovor: r.otgovor }));
  } catch (e) {
    greshka("допълненията", e);
    return [];
  }
}

/** Отговорите на Ивайло до този профил: `novi` са невидените, `skorosni` са от последните дни, видени или не. */
async function otgovoriDo(afiliatId: string, koi: "novi" | "skorosni"): Promise<NovOtgovor[]> {
  try {
    const negovi = createServiceClient().from(T).select("id, tekst, otgovor").eq("afiliat_id", afiliatId).eq("prateno", true).not("otgovor", "is", null);
    const { data, error } = await (koi === "novi" ? negovi.is("vidyan_at", null) : negovi.gte("otgovoren_at", predi(DNI_OTGOVORENI * DEN)))
      .order("otgovoren_at", { ascending: false })
      .limit(koi === "novi" ? NAI_MNOGO_NOVI : NAI_MNOGO_OTGOVORENI);
    if (error) throw error;
    return ((data ?? []) as { id: string; tekst: string; otgovor: string }[]).map((r) => ({ id: r.id, vapros: r.tekst, otgovor: r.otgovor }));
  } catch (e) {
    greshka("отговорите до профила", e);
    return [];
  }
}

export interface ZaredenoSOtgovori extends Zaredeno {
  /** Отговорените скоро въпроси на този профил, за „Отговорите на Ивайло“. За гост е празно. */
  otgovoreni: NovOtgovor[];
}

export async function zaredi(a: Afiliat | null): Promise<ZaredenoSOtgovori> {
  if (!a) return { profil: GOST_PROFIL, kontekst: GOST, dopalnenia: await dopalneniata(), novi: [], otgovoreni: [] };
  const [kontekst, dopalnenia, novi, otgovoreni] = await Promise.all([kontekstNa(a), dopalneniata(), otgovoriDo(a.id, "novi"), otgovoriDo(a.id, "skorosni")]);
  return { profil: a.id, kontekst, dopalnenia, novi, otgovoreni };
}

/** Човекът видя отговорите на Ивайло. Чужди редове не се пипат. */
export async function otbelezhiVidyani(a: Afiliat, ids: string[]): Promise<void> {
  try {
    const chisti = ids.filter(eUuid);
    if (!chisti.length) return;
    const { error } = await createServiceClient().from(T).update({ vidyan_at: new Date().toISOString() }).eq("afiliat_id", a.id).in("id", chisti).not("otgovor", "is", null).is("vidyan_at", null);
    if (error) greshka("видените отговори", error);
  } catch (e) {
    greshka("видените отговори", e);
  }
}

/** Новите отговори от Ивайло, които го чакат: значката на бутона брои невидените от тях. */
export async function noviOtgovoriNa(afiliatId: string): Promise<string[]> {
  try {
    const { data, error } = await createServiceClient().from(T).select("id").eq("afiliat_id", afiliatId).eq("prateno", true).not("otgovor", "is", null).is("vidyan_at", null).limit(100);
    if (error) throw error;
    return ((data ?? []) as { id: string }[]).map((r) => r.id);
  } catch (e) {
    greshka("новите отговори", e);
    return [];
  }
}

/* ── За админа ─────────────────────────────────────────────────────────────── */

export interface VaprosAdmin {
  id: string;
  tekst: string;
  tema: string;
  /** „Мария Иванова · Пловдив“ или „гост“ */
  koi: string;
  created_at: string;
}
export interface DopalnenieAdmin {
  id: string;
  tekst: string;
  otgovor: string;
  oshte: string;
}
export interface VaprosiZaAdmina {
  chakashti: VaprosAdmin[];
  nerazbrani: VaprosAdmin[];
  temi: { tema: string; broi: number }[];
  dopalnenia: DopalnenieAdmin[];
  /** false: таблицата я няма или базата не отговори. */
  zaredeni: boolean;
}

type RedAdmin = { id: string; tekst: string; tema: string; created_at: string; afiliati: { full_name: string; city: string | null; test: boolean } | null };
const zaSpisaka = (r: RedAdmin): VaprosAdmin => ({
  id: r.id,
  tekst: r.tekst,
  tema: r.tema,
  created_at: r.created_at,
  koi: r.afiliati ? `${r.afiliati.test ? "🧪 " : ""}${[r.afiliati.full_name, r.afiliati.city].filter(Boolean).join(" · ")}` : "гост",
});

/**
 * Пазим до 180 дни, както обещава /privacy (2г). Остават допълненията (без профила на питалия) и
 * отговор, който човекът още не е видял; изтрит ли е профилът му, няма кой да го види.
 * Вика се всяка сутрин от /api/cron/daily-lead-summary и при отваряне на /admin/afiliati.
 */
export async function pochistiVaprosi(): Promise<void> {
  try {
    const sb = createServiceClient();
    const granica = predi(DNI_PAZIM * DEN);
    const nishtoNeChaka = "otgovor.is.null,vidyan_at.not.is.null,prateno.eq.false,afiliat_id.is.null";
    const [iztriti, bezIme] = await Promise.all([
      sb.from(T).delete().lt("created_at", granica).eq("za_vsichki", false).or(nishtoNeChaka),
      sb.from(T).update({ afiliat_id: null }).lt("created_at", granica).eq("za_vsichki", true).not("afiliat_id", "is", null).or(nishtoNeChaka),
    ]);
    if (iztriti.error ?? bezIme.error) greshka("чистенето", iztriti.error ?? bezIme.error);
  } catch (e) {
    greshka("чистенето", e);
  }
}

export async function vaprosiZaAdmina(): Promise<VaprosiZaAdmina> {
  try {
    await pochistiVaprosi();
    const sb = createServiceClient();
    const ot = predi(DNI_ADMIN * DEN);
    const COLS = "id, tekst, tema, created_at, afiliati(full_name, city, test)";
    const [ch, ne, te, dop] = await Promise.all([
      // Без срок: въпрос, който чака отговор, не бива да изчезне тихо от списъка.
      sb.from(T).select(COLS).eq("prateno", true).is("otgovor", null).eq("reshen", false).order("created_at", { ascending: false }).limit(200),
      sb.from(T).select(COLS).eq("razbran", false).eq("prateno", false).eq("reshen", false).gte("created_at", ot).order("created_at", { ascending: false }).limit(150),
      allRows<{ tema: string }>((from, to) => sb.from(T).select("tema").eq("prateno", false).gte("created_at", ot).order("created_at", { ascending: false }).order("id").range(from, to), 20_000),
      sb.from(T).select("id, tekst, otgovor, oshte").eq("za_vsichki", true).not("otgovor", "is", null).order("otgovoren_at", { ascending: false }).limit(NAI_MNOGO_DOPALNENIA),
    ]);
    const err = ch.error ?? ne.error ?? te.error ?? dop.error;
    if (err) throw typeof err === "string" ? new Error(err) : err;
    const broi = new Map<string, number>();
    for (const r of te.rows) broi.set(r.tema, (broi.get(r.tema) ?? 0) + 1);
    return {
      chakashti: ((ch.data ?? []) as unknown as RedAdmin[]).map(zaSpisaka),
      nerazbrani: ((ne.data ?? []) as unknown as RedAdmin[]).map(zaSpisaka),
      temi: [...broi].map(([tema, n]) => ({ tema, broi: n })).sort((x, y) => y.broi - x.broi || x.tema.localeCompare(y.tema)).slice(0, 25),
      dopalnenia: ((dop.data ?? []) as { id: string; tekst: string; otgovor: string; oshte: string | null }[]).map((r) => ({ ...r, oshte: r.oshte ?? "" })),
      zaredeni: true,
    };
  } catch (e) {
    greshka("въпросите за админа", e);
    return { chakashti: [], nerazbrani: [], temi: [], dopalnenia: [], zaredeni: false };
  }
}

const NE_SE_ZAPISA = "Не се записа. Опитай пак.";

/**
 * `tekst` е въпросът, изчистен от Ивайло. С „Важи за всички“ той заменя написаното от афилиейта, за да
 * не стигнат име, фирма и сума на клиент до другите. Без отметката не се пипа.
 */
export async function otgovoriNaVapros(id: string, v: { otgovor: string; zaVsichki: boolean; oshte: string; tekst: string }): Promise<PratiRezultat> {
  try {
    if (!eUuid(id)) return { ok: false, greshka: NE_SE_ZAPISA };
    const otgovor = v.otgovor.replace(/\r\n?/g, "\n").trim();
    if (!otgovor) return { ok: false, greshka: "Напиши отговора." };
    if (Array.from(otgovor).length > NAI_DALAG_OTGOVOR) return { ok: false, greshka: `Отговорът е над ${NAI_DALAG_OTGOVOR} знака. Скъси го.` };
    const vapros = v.zaVsichki ? bezKontakti(v.tekst) : "";
    if (v.zaVsichki && !vapros) return { ok: false, greshka: "Напиши въпроса, както да го помни помощникът." };
    const sb = createServiceClient();
    const { data, error } = await sb.from(T).select("prateno").eq("id", id).maybeSingle();
    if (error || !data) return { ok: false, greshka: NE_SE_ZAPISA };
    // Без „Прати на Ивайло“ няма кой да получи личен отговор.
    if (!v.zaVsichki && !(data as { prateno: boolean }).prateno) return { ok: false, greshka: "Този човек не е пратил въпроса до теб. Отметни „Важи за всички“, за да стигне отговорът до хората." };
    const oshte = redoveOt(chist(v.oshte, NAI_DALAG_OSHTE)).join("\n");
    const r = await sb.from(T).update({ ...(v.zaVsichki ? { tekst: vapros } : {}), otgovor, otgovoren_at: new Date().toISOString(), za_vsichki: v.zaVsichki, oshte: oshte || null, reshen: true }).eq("id", id);
    if (r.error) throw r.error;
    return { ok: true };
  } catch (e) {
    greshka("отговорът", e);
    return { ok: false, greshka: NE_SE_ZAPISA };
  }
}

async function promeni(id: string, polya: { reshen: true } | { za_vsichki: false }): Promise<boolean> {
  try {
    if (!eUuid(id)) return false;
    const { error } = await createServiceClient().from(T).update(polya).eq("id", id);
    if (error) throw error;
    return true;
  } catch (e) {
    greshka("промяната", e);
    return false;
  }
}

/** „Не е за отговор“ / „Махни“: излиза от списъците. */
export const otmetniVapros = (id: string): Promise<boolean> => promeni(id, { reshen: true });

/** Допълнението спира да се казва на всички; отговорът към питалия остава. */
export const mahniDopalnenie = (id: string): Promise<boolean> => promeni(id, { za_vsichki: false });
