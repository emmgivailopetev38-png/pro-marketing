/* Известията в Пулс от чата: „написа контакт“ и „спрете да ме търсите“. */

import { edinVid, izvadiKontakt, type Rezultat } from "@/lib/chatbot/gotovi";
import type { Kanal } from "@/lib/chatbot/gotovi/tipove";
import { umen } from "@/lib/chatbot/gotovi/umen";
import type { ChatZapis } from "@/lib/chatbot/gotovi/zapis";
import { skasi } from "@/lib/puls/rules";
import { zapishiPuls } from "@/lib/puls/zapis";
import { eOtkaz, kontaktVTeksta, otBrauzara, sledOtkaz, type Baza, type Kontakt, type Razgovor } from "./razgovor";

/**
 * Таван за денонощие, поотделно за всеки вид: чужд скрипт не бива да залее телефона на Ивайло,
 * а написаните номера не бива да изядат мястото на отказите.
 */
const IZVESTIYA_NA_DEN = 20;

async function nadTavana(sb: Baza, vid: "chat-kontakt" | "chat-otkaz", polucheno: Date): Promise<boolean> {
  const { count } = await sb
    .from("puls_sabitia")
    .select("id", { count: "exact", head: true })
    .ilike("dedupe_key", `${vid}:%`)
    .gte("created_at", new Date(polucheno.getTime() - 24 * 3600_000).toISOString());
  if ((count ?? 0) < IZVESTIYA_NA_DEN) return false;
  console.error(`[chatbot] таванът за известията ${vid} (${IZVESTIYA_NA_DEN}) е стигнат, известието не тръгна`);
  return true;
}

const citat = (z: ChatZapis): string => `„${skasi(z.message.replace(/\s+/g, " ").trim(), 300)}“`;
const PREDI_OTKAZ = "Преди това в чата поиска да не го търсим.";
const redKontakt = (...k: Array<string | null | undefined>): string => skasi(k.filter(Boolean).join(" · "), 300);
/** „0888 111 111“, „+359888111111“ и „888111111“ са един номер. */
const vid = (telefon: string): string => edinVid(izvadiKontakt(telefon)?.telefon ?? telefon);

const KANAL: Record<Kanal, string> = { viber: "Viber", whatsapp: "WhatsApp", imeil: "имейл", obazhdane: "обаждане" };

/** „Звъннете ми утре след 14 на 0888…“: същото, което чатът е сложил във формата. След отказ обвивката не вади нищо. */
function kogaIKak(z: ChatZapis, razgovor: Razgovor | null): string[] {
  if (z.v !== 2) return [];
  const tiho = z.tiho === true || sledOtkaz(z, razgovor);
  const f = umen.otgovori({ tekst: z.message }, z.sastoyanie, { tiho }).zaFormata;
  return [...(f?.koga ? [`Удобно време: ${f.koga}`] : []), ...(f?.kanal ? [`Канал: ${KANAL[f.kanal]}`] : [])];
}

/** Само написаното, което го няма в разговора. Картонът вече има записаното от формата. */
function novoto(k: Kontakt, zapisano: Razgovor): Kontakt | null {
  const telefon = k.telefon && vid(k.telefon) !== vid(zapisano.visitor_phone ?? "") ? k.telefon : undefined;
  const imeil = k.imeil && k.imeil.toLowerCase() !== zapisano.visitor_email?.trim().toLowerCase() ? k.imeil : undefined;
  return telefon || imeil ? { ...(telefon ? { telefon } : {}), ...(imeil ? { imeil } : {}) } : null;
}

/**
 * Казва на Ивайло каквото той иначе ще види само в дневника. `razgovor` е прочетеното ПРЕДИ
 * тази заявка да се запише; null, ако дневникът е пълен и разговорът още няма ред.
 */
