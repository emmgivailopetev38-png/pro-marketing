/**
 * Докъде търговецът изпраща сам (24.12.2026). Връща null = може, или текст за екрана.
 * Числата са в stoinosti.ts. Собственикът не е ограничен.
 */
import { pariDogovor, vCentove } from "./pari-rules";
import { GRANICI, GRANICI_MESECHNO, GRANICI_VNEDRYAVANE, GRANICI_ZAPIS_DNI, PODDRAZHKA_CENI, akademiaPrograma } from "./stoinosti";
import type { Danni, DogovorVid } from "./tipove";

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

export function proveriGranici(vid: DogovorVid, d: Danni, eSobstvenik: boolean): string | null {
  if (eSobstvenik) return null;
  const klient = samoSobstvenik(d);
  if (klient) return klient;

  if (typeof d.dop_ugovorki === "string" && d.dop_ugovorki.trim()) return "Договор с допълнителни уговорки го изпраща само Ивайло.";
  if (vCentove(d.plateno_predi)) return "Договор с вече платена сума преди подписването го изпраща само Ивайло: той проверява постъпването по сметката.";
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
    return (
      (vCentove(d.cena_vnedryavane) ? cena(d.cena_vnedryavane, GRANICI_VNEDRYAVANE, "Еднократното внедряване") : null) ??
      (d.usluga_agent === true ? cena(d.cena_agent, GRANICI_MESECHNO.agent, "Гласовият агент на месец") : null) ??
      (d.usluga_marketing === true ? cena(d.cena_marketing, GRANICI_MESECHNO.marketing, "Маркетингът на месец") : null)
    );
  }
  if (d.poddrazhka === true && !eCenaPoddrazhka(d.cena_poddrazhka)) return PODDRAZHKA;
  return cena(d.cena_neto, GRANICI[vid], "Цената");
}
