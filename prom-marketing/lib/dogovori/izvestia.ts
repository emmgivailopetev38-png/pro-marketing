/**
 * Известията по договорите (24.12.2026): до Ивайло (Пулс + поща) и до търговеца (поща).
 * Известие, не въпрос. В Пулс няма име на клиент. Нищо тук не хвърля.
 */
import "server-only";
import { type SendAttachment, sendEmail } from "@/lib/email/resend";
import { imeilDoSobstvenika, sobstvenikImeil } from "@/lib/notifications/sobstvenik-imeil";
import { sglobiPismo, type PismoDoSobstvenika } from "@/lib/notifications/sobstvenik-imeil-rules";
import { zapishiPuls } from "@/lib/puls/zapis";
import { notifyMessage } from "@/lib/team/notify";
import { kogaBg } from "./imeili";
import { obrazec } from "./obrazci";
import { pariDogovor } from "./pari-rules";
import { dogovorEkipAdres, dogovorEkipPat, logGreshka } from "./sreda";
import { dogovorNomer } from "./status-rules";
import { zapochvane } from "./zapochvane";
import type { DogovorRed } from "./tipove";

type D = Pick<DogovorRed, "id" | "nomer" | "created_at" | "obrazec_vid" | "klient_ime" | "owner_id" | "sazdal" | "cena_kraina" | "cena_mesechno">;
const nomer = (d: D) => dogovorNomer(d.nomer, d.created_at);
const suma = (d: D) =>
  [d.cena_kraina !== null ? `${pariDogovor(Number(d.cena_kraina))} общо` : "", d.cena_mesechno !== null ? `${pariDogovor(Number(d.cena_mesechno))} на месец без ДДС` : ""].filter(Boolean).join(" · ");

function pismo(d: D, tema: string, zaglavie: string, oshte: PismoDoSobstvenika["redove"] = [], zabelezhka?: string): PismoDoSobstvenika {
  return {
    tema,
    zaglavie,
    redove: [
      { etiket: "Договор", stoinost: `№ ${nomer(d)}, ${obrazec(d.obrazec_vid).ime}` },
      { etiket: "Клиент", stoinost: d.klient_ime },
      { etiket: "Цена", stoinost: suma(d) },
      { etiket: "Търговец", stoinost: d.sazdal },
      ...oshte,
    ],
    zabelezhka,
    butoni: [{ text: "Отвори договора", url: dogovorEkipAdres(d.id) }],
  };
}

async function puls(d: D, a: { vid: string; zaglavie: string; vazhno: boolean }): Promise<void> {
  await zapishiPuls({
    tema: "prodazhba",
    vazhnost: a.vazhno ? "vazhno" : "normalno",
    zaglavie: a.zaglavie,
    tekst: `${obrazec(d.obrazec_vid).ime}. Търговец: ${d.sazdal}`,
    url: dogovorEkipPat(d.id),
    izvor: "dogovori",
    dedupe_key: `dogovor-${a.vid}:${d.id}`,
  });
}

async function targovec(d: D, body: string): Promise<void> {
  if (!d.owner_id) return; // договорът е на Ивайло
  try {
    await notifyMessage({ recipientKeys: [d.owner_id], authorName: "Договори", body, threadTitle: `Договор № ${nomer(d)}`, href: dogovorEkipPat(d.id) });
  } catch (e) {
    logGreshka("известие до търговеца", d.id, e);
  }
}

/** Нашето копие с PDF: то е и известието до Ивайло по пощата. */
export async function pratiKopieNie(d: D & Pick<DogovorRed, "podpisan_at" | "podpisal_ime" | "danni" | "saglasia" | "harti_zapochni_vednaga">, pdf: SendAttachment, signali: string[] = []): Promise<{ error: string | null }> {
  const { subject, html, text } = sglobiPismo(
    pismo(d, `Подписан договор № ${nomer(d)} · ${d.klient_ime}`, `${d.klient_ime} подписа договора. Копието е прикачено.`, [
      { etiket: "Подписал", stoinost: d.podpisal_ime },
      { etiket: "Кога", stoinost: d.podpisan_at ? kogaBg(d.podpisan_at) : null },
      ...zapochvane(d),
    ], signali.length ? `Провери подписа: ${signali.join(" ")}` : undefined),
  );
  return sendEmail({ to: sobstvenikImeil(), subject, html, text, attachments: [pdf], tags: [{ name: "potok", value: "dogovor" }], idempotencyKey: `dogovor-kopie-nie:${d.id}` });
}