export async function izvesti(sb: Baza, z: ChatZapis, r: Rezultat | null, razgovor: Razgovor | null, polucheno: Date): Promise<void> {
  const koy = razgovor?.id ?? z.sessionId;
  const url = razgovor ? `/admin/chatbots/${razgovor.id}` : "/admin/chatbots";
  const napisan = kontaktVTeksta(z);
  if (eOtkaz(z, r, razgovor)) return izvestiZaOtkaz(sb, z, razgovor, napisan, { koy, url }, polucheno);
  if (!napisan) return;

  const imaKarton = Boolean(razgovor?.contact_id);
  // „Искам да преместя часа си, 0888…“ е ново и с познат номер: важното е какво иска.
  const k = razgovor && imaKarton && !r?.sKontakt ? novoto(napisan, razgovor) : napisan;
  if (!k || (await nadTavana(sb, "chat-kontakt", polucheno))) return;
  const vidat = k.telefon ? "телефон" : "имейл";
  const zaglavie = r?.sKontakt ?? (imaKarton ? `написа друг ${vidat} след формата` : `написа ${vidat} в разговора`);
  await zapishiPuls({
    tema: "zapitvane",
    vazhnost: "normalno",
    zaglavie: `Чат на сайта: ${zaglavie}`,
    tekst: [
      redKontakt(k.telefon, k.imeil),
      citat(z),
      ...kogaIKak(z, razgovor),
      ...(sledOtkaz(z, razgovor) ? [PREDI_OTKAZ] : []),
      ...(imaKarton || r?.sKontakt ? [] : ["Картон има чак след изпратена форма."]),
    ].join("\n"),
    url,
    // Едно на разговор и на намерение („пише за записан час“). След формата ключът носи и новия
    // контакт, иначе известието отпада като повторно.
    dedupe_key: skasi(`chat-kontakt:${koy}${r?.sKontakt ? `:${r.namerenie}` : ""}${imaKarton ? `:${k.telefon ? edinVid(k.telefon) : k.imeil}` : ""}`, 200),
  });
}

/**
 * „Спрете да ми звъните“. Чатът сам не спира нищо: Ивайло го прочита и спира обажданията. Без контакт
 * в текста и в разговора няма кого да спрем, затова известие няма. „vazhno“ минава и през тихите
 * часове: „normalno“ нощем влиза само в лентата и телефонът не звънва.
 */
async function izvestiZaOtkaz(
  sb: Baza,
  z: ChatZapis,
  razgovor: Razgovor | null,
  napisan: Kontakt | null,
  { koy, url }: { koy: string; url: string },
  polucheno: Date,
): Promise<void> {
  const pomni = otBrauzara(z);
  const kontakt =
    redKontakt(napisan?.telefon, napisan?.imeil) ||
    redKontakt(razgovor?.visitor_phone, razgovor?.visitor_email) ||
    redKontakt(pomni.phone, pomni.email);
  if (!kontakt && !razgovor?.contact_id) return;
  // Отказ с още един номер или имейл е ново известие, и отказ на друг човек от същия браузър също;
  // повторен отказ за същия номер не е. Без нов контакт в текста ключът носи познатия.
  const nov = napisan && razgovor ? novoto(napisan, razgovor) : napisan;
  const poznat = [razgovor?.visitor_phone, razgovor?.visitor_email, pomni.phone, pomni.email].find(Boolean);
  const novKlyuch =
    [nov?.telefon && edinVid(nov.telefon), nov?.imeil].filter(Boolean).join("+") ||
    (poznat ? `znaem-${poznat.includes("@") ? poznat.trim().toLowerCase() : vid(poznat)}` : "");
  if (await nadTavana(sb, "chat-otkaz", polucheno)) return;
  await zapishiPuls({
    tema: "zapitvane",
    vazhnost: "vazhno",
    zaglavie: "Чат на сайта: иска да не го търсим",
    tekst: [kontakt, citat(z), sledOtkaz(z, razgovor) && PREDI_OTKAZ, "Прочети го: ако е отказ, спри обажданията и съобщенията към този човек."].filter(Boolean).join("\n"),
    url: razgovor?.contact_id ? `/admin/clients/${razgovor.contact_id}` : url,
    dedupe_key: skasi(`chat-otkaz:${koy}${novKlyuch ? `:${novKlyuch}` : ""}`, 200),
  });
}
