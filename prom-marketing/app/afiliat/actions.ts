"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/supabase/service";
import { hashPassword, verifyPassword } from "@/lib/team/password";
import { clientIp } from "@/lib/uebinar/capi";
import { dobaviBelezhka } from "@/lib/afiliat/belezhki";
import { CEL_PREZENTACIA, CEL_SRESHTA, ETIKET_PREZENTACIA, ETIKET_SRESHTA, afiliatPoTelefon, izlez, linkoveNa, nuliraiGreshniVhodove, otbelezhiGreshenVhod, sazdaiLink, segashen, vhodatESpryan, vlez } from "@/lib/afiliat/baza";
import { celPoPat } from "@/lib/afiliat/celi";
import { dobaviVEkip, vleziVEkip } from "@/lib/afiliat/ekip";
import { CEL_POKANA, ETIKET_POKANA } from "@/lib/afiliat/ekip-rules";
import { imeOk, imeilOk, pole, telefon, type Sastoyanie } from "@/lib/afiliat/forma";
import { nadLimit, nulirai } from "@/lib/afiliat/limiti";
import { MAX_BELEZHKA, MAX_SNIMKI_NA_BELEZHKA, MIN_PAROLA, VHOD_BLOK_MIN, belezhkaGreshka, chistaBelezhka, eUuid, govoriliNa } from "@/lib/afiliat/rules";
import { tgNovAfiliat } from "@/lib/afiliat/saobshtenia";
import { zapochniSnimka, type ZapochnataSnimka } from "@/lib/afiliat/snimki";
import { zapishiKlient } from "@/lib/afiliat/zapishi";

const MIN = 60_000;
const PAK = "Нещо не мина. Опитай пак след малко.";
const IZTEKAL = "Входът ти е изтекъл. Влез пак.";
const MAX_LINKOVE = 100;

async function ip(): Promise<string> {
  const h = await headers();
  return clientIp(h.get("x-forwarded-for"), h.get("x-real-ip")) ?? "bez-ip";
}

export async function registriraiSe(_: Sastoyanie | null, fd: FormData): Promise<Sastoyanie> {
  const poleta = { ime: pole(fd, "ime", 120), telefon: pole(fd, "telefon", 30), grad: pole(fd, "grad", 60), imeil: pole(fd, "imeil", 160) };
  const parola = String(fd.get("parola") ?? "");
  const greshka = (g: string): Sastoyanie => ({ greshka: g, poleta });
  if (pole(fd, "website", 200)) return greshka(PAK); // капанът за ботове
  if (!imeOk(poleta.ime)) return greshka("Напиши името и фамилията си.");
  const t = telefon(poleta.telefon);
  if (!t) return greshka("Телефонът не изглежда верен. Напиши го като 0888 123 456.");
  if (!imeOk(poleta.grad)) return greshka("Напиши от кой град си.");
  if (poleta.imeil && !imeilOk(poleta.imeil)) return greshka("Имейлът не изглежда верен. Може и да го оставиш празен.");
  if (parola.length < MIN_PAROLA || parola.length > 200) return greshka(`Паролата трябва да е поне ${MIN_PAROLA} знака.`);
  if (fd.get("uslovia") !== "on") return greshka("Отметни, че приемаш условията на програмата.");
  if (nadLimit(`reg:${await ip()}`, 5, 60 * MIN)) return greshka("Твърде много опити. Пробвай пак след час.");

  const { data, error } = await createServiceClient()
    .from("afiliati")
    .insert({
      full_name: poleta.ime,
      phone: t.phone,
      phone_key: t.key,
      email: poleta.imeil || null,
      city: poleta.grad,
      password_hash: hashPassword(parola),
      uslovia_at: new Date().toISOString(),
      last_seen_at: new Date().toISOString(),
    })
    .select("id, password_hash")
    .single();
  if (error?.code === "23505") return greshka("С този телефон вече има профил. Влез с паролата си.");
  if (error || !data) {
    console.error("[afiliat] регистрацията:", error?.message);
    return greshka(PAK);
  }
  const a = data as { id: string; password_hash: string };
  await sazdaiLink(a.id, "/", "Моят линк");
  await sazdaiLink(a.id, CEL_PREZENTACIA, ETIKET_PREZENTACIA);
  await sazdaiLink(a.id, CEL_SRESHTA, ETIKET_SRESHTA);
  await sazdaiLink(a.id, CEL_POKANA, ETIKET_POKANA);
  const nadreden = await vleziVEkip({ id: a.id, phone_key: t.key }, pole(fd, "ot", 20) || null);
  await vlez(a);
  await tgNovAfiliat({ full_name: poleta.ime, city: poleta.grad, phone: t.phone }, nadreden);
  redirect("/afiliat");
}

