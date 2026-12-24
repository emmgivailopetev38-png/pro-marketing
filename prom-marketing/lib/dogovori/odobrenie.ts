/**
 * Одобрението на собственика (24.12.2026): един бутон утвърждава петте образеца (версия + SHA-256)
 * и упълномощава поименно хората с модула „Договори“. Изпраща се само по действащо одобрение със
 * същия хеш и само от човек, който е в снимката. Нов текст или нов човек = ново натискане.
 */
import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { listActiveMembers } from "@/lib/team/repository";
import { canSee } from "@/lib/team/roles";
import type { TeamActor } from "@/lib/team/session";
import { dataBg, denSofia } from "./dati-rules";
import { FIRMA } from "./firma";
import { heshNaObrazec } from "./hesh";
import { OBRAZCI, eZagotovka } from "./obrazci";
import { pariDogovor } from "./pari-rules";
import { proveriObrazec } from "./proverka-rules";
import { type SaobshtenieRezultat, pusniSaobshtenieEkip } from "./saobshtenie-ekip";
import { type Otkade, type Rez, logGreshka, ne } from "./sreda";
import { GRANICI, GRANICI_MESECHNO, GRANICI_VNEDRYAVANE, PODDRAZHKA_CENI } from "./stoinosti";
import { DOGOVOR_VIDOVE, type DogovorVid } from "./tipove";

export interface Upalnomoshten {
  id: string;
  ime: string;
}
export interface OdobrenieRed {
  id: string;
  partida: string;
  obrazec_vid: DogovorVid;
  obrazec_versia: string;
  obrazec_sha256: string;
  tekst_upalnomoshtavane: string;
  hora: Upalnomoshten[];
  odobril: string;
  odobren_at: string;
}

export interface SastoyanieOdobrenie {
  /** може ли екипът да изпраща по всичките пет */
  deistva: boolean;
  /** трябва ли собственикът да натисне (пак) */
  nuzhno: boolean;
  /** защо е нужно, готови изречения за екрана */
  prichini: string[];
  /** не може да се одобри, докато образец е заготовка или има грешка */
  prechki: string[];
  odobren_at: string | null;
  obrazci: { vid: DogovorVid; ime: string; versia: string; sha256: string; odobren: boolean }[];
  /** хората с модула сега; `upalnomoshten` = влиза ли в действащото одобрение */
  hora: (Upalnomoshten & { upalnomoshten: boolean })[];
  /** изпратени и неподписани договори по друг текст: след одобрението не могат да се подпишат */
  shte_sprat: number;
  /** точният текст, който се записва при натискане */
  tekst: string;
}

/** Действащите одобрения по вид. Хвърля при грешка в базата: „няма одобрение“ и „не знам“ са различни неща. */
async function deistvashti(): Promise<Map<DogovorVid, OdobrenieRed>> {
  const { data, error } = await createServiceClient().from("dogovor_odobrenia").select("*").is("spryan_at", null);
  if (error) throw new Error(error.message);
  return new Map(((data ?? []) as OdobrenieRed[]).map((r) => [r.obrazec_vid, r]));
}

type SOdobrenie = { id: string; obrazec_vid: DogovorVid; odobrenie_id: string | null };
/** Кои договори са изпратени по друг текст от този за вида им: само със същия хеш клиентът може да подпише. */
async function poDrugTekst(redove: SOdobrenie[], tekushti: (vid: DogovorVid) => string | undefined): Promise<Set<string>> {
  const ids = [...new Set(redove.map((d) => d.odobrenie_id).filter((x) => x !== null))];
  if (!ids.length) return new Set();
  const { data, error } = await createServiceClient().from("dogovor_odobrenia").select("id, obrazec_sha256").in("id", ids);
  if (error) throw new Error(error.message);
  const sha = new Map(((data ?? []) as Pick<OdobrenieRed, "id" | "obrazec_sha256">[]).map((x) => [x.id, x.obrazec_sha256]));
  return new Set(redove.filter((d) => d.odobrenie_id && sha.get(d.odobrenie_id) !== tekushti(d.obrazec_vid)).map((d) => d.id));
}

/** Чакащите подпис, чийто образец вече е сменен и одобрен наново: линкът им не работи. Не хвърля: базата пак ги спира. */
export async function sasSmenenObrazec(redove: SOdobrenie[]): Promise<Set<string>> {
  if (!redove.length) return new Set();
  try {
    const d = await deistvashti();
    return await poDrugTekst(redove, (vid) => d.get(vid)?.obrazec_sha256);
  } catch (e) {
    logGreshka("сменен образец", null, e);
    return new Set();
  }
}

