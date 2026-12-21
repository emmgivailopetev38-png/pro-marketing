/**
 * „Отзиви от срещите“ (15.12.2026): 70 кратки вертикални клипа от записи на срещи.
 * На екрана е само Ивайло; гласът на човека е с променена височина; без име, фирма и град.
 *
 * Данните са в otzivi-sreshti.json (генерира се от crm_manifest.py, не се пипа на ръка).
 * Тук: типовете, търсенето, адресите и готовите съобщения. Без "server-only":
 * ползват го публичните страници, „Материали“ и CRM маякът (lib/crm/demo-views.ts).
 *
 * Медията: видеата са в ЧАСТНИЯ бъкет ekip-video (otzivi-sreshti/<id>.mp4 и <id>-leko.mp4)
 * и се отварят само през /otzivi/sreshti/media/<файл> (бял списък по JSON-а → подписан линк).
 * Обложките са статични: public/otzivi-sreshti/<id>.jpg (540×960).
 */
import danni from "./otzivi-sreshti.json";

export type KlipVid = "otziv" | "moment" | "reakcia";

export interface SreshtiGrupa {
  kluch: string;
  ime: string;
  broi: number;
}

export interface SreshtiKlip {
  id: string;
  grupa: string;
  etiket: string;
  vid: KlipVid;
  sek: number;
  /** citati[0] е куката на клипа */
  citati: string[];
}

export const SRESHTI_PAPKA: string = danni.papka;
export const SRESHTI_GRUPI: SreshtiGrupa[] = danni.grupi;
export const SRESHTI_KLIPOVE: SreshtiKlip[] = danni.klipove as SreshtiKlip[];

export const SRESHTI_SITE = "https://promarketing.pw";
export const SRESHTI_PODPIS = "🌐 promarketing.pw";
/** Ключът за записа на час (`v=`), както в /otzivi. */
export const SRESHTI_V = "otzivi-sreshti";

const VID_RED: Record<KlipVid, number> = { otziv: 0, moment: 1, reakcia: 2 };

export const VID_LABEL: Record<KlipVid, string> = {
  otziv: "⭐ Отзив",
  moment: "💬 Момент от среща",
  reakcia: "😮 Реакция на среща",
};

export function nameriKlip(id: string): SreshtiKlip | undefined {
  return SRESHTI_KLIPOVE.find((k) => k.id === id);
}

export function nameriGrupa(kluch: string): SreshtiGrupa | undefined {
  return SRESHTI_GRUPI.find((g) => g.kluch === kluch);
}

/** Куката: първият цитат. */
export function kuka(k: SreshtiKlip): string {
  return k.citati[0] ?? "";
}