export async function vlezVProfila(_: Sastoyanie | null, fd: FormData): Promise<Sastoyanie> {
  const poleta = { telefon: pole(fd, "telefon", 30) };
  const t = telefon(poleta.telefon);
  if (!t) return { greshka: "Телефонът не изглежда верен. Напиши го като 0888 123 456.", poleta };
  const klyuch = `vhod:${t.key}:${await ip()}`;
  const mnogo: Sastoyanie = { greshka: `Твърде много опити. Пробвай пак след ${VHOD_BLOK_MIN} минути.`, poleta };
  if (nadLimit(klyuch, 8, 15 * MIN)) return mnogo;
  let a;
  try {
    a = await afiliatPoTelefon(t.key);
  } catch {
    return { greshka: PAK, poleta };
  }
  // Броячът в базата важи на всички инстанции: много грешни пароли подред спират входа за малко.
  if (a && vhodatESpryan(a)) return mnogo;
  if (!a || !verifyPassword(String(fd.get("parola") ?? "").slice(0, 200), a.password_hash)) {
    if (a) await otbelezhiGreshenVhod(a);
    await new Promise((r) => setTimeout(r, 500));
    return { greshka: "Грешен телефон или парола.", poleta };
  }
  if (!a.enabled) return { greshka: "Профилът ти е спрян. Пиши на Ивайло във Viber.", poleta };
  nulirai(klyuch);
  await nuliraiGreshniVhodove(a);
  await vlez(a);
  redirect("/afiliat");
}

export async function izlezOtProfila(): Promise<void> {
  await izlez();
  redirect("/afiliat");
}

export async function zapishi(_: Sastoyanie | null, fd: FormData): Promise<Sastoyanie> {
  const poleta = {
    ime: pole(fd, "ime", 120),
    telefon: pole(fd, "telefon", 30),
    firma: pole(fd, "firma", 120),
    grad: pole(fd, "grad", 60),
    deynost: pole(fd, "deynost", 160),
    belezhka: pole(fd, "belezhka", 2000),
    koga: pole(fd, "koga", 10),
  };
  const greshka = (g: string): Sastoyanie => ({ greshka: g, poleta });
  const a = await segashen();
  if (!a) return greshka(IZTEKAL);
  if (!imeOk(poleta.ime)) return greshka("Напиши името на клиента.");
  const t = telefon(poleta.telefon);
  if (!t) return greshka("Телефонът не изглежда верен. Напиши го като 0888 123 456.");
  if (poleta.belezhka.length < 5) return greshka("Напиши какво си говорихте и какво го интересува.");
  if (fd.get("saglasie") !== "on") return greshka("Отметни, че човекът знае, че ще му се обадим.");

  const r = await zapishiKlient(a, {
    ime: poleta.ime,
    telefon: t.phone,
    phoneKey: t.key,
    firma: poleta.firma || null,
    grad: poleta.grad || null,
    deynost: poleta.deynost || null,
    belezhka: poleta.belezhka,
    govoriliNa: govoriliNa(poleta.koga),
  });
  if (!r.ok) return greshka(r.greshka);
  revalidatePath("/afiliat", "layout");
  return r.sastoyanie === "priet"
    ? {
        ok: true,
        saobshtenie: `${r.id ? "Записан е. Можеш веднага да му запазиш час за консултацията. Ако не е сега, екипът ни ще му звънне." : "Записан е. Екипът ни ще му се обади."} Статуса следиш в „Моите клиенти“, там добавяш и бележки за бизнеса му.`,
        // Id-то на реда носи бутона „Запази му час сега“ (30.12.2026).
        ...(r.id ? { poleta: { klient: r.id } } : {}),
      }
    : { ok: true, saobshtenie: "Този човек вече е при нас. Ивайло ще прегледа и ще ти пише." };
}

/** „📝 Добави бележка“ под клиент в „Моите клиенти“: какво още знае афилиейтът за бизнеса му. */
export async function dobaviBelezhkaZaKlient(_: Sastoyanie | null, fd: FormData): Promise<Sastoyanie> {
  const klientId = pole(fd, "klient", 40);
  const suro = fd.get("tekst");
  const tekst = chistaBelezhka(typeof suro === "string" ? suro.slice(0, MAX_BELEZHKA * 2) : "");
  const greshka = (g: string): Sastoyanie => ({ greshka: g, poleta: { tekst } });
  const a = await segashen();
  if (!a) return greshka(IZTEKAL);
  if (!eUuid(klientId)) return greshka(PAK);
  const snimki = fd.getAll("snimka").filter((v): v is string => typeof v === "string" && eUuid(v)).slice(0, MAX_SNIMKI_NA_BELEZHKA);
  const g = belezhkaGreshka(tekst, snimki.length);
  if (g) return greshka(g);
  if (nadLimit(`belezhka:${a.id}`, 20, 10 * MIN)) return greshka("Твърде много бележки наведнъж. Пробвай пак след 10 минути.");
  const r = await dobaviBelezhka(a, klientId, tekst, snimki);
  if (!r.ok) return greshka(r.greshka);
  revalidatePath("/afiliat", "layout");
  const kade = r.vKartona ? "Записана е. Екипът ни я вижда в картона на клиента." : r.chaka ? "Записана е. Ивайло ще я види, щом прегледа клиента." : "Записана е.";
  const snimkite = r.izgubeniSnimki === 0 ? "" : r.izgubeniSnimki === 1 ? " Една от снимките не стигна до нас. Добави я с нова бележка." : ` ${r.izgubeniSnimki} от снимките не стигнаха до нас. Добави ги с нова бележка.`;
  return { ok: true, saobshtenie: kade + snimkite };
}