async function shteSprat(sha: Map<DogovorVid, string>): Promise<number> {
  const { data, error } = await createServiceClient().from("dogovori").select("id, obrazec_vid, odobrenie_id").in("status", ["izpraten", "otvoren"]).gte("valid_until", denSofia());
  if (error) throw new Error(error.message);
  return (await poDrugTekst((data ?? []) as SOdobrenie[], (vid) => sha.get(vid))).size;
}

/** Хората, които влизат в упълномощаването: активните с модула. */
export async function horaSModula(): Promise<Upalnomoshten[]> {
  return (await listActiveMembers()).filter((m) => canSee(m, "dogovori")).map((m) => ({ id: m.id, ime: m.full_name.trim() }));
}

export function tekstUpalnomoshtavane(a: { data: string; obrazci: { ime: string; versia: string; sha256: string }[]; hora: Upalnomoshten[] }): string {
  const g = (x: { min: number; max: number }) => `от ${pariDogovor(x.min)} до ${pariDogovor(x.max)}`;
  return [
    `Днес, ${dataBg(a.data)}, подписаният ${FIRMA.upravitel}, управител и представляващ ${FIRMA.ime}, ЕИК ${FIRMA.eik}, със седалище и адрес на управление ${FIRMA.adres}:`,
    "",
    "I. УТВЪРЖДАВАМ следните типови договори, всеки с посочената версия и SHA-256 на текста:",
    ...a.obrazci.map((o, i) => `${i + 1}. ${o.ime}, версия ${o.versia}, SHA-256 ${o.sha256}`),
    "",
    "II. УПЪЛНОМОЩАВАМ следните лица, всяко поотделно:",
    ...(a.hora.length ? a.hora.map((h, i) => `${i + 1}. ${h.ime}`) : ["(няма вписани лица, договорите ги изпраща само управителят)"]),
    "",
    "от името и за сметка на дружеството:",
    "1. да попълват, предлагат и сключват, електронно чрез личния си профил в системата или на хартия, договори само по утвърдените образци;",
    `2. да определят цената без ДДС в тези граници: AI инсталация ${g(GRANICI.ai_instalacia)}; система по поръчка ${g(GRANICI.sistema)}; обучение на фирма ${g(GRANICI.obuchenie_firma)}; гласов агент ${g(GRANICI_MESECHNO.agent)} на месец; маркетинг ${g(GRANICI_MESECHNO.marketing)} на месец; еднократно внедряване към месечен договор ${g(GRANICI_VNEDRYAVANE)}; поддръжка ${pariDogovor(PODDRAZHKA_CENI.osnovna)} или ${pariDogovor(PODDRAZHKA_CENI.s_kibersigurnost)} на месец; програмите на Академията по каталога;`,
    "3. да получават изявленията на клиентите по тези договори.",
    "",
    "III. УПЪЛНОМОЩЕНИТЕ НЯМАТ ПРАВО:",
    "1. да променят текста на образците и да дават обещания извън него;",
    "2. да получават плащания в брой или по лична сметка;",
    "3. да сключват договори с бюджетни организации, с европейско или друго публично финансиране, с фирми извън Европейския съюз, с потребители в чужбина, с клиенти с чувствителни данни, с допълнителни уговорки, с посочена сума, платена преди подписването, с хостинг при дружеството, с гласов агент на акаунт на дружеството, със запис на разговори, с поддръжка, включена в цената, с гласов агент или маркетинг без еднократно внедряване, с обещание за гаранция, връщане на пари, отстъпка или безплатна работа, което не е част от утвърдения образец, или с клиенти, чиито управители представляват само заедно;",
    "4. да преупълномощават и да договарят сами със себе си или със свързани с тях лица.",
    "Договорите извън тези граници ги сключва само управителят.",
    "",
    "IV. Упълномощаването важи до оттеглянето му, до ново одобрение или до спиране на достъпа на лицето до системата.",
  ].join("\n");
}

