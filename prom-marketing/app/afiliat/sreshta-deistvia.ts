"use server";

import { revalidatePath } from "next/cache";
import { segashen, type Afiliat } from "@/lib/afiliat/baza";
import { imeOk, imeilOk, pole, telefon } from "@/lib/afiliat/forma";
import { nadLimit } from "@/lib/afiliat/limiti";
import { eUuid } from "@/lib/afiliat/rules";
import { MAX_BELEZHKA } from "@/lib/afiliat/skript-chat";
import { zapishiSreshta, zapishiSreshtaNov } from "@/lib/afiliat/sreshta";
import { eSlot, type SreshtaSastoyanie } from "@/lib/afiliat/sreshta-rules";

/* „📅 Запиши среща“: /afiliat/sreshta/<клиент> и бързото записване на нов човек от /afiliat/sreshta.
   Чий е клиентът и свободен ли е часът проверява lib/afiliat/sreshta.ts. */

const NE_MINA = "Нещо не мина. Опитай пак след малко.";
/** Отговорите от скрипта за чат. Без тях полето липсва и всичко е както преди. */
const belezhkaOt = (fd: FormData) => pole(fd, "belezhka", MAX_BELEZHKA) || null;

/** Общото за двете форми: профилът, часът, имейлът и отметката. */
async function obshto(fd: FormData): Promise<{ greshka: string } | { a: Afiliat; slot: string; imeil: string | null }> {
  const slot = pole(fd, "slot", 16);
  const imeil = pole(fd, "imeil", 160);
  const a = await segashen();
  if (!a) return { greshka: "Входът ти е изтекъл. Влез пак." };
  if (!eSlot(slot)) return { greshka: "Избери ден и час." };
  if (imeil && !imeilOk(imeil)) return { greshka: "Имейлът не изглежда верен. Може и да го оставиш празен." };
  if (fd.get("znae") !== "on") return { greshka: "Отметни, че човекът знае за срещата и часът му е удобен." };
  if (nadLimit(`sreshta:${a.id}`, 20, 10 * 60_000)) return { greshka: "Твърде много опити наведнъж. Пробвай пак след 10 минути." };
  return { a, slot, imeil: imeil || null };
}

/** Час на клиент, който вече е в „Моите клиенти“. */
export async function zapishiSreshtaNaKlient(_: SreshtaSastoyanie | null, fd: FormData): Promise<SreshtaSastoyanie> {
  const id = pole(fd, "klient", 40);
  const ime = pole(fd, "imeNaKlienta", 120);
  // Името идва само от бързото записване: екранът му няма откъде другаде да го вземе.
  const obratno = { poleta: { imeil: pole(fd, "imeil", 160) }, ...(ime && eUuid(id) ? { klient: { id, ime } } : {}) };
  const o = await obshto(fd);
  if ("greshka" in o) return { ...obratno, greshka: o.greshka };
  if (!eUuid(id)) return { ...obratno, greshka: NE_MINA };
  const r = await zapishiSreshta(o.a, id, o.slot, o.imeil, belezhkaOt(fd));
  // И при отказ: ако часът вече е зает, страницата се връща с новите свободни часове.
  revalidatePath("/afiliat", "layout");
  return r.ok ? { ...obratno, chas: r.chas, pokana: r.pokana } : { ...obratno, greshka: r.greshka };
}

/** Бързото записване по чат: нов човек и час с едно попълване. */
export async function zapishiSreshtaNaNov(s: SreshtaSastoyanie | null, fd: FormData): Promise<SreshtaSastoyanie> {
  // Човекът е записан при предишен опит, остава само часът.
  if (pole(fd, "klient", 40)) return zapishiSreshtaNaKlient(s, fd);
  const poleta = { ime: pole(fd, "ime", 120), telefon: pole(fd, "telefon", 30), firma: pole(fd, "firma", 120), imeil: pole(fd, "imeil", 160) };
  if (!imeOk(poleta.ime)) return { greshka: "Напиши името на човека.", poleta };
  const t = telefon(poleta.telefon);
  if (!t) return { greshka: "Телефонът не изглежда верен. Напиши го като 0888 123 456.", poleta };
  const o = await obshto(fd);
  if ("greshka" in o) return { greshka: o.greshka, poleta };
  const r = await zapishiSreshtaNov(o.a, { ime: poleta.ime, telefon: t.phone, phoneKey: t.key, firma: poleta.firma || null }, o.slot, o.imeil, belezhkaOt(fd));
  revalidatePath("/afiliat", "layout");
  if (r.ok) return { chas: r.chas, pokana: r.pokana, klient: { id: r.klientId, ime: poleta.ime } };
  if (r.vid === "dublikat") return { saobshtenie: r.greshka };
  return { greshka: r.greshka, poleta, ...(r.klientId ? { klient: { id: r.klientId, ime: poleta.ime } } : {}) };
}