/** Пулс + търговецът, веднага след подписа. Писмото с PDF до Ивайло е pratiKopieNie. */
export async function izvestiPodpisan(d: D & Pick<DogovorRed, "kopie_klient_at">): Promise<void> {
  await puls(d, { vid: "podpisan", zaglavie: `Подписан договор № ${nomer(d)}`, vazhno: true });
  await targovec(d, `${d.klient_ime} подписа договор № ${nomer(d)}. ${d.kopie_klient_at ? "Подписаното копие е изпратено на клиента." : "Копието до клиента още не е тръгнало, системата го праща сама и опитва пак, ако не стане. Можеш да свалиш PDF-а от договора."}`);
}

/** PDF-ът не се направи: Ивайло научава за подписа и без него. */
export async function izvestiBezPdf(d: D & Pick<DogovorRed, "podpisan_at" | "podpisal_ime">): Promise<void> {
  await imeilDoSobstvenika(
    pismo(d, `Подписан договор № ${nomer(d)} · ${d.klient_ime}`, `${d.klient_ime} подписа договора. Подписан е, копието се подготвя.`, [
      { etiket: "Подписал", stoinost: d.podpisal_ime },
      { etiket: "Кога", stoinost: d.podpisan_at ? kogaBg(d.podpisan_at) : null },
    ], "PDF-ът не се направи от първия път. Системата опитва пак сама и тогава праща копието до клиента и до теб."),
    { vid: "dogovor", idempotencyKey: `dogovor-bez-pdf:${d.id}` },
  );
}

/** 15 грешни кода: подписът е спрян, докато търговецът не удължи линка. */
export async function izvestiSpryan(d: D): Promise<void> {
  const den = new Date().toISOString().slice(0, 10);
  await puls(d, { vid: `spryan-${den}`, zaglavie: `Спрян подпис по договор № ${nomer(d)}: много грешни кодове`, vazhno: true });
  await imeilDoSobstvenika(pismo(d, `Много грешни кодове по договор № ${nomer(d)} · ${d.klient_ime}`, "По договора са въведени 15 грешни кода. Подписът е спрян.", [], "Обади се на клиента. Ако е бил той, търговецът отваря линка наново с „Удължи“."), { vid: "dogovor", idempotencyKey: `dogovor-spryan:${d.id}:${den}` });
  await targovec(d, `По договор № ${nomer(d)} (${d.klient_ime}) са въведени 15 грешни кода и подписът е спрян. Обади се на клиента. Ако е бил той, натисни „Удължи“ и линкът тръгва наново.`);
}

/** Търговецът предава черновата: той няма право да я изпрати сам. */
export async function izvestiPredaden(d: D, a: { koi: string; zashto: string }): Promise<void> {
  const chas = new Date().toISOString().slice(0, 13);
  await puls(d, { vid: `predaden-${chas}`, zaglavie: `Договор № ${nomer(d)} чака теб`, vazhno: true });
  await imeilDoSobstvenika(pismo(d, `Договор № ${nomer(d)} чака теб · ${d.klient_ime || "без име"}`, `${a.koi} подготви договора и ти го предава за изпращане.`, [{ etiket: "Защо", stoinost: a.zashto }]), { vid: "dogovor", idempotencyKey: `dogovor-predaden:${d.id}:${chas}` });
}

/** Ивайло изпрати предадената чернова: търговецът поема линка. */
export async function izvestiIzpratenOtSobstvenika(d: D, samoHarti: boolean): Promise<void> {
  const kakvo = `Ивайло изпрати договор № ${nomer(d)} (${d.klient_ime}).`;
  await targovec(d, samoHarti ? `${kakvo} Подписва се само на хартия, от всички управители. Отвори го, свали PDF-а и качи скана след подписа.` : `${kakvo} Отвори го, копирай линка и го прати на клиента.`);
}

/** Решението на Ивайло по заявения отказ. */
export async function izvestiReshenOtkaz(d: D, priet: boolean): Promise<void> {
  await targovec(d, `По договор № ${nomer(d)} (${d.klient_ime}): ${priet ? "отказът е приет, спри работата." : "отказът е върнат, договорът важи."}`);
}

