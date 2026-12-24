/**
 * Докъде търговецът изпраща сам (24.12.2026). Връща null = може, или текст за екрана.
 * Числата са в stoinosti.ts. Собственикът не е ограничен.
 */
import { obrazec } from "./obrazci";
import { pariDogovor, vCentove } from "./pari-rules";
import { GRANICI, GRANICI_MESECHNO, GRANICI_VNEDRYAVANE, GRANICI_ZAPIS_DNI, PODDRAZHKA_CENI, akademiaPrograma } from "./stoinosti";
import type { Danni, DogovorVid, Spisaci } from "./tipove";

/** Клиентите, които винаги минават през собственика, независимо от цената. */
export function samoSobstvenik(d: Danni): string | null {
  const p =
    d.klient_vid === "byudzhetna" ? "бюджетна организация или община"
    : d.klient_vid === "firma_izvan_es" ? "фирма извън Европейския съюз"
    : d.evropeisko_finansirane === true ? "плаща се с публично финансиране"
    : d.chuvstvitelni_danni === true ? "чувствителни данни"
    : d.zhivee_v_chuzhbina === true ? "потребител, който живее извън България"
    : null;
  return p ? `Този клиент минава през Ивайло: ${p}.` : null;
}

function cena(v: unknown, g: { min: number; max: number }, kakvo: string): string | null {
  const c = vCentove(v);
  if (c !== null && c >= g.min * 100 && c <= g.max * 100) return null;
  return `${kakvo} е от ${pariDogovor(g.min)} до ${pariDogovor(g.max)} без ДДС. Извън тези граници договора го изпраща само Ивайло.`;
}
const eCenaPoddrazhka = (v: unknown) => Object.values(PODDRAZHKA_CENI).some((x) => vCentove(v) === x * 100);
const PODDRAZHKA = `Поддръжката е ${PODDRAZHKA_CENI.osnovna} или ${PODDRAZHKA_CENI.s_kibersigurnost} € на месец без ДДС. Друга цена дава само Ивайло.`;

/**
 * Обещание към клиента, вписано на свободно. Търси се цяло обещание, а не дума: „Връщане на стоки“, „Калкулатор за
 * отстъпки“ и „Гаранционна поддръжка“ са функции на системата и минават. Суми не се търсят: в обхвата има законни.
 */
const OBESHTANIA = [
  /(?:гарантирам|обещавам)е?(?!\p{L})[^.;\n]{0,30}|гарантиран\p{L}*\s+(?:\d+\s+\p{L}+|резултат\p{L}*|доход\p{L}*|клиент\p{L}*|брой\s+\p{L}+)|гаранция(?:\p{L}{2})?(?:\s*:\s*|\s+(?:за\s+)?)(?:\d+[^.;\n]{0,30}|резултат\p{L}*|връщане[^.;\n]{0,20}|доход\p{L}*|клиент\p{L}*)/giu,
  /(?:връща|върн|възстанов|рефунд)\p{L}*[^.;\n]{0,40}(?<!\p{L})(?:пари|сума|цена|такса|вноск|аванс|платен)\p{L}*|пари(?:те)?\s+(?:обратно|назад)|рефундира\p{L}*|не\s+плащате/giu,
  /(?<!\p{L})(?:безплат|гратис|подарък|подарява|бонус)\p{L}*:?[^.;\n]{0,30}(?<!\p{L})(?:месец|поддръжк|модул|обучени|хостинг|реклам|работа|сайт|лого|автоматизаци|агент)\p{L}*|(?:подарък|бонус)\p{L}*\s*:\s*[^.;\n]{1,30}|за\s+наша\s+сметка|без\s+(?:допълнително\s+(?:за)?плащане|заплащане|плащане\s*:)/giu,
  /(?<!\p{L})(?:отстъпк|намаление)\p{L}*[^.;\n]{0,20}?(?:\d+(?:[ \u00a0]\d{3})+(?:\s*€)?|\d+\s*(?:%|€|евро|процент\p{L}*|на\s+сто)|\d{3,}|от\s+(?:цената|вноск\p{L}*))/giu,
  // „Първият месец е безплатен“, „Поддръжка 3 месеца безплатно“
  /(?<!\p{L})(?:месец|година)\p{L}*(?:\s+(?!не(?!\p{L}))\p{L}+){0,2}\s+(?:безплат|гратис)\p{L}*|(?<!\p{L})(?:поддръжк|хостинг|обучени|внедряван)\p{L}*(?:\s+(?:е|са|\d+\s+\p{L}+))?\s+(?:безплат|гратис)\p{L}*/giu,
  // „20% отстъпка“ само в началото на реда или след двоеточие: „Промо код за 10 % отстъпка“ е функция
  /(?<=(?:^|:)\s*)\d+(?:[ \u00a0]\d{3})*\s*(?:%|€|евро|процент\p{L}*)\s+(?:отстъпк|намаление)\p{L}*/gimu,
];
/** „не връщаме пари“, „без гарантиран резултат“ не са обещание. „Ако не работи, връщаме парите“ е. */
const OTRICHANIE = /(?<!\p{L})(?<!ако\s+)(?:не|без)\s+(?:се\s+)?(?:\p{L}+\s+)?$/iu;
export function obeshtanieV(t: string): string | null {
  for (const r of OBESHTANIA) for (const m of t.matchAll(r)) if (!OTRICHANIE.test(t.slice(0, m.index))) return m[0].trim();
  return null;
}
/** Името и адресът са на клиента, „не включва“ изрежда каквото няма, а допълнителните уговорки имат свое правило. */
const BEZ_PROVERKA = ["klient_ime", "klient_adres", "klient_predstavlyavasht", "ne_vklyuchva", "dop_ugovorki"];
function namereno(vid: DogovorVid, d: Danni, spisaci: Spisaci): string | null {
  const poleta = obrazec(vid).poleta.filter((p) => (p.tip === "tekst" || p.tip === "dalag_tekst") && !BEZ_PROVERKA.includes(p.klyuch)).map((p) => d[p.klyuch]);
  // една дума в първата клетка е заглавие на втората: „Подарък“ | „3 месеца поддръжка“
  const redove = Object.values(spisaci).flatMap((r) => (r ?? []).flatMap((x) => (/^\s*\p{L}+\s*$/u.test(x.kakvo ?? "") ? [`${x.kakvo.trim()}: ${x.opisanie ?? ""}`] : [x.kakvo, x.opisanie])));
  for (const x of [...poleta, ...redove]) {
    const n = typeof x === "string" ? obeshtanieV(x) : null;
    if (n) return n;
  }
  return null;
}