/** Място за една снимка или скрийншот към бележка: връща подписан линк, файлът се качва от браузъра. */
export async function zapochniSnimkaZaKlient(v: { klientId: string; mime: string; razmer: number }): Promise<ZapochnataSnimka> {
  const a = await segashen();
  if (!a) return { ok: false, greshka: IZTEKAL };
  if (nadLimit(`snimka:${a.id}`, 30, 10 * MIN)) return { ok: false, greshka: "Твърде много снимки наведнъж. Пробвай пак след 10 минути." };
  return zapochniSnimka(a, String(v?.klientId ?? ""), String(v?.mime ?? ""), Number(v?.razmer));
}

export async function novLink(_: Sastoyanie | null, fd: FormData): Promise<Sastoyanie> {
  const a = await segashen();
  if (!a) return { greshka: IZTEKAL };
  const cel = celPoPat(pole(fd, "cel", 200));
  if (!cel) return { greshka: "Избери към коя страница да води линкът." };
  const etiket = pole(fd, "etiket", 60) || cel.ime;
  const moi = await linkoveNa(a.id);
  // „Вземи моя линк“ два пъти за една страница дава същия линк.
  const ima = moi.find((l) => l.cel === cel.path && l.etiket === etiket);
  // Кодът се връща и тук: помощникът показва линка на място, вместо да праща към „Моите линкове“.
  if (ima) return { ok: true, saobshtenie: "Този линк вече го имаш в „Моите линкове“.", poleta: { kod: ima.kod } };
  if (moi.length >= MAX_LINKOVE) return { greshka: `Имаш ${MAX_LINKOVE} линка. Ползвай някой от тях.` };
  const l = await sazdaiLink(a.id, cel.path, etiket);
  if (!l) return { greshka: PAK };
  revalidatePath("/afiliat", "layout");
  return { ok: true, saobshtenie: "Линкът е готов.", poleta: { kod: l.kod } };
}

export async function smeniParola(_: Sastoyanie | null, fd: FormData): Promise<Sastoyanie> {
  const a = await segashen();
  if (!a) return { greshka: IZTEKAL };
  if (nadLimit(`parola:${a.id}`, 8, 15 * MIN)) return { greshka: "Твърде много опити. Пробвай пак след 15 минути." };
  if (!verifyPassword(String(fd.get("stara") ?? "").slice(0, 200), a.password_hash)) return { greshka: "Сегашната парола не е вярна." };
  const nova = String(fd.get("nova") ?? "");
  if (nova.length < MIN_PAROLA || nova.length > 200) return { greshka: `Новата парола трябва да е поне ${MIN_PAROLA} знака.` };
  const password_hash = hashPassword(nova);
  const { error } = await createServiceClient().from("afiliati").update({ password_hash }).eq("id", a.id);
  if (error) return { greshka: PAK };
  await vlez({ id: a.id, password_hash });
  return { ok: true, saobshtenie: "Паролата е сменена." };
}

/** „➕ Добави човек“ в „Моят екип“: покана по телефон. */
export async function dobaviChovek(_: Sastoyanie | null, fd: FormData): Promise<Sastoyanie> {
  const poleta = { ime: pole(fd, "ime", 120), telefon: pole(fd, "telefon", 30) };
  const greshka = (g: string): Sastoyanie => ({ greshka: g, poleta });
  const a = await segashen();
  if (!a) return greshka(IZTEKAL);
  if (!imeOk(poleta.ime)) return greshka("Напиши името на човека.");
  const t = telefon(poleta.telefon);
  if (!t) return greshka("Телефонът не изглежда верен. Напиши го като 0888 123 456.");
  // Отговорът казва дали телефонът има профил, затова опитите се броят и когато нищо не се записва.
  if (nadLimit(`ekip:${a.id}`, 30, 60 * MIN)) return greshka("Твърде много опити. Пробвай пак след час.");
  const r = await dobaviVEkip(a, { ime: poleta.ime, phone: t.phone, key: t.key });
  if (!r.ok) return greshka(r.greshka);
  revalidatePath("/afiliat", "layout");
  return { ok: true, saobshtenie: r.tekst, ...(r.vid === "chaka" ? { poleta: { pokanen: poleta.ime } } : {}) };
}
