/**
 * Чистите правила на записа от /booking (без Supabase — за тестовете).
 *
 * `?v=` (11.12.2026): писмата водят към /booking?v=<ключа на писмото>, за да
 * се види кое писмо доведе часа. Стойността стига до `bookings.raw_payload.v`.
 */

import { otKampania } from "./kampania-rules";

/** `?v=<ключа на писмото>` (11.12.2026): от полето или от адреса на страницата. Само безопасни знаци, до 64. */
export function vOtZapisa(v: string | null | undefined, sourceUrl: string | null | undefined): string | null {
  let raw = (v ?? "").trim();
  if (!raw) {
    try {
      raw = new URL(sourceUrl ?? "").searchParams.get("v")?.trim() ?? "";
    } catch {
      raw = "";
    }
  }
  return /^[\w.:-]{1,64}$/.test(raw) ? raw : null;
}

/** Страницата, от която човекът се е записал. Непозната страница (/programa) се брои за /booking. */
export type OtKade = "/razgovor" | "/prezentacia" | "/chas" | "/kampania" | "/booking";
export function otKadeZapisa(sourceUrl: string | null | undefined): OtKade {
  const url = sourceUrl ?? "";
  // Адресът на /kampania носи чужд текст в параметрите (?ot=, utm_*): за него се гледа само пътят,
  // иначе „?ot=/razgovor“ би записало срещата като дошла от уебинара.
  if (otKampania(url)) return "/kampania";
  if (url.includes("/razgovor")) return "/razgovor";
  try {
    const pat = new URL(url).pathname.replace(/\/+$/, "");
    return pat === "/prezentacia" || pat === "/chas" || pat === "/kampania" ? pat : "/booking";
  } catch {
    return "/booking";
  }
}

export interface ZapisalDumi {
  /** в поканата към консултанта и в следата на картона: „записа се сам от /booking“ */
  kak: string;
  /** кой е направил записа: „сайта“ */
  koi: string;
  /** бележката в самата среща */
  belezhka: string;
  /** „Записа: …“ в поканата към Ивайло */
  zapisa: string;
  /** подателят в известието до Ивайло („… записа среща“) */
  actor: string;
}

/**
 * Бележката на среща от афилиейт: бележката, името и градът са негов свободен текст, а по
 * „Записа се сам от /razgovor“ се броят записаните от уебинара (cron/uebinar, booking/sufler).
 * Без наклонената черта пред „razgovor“ тази фраза не може да се получи.
 */
export function bezSledaOtUebinara(notes: string): string {
  return notes.replace(/\/+(?=razgovor)/giu, "").replace(/записа се(\s+сам)+/giu, "записа се");
}

/**
 * Думите за това кой е записал срещата, на едно място. ⛔ По „Записа се сам от /razgovor“ в бележката
 * търсят напомнянията за уебинара (app/api/cron/uebinar), затова старите думи не се сменят.
 */
export function zapisalDumi(otKade: OtKade, afiliat: { ime: string; grad: string | null } | null | undefined, konsultant: string): ZapisalDumi {
  if (afiliat) {
    const grad = afiliat.grad?.trim() ? ` (${afiliat.grad.trim()})` : "";
    const koi = `Афилиейт ${afiliat.ime.trim()}`;
    return {
      kak: `записа го афилиейт ${afiliat.ime.trim()}${grad}`,
      koi,
      belezhka: `Записа го афилиейт ${afiliat.ime.trim()}${grad} · води ${konsultant}`,
      zapisa: `афилиейт ${afiliat.ime.trim()}${grad}`,
      actor: `${koi}${grad} → ${konsultant}`,
    };
  }
  // В известията до Ивайло /razgovor открай време пише „/booking“.
  const stranica = otKade === "/razgovor" ? "/booking" : otKade;
  return {
    kak: `записа се сам от ${otKade}`,
    koi: "сайта",
    belezhka: `Записа се сам от ${otKade} · води ${konsultant}`,
    zapisa: `сайта (${stranica})`,
    actor: `Сайтът (${stranica} → ${konsultant})`,
  };
}