export async function sastoyanieOdobrenie(): Promise<SastoyanieOdobrenie> {
  const [d, hora] = await Promise.all([deistvashti(), horaSModula()]);
  const obrazci = DOGOVOR_VIDOVE.map((vid) => {
    const o = OBRAZCI[vid];
    const sha256 = heshNaObrazec(o);
    return { vid, ime: o.ime, versia: o.versia, sha256, odobren: d.get(vid)?.obrazec_sha256 === sha256 };
  });
  const shte_sprat = await shteSprat(new Map(obrazci.map((o) => [o.vid, o.sha256])));
  const vklyucheni = new Set([...d.values()][0]?.hora.map((h) => h.id) ?? []);
  const seg = hora.map((h) => ({ ...h, upalnomoshten: vklyucheni.has(h.id) }));
  const prichini = [
    ...(d.size === 0 ? ["Образците още не са одобрени."] : obrazci.filter((o) => !o.odobren).map((o) => `Текстът или границите на „${o.ime}“ са сменени и чакат ново одобрение.`)),
    ...(d.size ? seg.filter((h) => !h.upalnomoshten).map((h) => `${h.ime} още не е в упълномощаването.`) : []),
  ];
  const prechki = DOGOVOR_VIDOVE.flatMap((vid) => {
    const o = OBRAZCI[vid];
    if (eZagotovka(o)) return [`„${o.ime}“ още е заготовка.`];
    return proveriObrazec(o).length ? [`В „${o.ime}“ има грешка в текста.`] : [];
  });
  return {
    deistva: obrazci.every((o) => o.odobren),
    nuzhno: prichini.length > 0,
    prichini,
    prechki,
    odobren_at: [...d.values()][0]?.odobren_at ?? null,
    obrazci,
    hora: seg,
    shte_sprat,
    tekst: tekstUpalnomoshtavane({ data: denSofia(), obrazci, hora }),
  };
}

/**
 * Бутонът „Одобрявам образците и упълномощавам екипа“. `tekst` е текстът, който собственикът е
 * видял: сменило ли се е нещо междувременно (деплой, нов човек), иска се да го прочете пак.
 */
export async function odobri(actor: TeamActor, a: { tekst: string } & Otkade): Promise<Rez<{ partida: string; saobshtenie: SaobshtenieRezultat }>> {
  if (actor.kind !== "owner") return ne("Образците ги одобрява само Ивайло.");
  let s: SastoyanieOdobrenie;
  try {
    s = await sastoyanieOdobrenie();
  } catch (e) {
    logGreshka("одобрение", null, e);
    return ne("Не успях да прочета образците. Опитай пак след минута.");
  }
  if (s.prechki.length) return ne(s.prechki.join(" "));
  if (a.tekst.replace(/\r\n?/g, "\n").trim() !== s.tekst) return ne("Нещо се е сменило, докато четеше. Презареди страницата и прегледай пак.");
  const { data, error } = await createServiceClient().rpc("dogovor_odobri", {
    p_obrazci: s.obrazci.map(({ vid, versia, sha256 }) => ({ vid, versia, sha256 })),
    p_tekst: s.tekst,
    p_hora: s.hora.map(({ id, ime }) => ({ id, ime })),
    p_odobril: actor.name,
    p_ip: a.ip,
    p_ua: a.ua,
  });
  if (error || !data) {
    logGreshka("одобрение", null, error?.message);
    return ne("Одобрението не се записа. Опитай пак.");
  }
  return { ok: true, partida: String(data), saobshtenie: await pusniSaobshtenieEkip() };
}

/** Може ли този човек да изпрати по този образец сега: одобрението или защо не. */
export async function odobrenieZaIzprashtane(actor: TeamActor, vid: DogovorVid): Promise<Rez<{ odobrenie: OdobrenieRed }>> {
  let o: OdobrenieRed | undefined;
  try {
    o = (await deistvashti()).get(vid);
  } catch (e) {
    logGreshka("одобрение", null, e);
    return ne("Не успях да проверя одобрението. Опитай пак след минута.");
  }
  const sobstvenik = actor.kind === "owner";
  if (!o || o.obrazec_sha256 !== heshNaObrazec(OBRAZCI[vid]))
    return ne(sobstvenik ? "Първо одобри образците с бутона в „Договори“." : "Образецът чака одобрение от Ивайло. Черновата е запазена, ще можеш да я изпратиш след това.");
  if (!sobstvenik && !o.hora.some((h) => h.id === actor.member.id)) return ne("Още не си в упълномощаването. Кажи на Ивайло да натисне „Одобрявам“ в „Договори“.");
  return { ok: true, odobrenie: o };
}
