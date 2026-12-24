/** Хешовете на договорите (24.12.2026). Само на сървъра: node:crypto. */
import { createHash } from "node:crypto";
import { FIRMA } from "./firma";
import { SGLOBI_VERSIA } from "./podgotovka-rules";
import { AKADEMIA_PROGRAMI, GRANICI, GRANICI_HOSTING, GRANICI_MESECHNO, GRANICI_VNEDRYAVANE, GRANICI_ZAPIS_DNI, PODDRAZHKA_CENI, STOINOSTI_TEKST } from "./stoinosti";
import type { Obrazec } from "./tipove";

export function sha256Tekst(s: string): string {
  return createHash("sha256").update(s, "utf8").digest("hex");
}

const GRANICI_VSICHKI = [GRANICI, GRANICI_MESECHNO, GRANICI_VNEDRYAVANE, GRANICI_HOSTING, GRANICI_ZAPIS_DNI, PODDRAZHKA_CENI];

/**
 * Хешът, който Ивайло одобрява. Освен текста на образеца влизат и стойностите по подразбиране,
 * данните на фирмата, програмите, версията на сглобяването и границите, в които екипът изпраща сам:
 * смени ли се което и да е, договорът казва друго или пълномощното е за друго, и трябва ново одобрение.
 */
export function heshNaObrazec(o: Obrazec): string {
  const programi = o.vid === "akademia_fl" ? AKADEMIA_PROGRAMI : null;
  return sha256Tekst(JSON.stringify([SGLOBI_VERSIA, o, STOINOSTI_TEKST, FIRMA, programi, GRANICI_VSICHKI]));
}