export function proveriGranici(vid: DogovorVid, d: Danni, eSobstvenik: boolean, spisaci: Spisaci = {}): string | null {
  if (eSobstvenik) return null;
  const klient = samoSobstvenik(d);
  if (klient) return klient;

  if (typeof d.dop_ugovorki === "string" && d.dop_ugovorki.trim()) return "Договор с допълнителни уговорки го изпраща само Ивайло.";
  if (vCentove(d.plateno_predi)) return "Договор с вече платена сума преди подписването го изпраща само Ивайло: той проверява постъпването по сметката.";
  const obeshtanie = namereno(vid, d, spisaci);
  if (obeshtanie) return `Обещанието „${obeshtanie}“ го изпраща само Ивайло. Ако е функция на системата, опиши я с други думи.`;
  if (vid === "akademia_fl") return akademiaPrograma(d.programa) ? null : "Избери програма от каталога. Друга програма или цена дава само Ивайло.";
  if (d.hosting === "nash") return "Договор с хостинг при нас го изпраща само Ивайло.";
  if (d.zapis === true) return "Договор със запис на разговорите го изпраща само Ивайло.";
  if (Number(d.zapis_dni) > GRANICI_ZAPIS_DNI.zapis) return `Записите се пазят най-много ${GRANICI_ZAPIS_DNI.zapis} дни. По-дълъг срок дава само Ивайло.`;
  if (Number(d.transkript_dni) > GRANICI_ZAPIS_DNI.transkript) return `Текстът на разговорите се пази най-много ${GRANICI_ZAPIS_DNI.transkript} дни. По-дълъг срок дава само Ивайло.`;

  if (vid === "mesechni") {
    if (!["usluga_poddrazhka", "usluga_agent", "usluga_marketing"].some((k) => d[k] === true)) return "Избери поне една месечна услуга.";
    if (d.usluga_poddrazhka === true && !eCenaPoddrazhka(d.cena_poddrazhka)) return PODDRAZHKA;
    if (d.usluga_agent === true && d.agent_akaunt === "nash") return "Гласов агент на наш акаунт го изпраща само Ивайло: тогава минутите ги плащаме ние.";
    if (d.nash_hosting === true) return "Договор с хостинг при нас го изпраща само Ивайло.";
    if ((d.usluga_agent === true || d.usluga_marketing === true) && !vCentove(d.cena_vnedryavane)) return "Гласов агент или маркетинг без еднократно внедряване го изпраща само Ивайло.";
    return (
      (vCentove(d.cena_vnedryavane) ? cena(d.cena_vnedryavane, GRANICI_VNEDRYAVANE, "Еднократното внедряване") : null) ??
      (d.usluga_agent === true ? cena(d.cena_agent, GRANICI_MESECHNO.agent, "Гласовият агент на месец") : null) ??
      (d.usluga_marketing === true ? cena(d.cena_marketing, GRANICI_MESECHNO.marketing, "Маркетингът на месец") : null)
    );
  }
  if (d.poddrazhka === true && !["", "0"].includes(String(d.poddrazhka_vklyucheni ?? ""))) return "Договор с поддръжка, включена в цената, го изпраща само Ивайло.";
  if (d.poddrazhka === true && !eCenaPoddrazhka(d.cena_poddrazhka)) return PODDRAZHKA;
  return cena(d.cena_neto, GRANICI[vid], "Цената");
}
