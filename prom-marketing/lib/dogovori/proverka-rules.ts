/** Проверка на самия образец, без данни (24.12.2026): хваща сбъркан ключ, преди да стигне до търговеца. */
import { SMETNATI_TEKSTOVE, SMETNATI_USLOVIA } from "./podgotovka-rules";
import { chuzhdZnak } from "./schema";
import { POLE_RE } from "./sglobi-rules";
import { KOLONI } from "./spisaci";
import { STOINOSTI_TEKST } from "./stoinosti";
import { VAVEDENI_SPISACI, type Blok, type Obrazec, type Uslovie } from "./tipove";

/** Празен списък = образецът е наред. */
export function proveriObrazec(o: Obrazec): string[] {
  const p: string[] = [];
  const poleta = new Set<string>();
  for (const x of o.poleta) {
    if (poleta.has(x.klyuch)) p.push(`Полето „${x.klyuch}“ е два пъти`);
    poleta.add(x.klyuch);
    if (x.tip === "izbor" && !x.izbor?.length) p.push(`Полето „${x.klyuch}“ е избор без стойности`);
    if (x.po_podrazbirane !== undefined && x.tip === "izbor" && !x.izbor?.some((i) => i.v === x.po_podrazbirane)) p.push(`„${x.klyuch}“: стойността по подразбиране не е в избора`);
  }
  const tekstove = new Set<string>([...poleta, ...o.poleta.filter((x) => x.tip === "pari").map((x) => `${x.klyuch}_dumi`), ...SMETNATI_TEKSTOVE, ...Object.keys(STOINOSTI_TEKST)]);
  // общият член „Цена“ има алинея за фирма от ЕС; образец без такъв клиент няма и полето ѝ
  if (!(o.klienti as readonly string[]).includes("firma_es")) tekstove.add("vies_data");
  const uslovia = new Set<string>([...poleta, ...SMETNATI_USLOVIA]);

  const tekst = (s: string) => {
    if (/\{\{|\}\}/.test(s.replace(POLE_RE, ""))) p.push(`Счупено поле: „${s.slice(0, 80)}“`);
    for (const [, k] of s.matchAll(POLE_RE)) {
      if (k.includes(":")) continue; // препратките ги хваща сглобяването, за всеки вид клиент
      if (!tekstove.has(k)) p.push(`Непознат ключ {{${k}}}`);
      if (o.vid === "akademia_fl" && k.startsWith("st_neustoika")) p.push("Неустойка в потребителски договор");
    }
    const z = chuzhdZnak(s);
    if (z) p.push(`Знакът „${z}“ го няма в шрифта: „${s.slice(0, 60)}“`);
    if (/чл\. ?\d+[^.;]{0,12} (от|на) (този|настоящия) договор/i.test(s)) p.push(`Номер на член, писан на ръка: „${s.slice(0, 80)}“`);
  };
  const uslovie = (u?: Uslovie): void => {
    if (!u) return;
    if ("i" in u) return u.i.forEach(uslovie);
    if ("ili" in u) return u.ili.forEach(uslovie);
    if (!uslovia.has(u.pole)) p.push(`Условие по непознато поле „${u.pole}“`);
    const izbor = o.poleta.find((x) => x.klyuch === u.pole)?.izbor;
    const stoinosti = "e" in u ? [u.e] : "ne" in u ? [u.ne] : "edno_ot" in u ? u.edno_ot : [];
    // klient_vid може да сочи и вид, който образецът не допуска: общите членове се делят между образците
    if (izbor && u.pole !== "klient_vid") for (const s of stoinosti) if (s !== null && !izbor.some((x) => x.v === s)) p.push(`Условие „${u.pole} = ${s}“: няма такъв избор`);
  };
  const blok = (b: Blok) => {
    uslovie(b.ako);
    if (b.vid === "zaglavie" || b.vid === "abzac") tekst(b.tekst);
    else if (b.vid === "prilozhenie") tekst(b.zaglavie);
    else if (b.vid === "chlen") {
      tekst(b.zaglavie);
      b.blokove.forEach(blok);
    } else if (b.vid === "alineya") {
      tekst(b.tekst);
      b.tochki?.forEach((x) => (uslovie(x.ako), tekst(x.tekst)));
    } else if (b.vid === "spisak") b.redove.forEach((x) => (uslovie(x.ako), tekst(x.tekst)));
    else if (b.vid === "tablica") {
      b.koloni.forEach((k) => tekst(k.tekst));
      b.redove?.flat().forEach(tekst);
      if (b.ot_spisak) {
        if (b.koloni.length !== KOLONI[b.ot_spisak].length) p.push(`Таблица „${b.ot_spisak}“ трябва да е с ${KOLONI[b.ot_spisak].length} колони: ползвай KOLONI.${b.ot_spisak}`);
        if ((VAVEDENI_SPISACI as readonly string[]).includes(b.ot_spisak) && !o.spisaci.some((s) => s.klyuch === b.ot_spisak)) p.push(`Таблица „${b.ot_spisak}“, а списъкът го няма в spisaci`);
      }
    }
  };
  tekst(o.ime);
  o.poleta.forEach((x) => (uslovie(x.ako), typeof x.zadalzhitelno === "object" && uslovie(x.zadalzhitelno)));
  o.spisaci.forEach((x) => uslovie(x.ako));
  o.blokove.forEach(blok);
  o.saglasia.forEach((s) => (uslovie(s.ako), tekst(s.tekst)));
  if (new Set(o.saglasia.map((s) => s.klyuch)).size !== o.saglasia.length) p.push("Две отметки с един ключ");
  if (o.blokove.filter((b) => b.vid === "podpisi").length !== 1) p.push("Мястото за подписи трябва да е точно едно");
  return [...new Set(p)];
}