/** Заявен отказ, който чака решението на собственика. Статусът на договора НЕ е сменен. */
export async function izvestiZayavenOtkaz(d: D & Pick<DogovorRed, "otkaz_zayaven_at">, a: { ime: string; imeil: string; zashto: string; potvarden: boolean; vrashtane_do: string }): Promise<void> {
  await puls(d, { vid: "zayaven-otkaz", zaglavie: `Заявен отказ от договор № ${nomer(d)}: реши го`, vazhno: true });
  await imeilDoSobstvenika(
    pismo(
      d,
      `Заявен отказ от договор № ${nomer(d)} · ${d.klient_ime}`,
      "От страницата на договора е пратено изявление за отказ. Договорът не е променен, докато не решиш.",
      [
        { etiket: "Вписано име", stoinost: a.ime },
        { etiket: "Вписан имейл", stoinost: a.imeil },
        { etiket: "Кога", stoinost: d.otkaz_zayaven_at ? kogaBg(d.otkaz_zayaven_at) : null },
        { etiket: "Защо чака теб", stoinost: a.zashto },
        { etiket: "Ако е от клиента, парите се връщат до", stoinost: a.vrashtane_do },
      ],
      `Обади се на клиента и натисни „Приемам отказа“ или „Не е от клиента“ в договора. Срокът тече от мига на изявлението.${a.potvarden ? "" : " Потвърждението за получаване още не е тръгнало, системата опитва пак."}`,
    ),
    { vid: "dogovor", idempotencyKey: `dogovor-zayaven-otkaz:${d.id}:${d.otkaz_zayaven_at}` },
  );
  await targovec(d, `По договор № ${nomer(d)} (${d.klient_ime}) има заявен отказ. Не започвай нова работа, докато Ивайло не реши.`);
}

export async function izvestiPodpisanHarti(d: D & Pick<DogovorRed, "podpisan_at" | "danni" | "saglasia" | "harti_zapochni_vednaga">, koi: string): Promise<void> {
  await puls(d, { vid: "podpisan", zaglavie: `Договор № ${nomer(d)} е подписан на хартия`, vazhno: true });
  await imeilDoSobstvenika(pismo(d, `Подписан на хартия договор № ${nomer(d)} · ${d.klient_ime}`, `${koi} отбеляза, че договорът е подписан на хартия. Сканът е в договора.`, zapochvane(d), d.obrazec_vid === "akademia_fl" ? "Отвори договора и потвърди датата от скана: от нея тече срокът за отказ." : undefined), { vid: "dogovor", idempotencyKey: `dogovor-harti:${d.id}` });
}

/** Клиентът натисна „Отказвам“ или „Има грешка в данните“, преди да подпише. */
export async function izvestiOtkazan(d: D, prichina: string): Promise<void> {
  await puls(d, { vid: "otkazan", zaglavie: `Клиентът не подписа договор № ${nomer(d)}`, vazhno: false });
  await imeilDoSobstvenika(pismo(d, `Неподписан договор № ${nomer(d)} · ${d.klient_ime}`, `${d.klient_ime} не подписа договора.`, [{ etiket: "Причина", stoinost: prichina }]), { vid: "dogovor", idempotencyKey: `dogovor-otkazan:${d.id}` });
  await targovec(d, `${d.klient_ime} не подписа договор № ${nomer(d)}.${prichina ? ` Причина: ${prichina}` : ""}`);
}

/** Отказът на потребителя по чл. 52а ЗЗП: тече срок за връщане на парите. */
export async function izvestiOtkazPotrebitel(d: D & Pick<DogovorRed, "otkaz_potrebitel_at">, a: { ime: string; potvarden: boolean; vrashtane_do: string; na_hartia: boolean }): Promise<void> {
  await puls(d, { vid: "otkaz-potrebitel", zaglavie: `Отказ от договор № ${nomer(d)} в 14-дневния срок`, vazhno: true });
  await imeilDoSobstvenika(
    pismo(
      d,
      `Отказ от договор № ${nomer(d)} · ${d.klient_ime}`,
      `${d.klient_ime} се отказа от договора в законовия срок.`,
      [
        { etiket: "Отказал се", stoinost: a.ime },
        { etiket: "Кога", stoinost: d.otkaz_potrebitel_at ? kogaBg(d.otkaz_potrebitel_at) : null },
        { etiket: "Парите се връщат до", stoinost: a.vrashtane_do },
      ],
      [a.na_hartia ? "Клиентът посочва договор, подписан на хартия, който не е отбелязан в системата. Намери хартията и провери датата." : "", a.potvarden ? "" : "Потвърждението до клиента още не е тръгнало. Системата опитва пак при отваряне на „Договори“. По закон то е до края на работния ден."].filter(Boolean).join(" ") || undefined,
    ),
    { vid: "dogovor", idempotencyKey: `dogovor-otkaz-potrebitel:${d.id}` },
  );
  await targovec(d, `${d.klient_ime} се отказа от договор № ${nomer(d)} в 14-дневния срок. Спри работата по него, Ивайло също е уведомен.`);
}