/** 81 → „1:21“ */
export function vreme(sek: number): string {
  const s = Math.max(0, Math.round(sek));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Клиповете на групата: отзивите отгоре, после моментите и реакциите (редът от JSON-а вътре). */
export function klipoveNaGrupa<T extends SreshtiKlip = SreshtiKlip>(kluch: string, klipove: T[] = SRESHTI_KLIPOVE as T[]): T[] {
  return klipove
    .map((k, i) => ({ k, i }))
    .filter(({ k }) => k.grupa === kluch)
    .sort((a, b) => VID_RED[a.k.vid] - VID_RED[b.k.vid] || a.i - b.i)
    .map(({ k }) => k);
}

/** Групите с клиповете им (празните групи отпадат). */
export function poGrupi<T extends SreshtiKlip = SreshtiKlip>(klipove: T[] = SRESHTI_KLIPOVE as T[]): Array<{ grupa: SreshtiGrupa; klipove: T[] }> {
  return SRESHTI_GRUPI.map((grupa) => ({ grupa, klipove: klipoveNaGrupa(grupa.kluch, klipove) })).filter((g) => g.klipove.length > 0);
}

/** Само дългите отзиви (vid „otziv“), в реда на групите. */
export function samoOtzivi<T extends SreshtiKlip = SreshtiKlip>(klipove: T[] = SRESHTI_KLIPOVE as T[]): T[] {
  return poGrupi(klipove).flatMap((g) => g.klipove.filter((k) => k.vid === "otziv"));
}

// ——— адресите ———

export const PAT_VSICHKI = "/otzivi/sreshti";
export const patKlip = (id: string) => `${PAT_VSICHKI}/${id}`;
export const patGrupa = (kluch: string) => `${PAT_VSICHKI}/grupa/${kluch}`;
export const patKorica = (id: string) => `/otzivi-sreshti/${id}.jpg`;
export const patVideo = (id: string) => `${PAT_VSICHKI}/media/${id}.mp4`;
export const patLeko = (id: string) => `${PAT_VSICHKI}/media/${id}-leko.mp4`;
export const patSvali = (id: string, leko = true) => `${leko ? patLeko(id) : patVideo(id)}?svali=1`;

export const adresVsichki = () => `${SRESHTI_SITE}${PAT_VSICHKI}`;
export const adresKlip = (id: string) => `${SRESHTI_SITE}${patKlip(id)}`;
export const adresGrupa = (kluch: string) => `${SRESHTI_SITE}${patGrupa(kluch)}`;

// ——— медията: белият списък ———

export type MediaVid = "video" | "leko";

/**
 * „<id>.mp4“ / „<id>-leko.mp4“ → кой клип и кой файл. Всичко, което не е точно
 * такъв файл на клип от JSON-а, е null (→ 404). Нищо друго от бъкета не минава.
 */
export function mediaFail(fail: string): { klip: SreshtiKlip; vid: MediaVid; path: string } | null {
  const m = /^([a-z0-9-]{1,80}?)(-leko)?\.mp4$/.exec(fail);
  if (!m) return null;
  const klip = nameriKlip(m[1]);
  if (!klip) return null;
  const vid: MediaVid = m[2] ? "leko" : "video";
  return { klip, vid, path: `${SRESHTI_PAPKA}/${fail}` };
}

/** Номерът на клипа в групата му (1, 2, …), за името на файла. */
export function nomerVGrupata(k: SreshtiKlip): number {
  return klipoveNaGrupa(k.grupa).findIndex((x) => x.id === k.id) + 1;
}

/** „Отзив от среща · кредитен консултант 17.mp4“ */
export function imeZaSvalyane(k: SreshtiKlip): string {
  const opis = k.etiket.replace(/\s*·\s*/g, ", ");
  return `Отзив от среща · ${opis.charAt(0).toLowerCase()}${opis.slice(1)} ${nomerVGrupata(k)}.mp4`;
}

// ——— готовите съобщения (на „ти“, до 2 изречения, линкът на отделен ред, подписът) ———

/** Кой говори в клипа (за съобщението за един клип). */
const KOI: Record<string, string> = {
  "krediten-konsultant": "наш клиент, кредитен консултант",
  terapevt: "наш клиент, холистичен терапевт",
  supermarketi: "наш клиент със супермаркети",
  "onlain-platforma": "наш клиент с онлайн платформа",
  "onlain-magazini": "наш клиент с онлайн магазини",
  stroitel: "наш клиент, строител на къщи",
  kursisti: "курсист от обученията ни",
  kolegi: "колега консултант",
};

/** С кого са срещите (за съобщението за група). */
const SKOGO: Record<string, string> = {
  "krediten-konsultant": "с наш клиент, кредитен консултант",
  terapevt: "с наш клиент, холистичен терапевт",
  supermarketi: "с наш клиент със супермаркети",
  "onlain-platforma": "с наш клиент с онлайн платформа",
  "onlain-magazini": "с наш клиент с онлайн магазини",
  stroitel: "с наш клиент, строител на къщи",
  kursisti: "с курсисти от обученията ни",
  kolegi: "с колеги консултанти",
};

const malkaParva = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const otImeto = (g: SreshtiGrupa | undefined) => malkaParva((g?.ime ?? "").split(" · ")[0] || "наш клиент");

function sabrano(tekst: string, link: string): string {
  return [tekst, link, SRESHTI_PODPIS].join("\n");
}

export function tekstKlip(k: SreshtiKlip): string {
  const g = nameriGrupa(k.grupa);
  if (k.grupa === "reakcii") {
    return `Пращам ти кратко видео от наша среща, ${k.sek} секунди: как реагира човек, още преди да работим заедно. Какво ще кажеш, като го чуеш?`;
  }
  return `Пращам ти кратко видео от наша среща, ${k.sek} секунди: ${KOI[k.grupa] ?? otImeto(g)} разказва със свои думи. Какво ще кажеш, като го чуеш?`;
}

export function tekstGrupa(g: SreshtiGrupa, broi = g.broi): string {
  if (g.kluch === "reakcii") {
    return `Събрах ти ${broi} кратки видеа: как реагират хора на среща с нас, още преди да работим заедно. Кое ти направи най-силно впечатление?`;
  }
  return `Събрах ти ${broi} кратки видеа от срещите ни ${SKOGO[g.kluch] ?? `с ${otImeto(g)}`}. Кое ти направи най-силно впечатление?`;
}

export function tekstVsichki(broi = SRESHTI_KLIPOVE.length): string {
  return `Събрах ти на едно място ${broi} кратки видеа от наши срещи с клиенти и курсисти. Кое от тях е най-близо до работата ти?`;
}

export const saobshtenieKlip = (k: SreshtiKlip) => sabrano(tekstKlip(k), adresKlip(k.id));
export const saobshtenieGrupa = (g: SreshtiGrupa, broi?: number) => sabrano(tekstGrupa(g, broi), adresGrupa(g.kluch));
export const saobshtenieVsichki = (broi?: number) => sabrano(tekstVsichki(broi), adresVsichki());

/** Честният ред под заглавието (публичните страници). */
export const CHESTEN_RED = "Хората са без име и без лице, гласът им е променен. Думите са истински, от записи на срещите.";
