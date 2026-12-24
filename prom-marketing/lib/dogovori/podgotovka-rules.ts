/**
 * От данните на формата до готовите низове, условия и таблици за sglobi() (24.12.2026).
 * Тук се смятат ДДС, вноските, датите и описанието на двете страни. Чисти правила.
 */
import { dataBg, dniVklyuchitelno, eData, krayNaSrok, plusMeseci } from "./dati-rules";
import { FIRMA } from "./firma";
import { type DdsRezhim, type Suma, eShema, otKraina, otNeto, pariCenta, razdeli, razdeliSuma, sDumiCenta, vCentove } from "./pari-rules";
import { imenaPredstavlyavashti } from "./kachestvo-rules";
import { DogovorGreshka, type Opcii, PRAZNO, prazna, sglobi, vyarno } from "./sglobi-rules";
import { PODDRAZHKA_CENI, STOINOSTI, STOINOSTI_TEKST, akademiaPrograma, broi } from "./stoinosti";
import { KLIENTI_ORGANIZACIA, type Danni, type DogovorDanni, type GotovDogovor, type KlientVid, type Obrazec, type SpisakKlyuch } from "./tipove";

/** Сменя се при всяка промяна на ТЕКСТ в този файл или в sglobi-rules: влиза в одобрявания хеш. */
export const SGLOBI_VERSIA = "2026-12-24.3";

export interface Kontekst {
  /** „Д-2026-017“ */
  nomer?: string;
  /** датата на изпращане, YYYY-MM-DD по София */
  data?: string;
  /** името на търговеца; null = изпраща самият управител */
  targovec?: string | null;
  /** пълният адрес на страницата на договора: https://…/dogovor/<token> */
  adres?: string;
  /** празна бланка или преглед на недовършена чернова: точки вместо грешка */
  blanka?: boolean;
}

/** Ключовете, които се появяват сами (освен полетата на образеца и st_…). Пазят се от proveriObrazec. */
export const SMETNATI_TEKSTOVE = [
  "nomer", "data", "grad", "adres_dogovor", "targovec_ime",
  "nie_ime", "nie_eik", "nie_dds", "nie_adres", "nie_upravitel", "nie_telefon", "nie_imeil", "nie_strana", "klient_strana",
  "cena_neto", "cena_neto_dumi", "dds_procent", "dds_suma", "dds_suma_dumi", "cena_kraina", "cena_kraina_dumi",
  "cena_poddrazhka", "cena_poddrazhka_dumi", "cena_poddrazhka_kraina",
  "cena_mesechno", "cena_mesechno_dumi", "cena_mesechno_dds", "cena_mesechno_kraina", "cena_mesechno_kraina_dumi", "cena_vnedryavane_kraina",
  "programa_ime", "srok_meseci", "kray", "dni_obshto", "grupovi_sreshti", "lichni_sreshti", "ostatak", "ostatak_dumi", "kredit_suma", "kredit_suma_dumi",
] as const;
/** Ключовете само за условия. */
export const SMETNATI_USLOVIA = [
  "blanka", "potrebitel", "organizacia", "dds_rezhim", "prez_targovec", "poddrazhka_kiber", "ima_depozit", "ima_lichni",
] as const;

/** Стойностите, с които се отваря формата. */
export function nachalniDanni(o: Obrazec, klient_vid?: KlientVid): DogovorDanni {
  const poleta: Danni = {};
  for (const p of o.poleta) if (p.po_podrazbirane !== undefined) poleta[p.klyuch] = p.po_podrazbirane;
  if (klient_vid) poleta.klient_vid = klient_vid;
  return { poleta, spisaci: Object.fromEntries(o.spisaci.filter((s) => s.nachalni?.length).map((s) => [s.klyuch, s.nachalni!.map((r) => ({ ...r }))])) };
}

/** Кой ДДС се прилага. Решава го видът на клиента, не търговецът. */
export function ddsRezhim(d: Danni): DdsRezhim {
  if (d.klient_vid === "fizichesko_lice") return "vklyuchen";
  if (d.klient_vid === "firma_izvan_es") return "izvan";
  if (d.klient_vid === "firma_es" && d.vies_proveren === true && !prazna(d.klient_dds_nomer)) return "obratno";
  return "bg";
}

/** Колонките за базата: в евро, за да се търсят и сумират без текста. */
export function ceniZaBazata(o: Obrazec, poleta: Danni): { cena_neto: number | null; dds_procent: number; cena_kraina: number | null; cena_mesechno: number | null } {
  const c = smetni(o, poleta);
  const e = (x: number | undefined) => (x === undefined ? null : x / 100);
  return {
    cena_neto: e(c.cena?.neto),
    dds_procent: c.procent,
    cena_kraina: e(c.cena?.kraina),
    cena_mesechno: e(c.mesechno?.neto ?? c.poddrazhka?.neto),
  };
}

/** Най-много какво може да е платено по договора, в центове с ДДС: цената, а при месечните внедряването и минималният срок. */
export function obshtoZaPlashtane(o: Obrazec, d: Danni): number | null {
  const c = smetni(o, d);
  if (c.cena) return c.cena.kraina;
  if (!c.mesechno) return null;
  return c.mesechno.kraina * Math.max(1, Number(d.minimalen_srok) || 1) + (c.vnedryavane?.kraina ?? 0);
}

function smetni(o: Obrazec, d: Danni) {
  const ima = (k: string) => o.poleta.some((p) => p.klyuch === k);
  const rezhim = ddsRezhim(d);
  const procent = rezhim === "obratno" || rezhim === "izvan" ? 0 : STOINOSTI.dds_procent;
  const suma = (k: string): Suma | undefined => {
    const c = ima(k) ? vCentove(d[k]) : null;
    return c === null ? undefined : otNeto(c, rezhim, procent);
  };
  const programa = ima("programa") ? akademiaPrograma(d.programa) : null;
  const poddrazhka = d.poddrazhka === true || d.usluga_poddrazhka === true ? suma("cena_poddrazhka") : undefined;
  const uslugi = ima("usluga_poddrazhka")
    ? ([
        [poddrazhka, d.cena_poddrazhka === String(PODDRAZHKA_CENI.s_kibersigurnost) ? "Поддръжка и киберсигурност" : "Поддръжка"],
        [d.usluga_agent === true ? suma("cena_agent") : undefined, "Гласов AI агент"],
        [d.usluga_marketing === true ? suma("cena_marketing") : undefined, "Маркетинг, реклама и съдържание"],
      ] as const).flatMap(([s, ime]) => (s ? [{ ime, neto: s.neto }] : []))
    : [];
  return {
    rezhim,
    procent,
    programa,
    poddrazhka,
    uslugi,
    cena: programa ? otKraina(vCentove(programa.cena)!, STOINOSTI.dds_procent) : suma("cena_neto"),
    mesechno: uslugi.length ? otNeto(uslugi.reduce((s, u) => s + u.neto, 0), rezhim, procent) : undefined,
    vnedryavane: suma("cena_vnedryavane"),
  };
}

/** Данните от формата → всичко, което иска sglobi(). */
export function podgotvi(o: Obrazec, vhod: DogovorDanni, k: Kontekst): Opcii {
  const blanka = k.blanka === true;
  const d: Danni = { ...(blanka ? nachalniDanni(o, vhod.poleta.klient_vid as KlientVid | undefined).poleta : {}) };
  // поле, което не важи при този избор, не участва: останала стойност не бива да влезе в договора
  for (const p of o.poleta) if (!prazna(vhod.poleta[p.klyuch])) d[p.klyuch] = vhod.poleta[p.klyuch];
  for (let promyana = true; promyana; ) {
    promyana = false;
    for (const p of o.poleta) if (d[p.klyuch] !== undefined && !vyarno(p.ako, d)) promyana = delete d[p.klyuch];
  }
  for (const p of o.poleta) if (p.tip === "da_ne") d[p.klyuch] = d[p.klyuch] === true;

  const t: Record<string, string> = { ...STOINOSTI_TEKST };
  const pari = (kl: string, c: number | undefined, dumi = true) => {
    if (c === undefined) return;
    t[kl] = pariCenta(c);
    if (dumi) t[`${kl}_dumi`] = sDumiCenta(c);
  };

  // 1) общото: всяко поле по вида си
  for (const p of o.poleta) {
    const v = d[p.klyuch];
    if (prazna(v)) continue;
    if (p.tip === "pari") {
      const c = vCentove(v);
      if (c === null) throw new DogovorGreshka(`Невалидна сума в „${p.etiket}“`, [p.klyuch]);
      pari(p.klyuch, c);
    } else if (p.tip === "data") t[p.klyuch] = dataBg(String(v));
    else if (p.tip === "da_ne") t[p.klyuch] = v === true ? "да" : "не";
    else if (p.tip === "izbor") t[p.klyuch] = p.izbor?.find((x) => x.v === v)?.etiket ?? "";
    else t[p.klyuch] = String(v);
  }

  // на ръка тук се пише най-много: мястото е двойно
  if (blanka) for (const kl of ["klient_ime", "klient_adres", "obuchaemi", "dop_ugovorki"]) if (!t[kl] && o.poleta.some((p) => p.klyuch === kl)) t[kl] = `${PRAZNO} ${PRAZNO}`;

  // 2) договорът и двете страни
  const klient = (d.klient_vid ?? o.klienti[0]) as KlientVid;
  const prez = k.targovec === undefined ? null : k.targovec?.trim() || null;
  if (k.nomer) t.nomer = k.nomer;
  if (k.data) t.data = dataBg(k.data);
  if (k.adres) t.adres_dogovor = k.adres;
  if (prez) t.targovec_ime = prez;
  Object.assign(t, {
    grad: FIRMA.grad,
    nie_ime: FIRMA.ime,
    nie_eik: FIRMA.eik,
    nie_dds: FIRMA.dds,
    nie_adres: FIRMA.adres,
    nie_upravitel: FIRMA.upravitel,
    nie_telefon: FIRMA.telefon,
    nie_imeil: FIRMA.imeil,
    nie_strana: nieStrana(prez ?? (blanka ? PRAZNO : null)),
  });
  const lipsvat: string[] = [];
  const f = (kl: string) => {
    if (!t[kl] && !blanka) lipsvat.push(kl);
    return t[kl] || PRAZNO;
  };
  t.klient_strana = klientStrana(klient, f, t.klient_dds_nomer);
  if (lipsvat.length) throw new DogovorGreshka(`Липсват полета: ${lipsvat.join(", ")}`, lipsvat);

  // 3) парите
  const c = smetni(o, d);
  t.dds_procent = `${c.procent} %`;
  if (c.cena) {
    pari("cena_neto", c.cena.neto);
    pari("dds_suma", c.cena.dds);
    pari("cena_kraina", c.cena.kraina);
  }
  if (c.poddrazhka) {
    pari("cena_poddrazhka", c.poddrazhka.neto);
    pari("cena_poddrazhka_kraina", c.poddrazhka.kraina, false);
  }
  if (c.mesechno) {
    pari("cena_mesechno", c.mesechno.neto);
    pari("cena_mesechno_dds", c.mesechno.dds, false);
    pari("cena_mesechno_kraina", c.mesechno.kraina);
  }
  if (c.vnedryavane) pari("cena_vnedryavane_kraina", c.vnedryavane.kraina, false);

  // 4) срокът
  const meseci = c.programa?.meseci ?? (typeof d.srok_meseci === "number" ? d.srok_meseci : null);
  if (meseci) t.srok_meseci = broi(meseci, "месец", "месеца");
  if (meseci && eData(d.nachalo)) {
    const kray = krayNaSrok(d.nachalo, meseci);
    t.kray = dataBg(kray);
    t.dni_obshto = broi(dniVklyuchitelno(d.nachalo, kray), "ден", "дни");
  }

  // 5) таблиците
  const spisaci: Partial<Record<SpisakKlyuch, string[][]>> = {};
  const s = (kl: SpisakKlyuch, redove: string[][]) => {
    if (redove.length) spisaci[kl] = redove.map((r, i) => [`${i + 1}`, ...r]);
  };
  for (const sp of o.spisaci) {
    if (!vyarno(sp.ako, d)) continue;
    const redove = vhod.spisaci[sp.klyuch]?.length ? vhod.spisaci[sp.klyuch]! : blanka ? (sp.nachalni ?? []) : [];
    s(sp.klyuch, redove.map((r) => (sp.klyuch === "kriterii" ? [r.kakvo] : [r.kakvo, r.opisanie])));
  }
  s("mesechni", c.uslugi.map((u) => [u.ime, pariCenta(u.neto)]));

  if (c.programa) {
    const p = c.programa;
    t.programa_ime = p.ime;
    t.grupovi_sreshti = String(p.grupovi);
    t.lichni_sreshti = String(p.lichni);
    s("programa", [
      ["Групови срещи на живо", `${broi(p.grupovi, "среща", "срещи")}, онлайн`],
      ...(p.lichni ? [["Лични срещи", `${broi(p.lichni, "среща", "срещи")}, онлайн`]] : []),
      ...p.oshte.map((x) => [x.kakvo, x.opisanie]),
    ]);
    const plan = planAkademia(c.cena!.kraina, p.meseci, d);
    if (plan) {
      pari("ostatak", plan.ostatak);
      if (d.nachin_plashtane === "kredit") pari("kredit_suma", plan.ostatak);
      s("vnoski_kraina", plan.redove.map((r) => [r.koga, pariCenta(r.suma)]));
    }
  } else if (c.cena && eShema(d.shema_plashtane)) {
    const nakraya = o.vid === "obuchenie_firma" ? "След приключване на обучението" : "След приемане на изпълнението";
    const koga = {
      avans_50_50: ["Аванс, при подписване на договора", nakraya],
      predvaritelno: ["Предварително, при подписване на договора"],
      tri_vnoski: ["Аванс, при подписване на договора", `След средния етап: ${d.shema_plashtane === "tri_vnoski" ? f("sreden_etap") : ""}`, nakraya],
    }[d.shema_plashtane];
    if (lipsvat.length) throw new DogovorGreshka(`Липсват полета: ${lipsvat.join(", ")}`, lipsvat);
    const chasti = razdeliSuma(c.cena, koga.length);
    s("vnoski", chasti.map((x, i) => [koga[i], pariCenta(x.neto), c.procent ? pariCenta(x.dds) : "–", pariCenta(x.kraina)]));
    s("vnoski_kraina", chasti.map((x, i) => [koga[i], pariCenta(x.kraina)]));
  }

  // 6) условията
  Object.assign(d, {
    klient_vid: klient,
    blanka,
    potrebitel: klient === "fizichesko_lice",
    organizacia: (KLIENTI_ORGANIZACIA as readonly string[]).includes(klient),
    dds_rezhim: c.rezhim,
    prez_targovec: prez !== null || blanka,
    poddrazhka_kiber: c.poddrazhka !== undefined && d.cena_poddrazhka === String(PODDRAZHKA_CENI.s_kibersigurnost),
    ima_depozit: !prazna(d.depozit),
    ima_lichni: (c.programa?.lichni ?? 0) > 0,
  });
  return { tekstove: t, danni: d, spisaci, blanka };
}

/**
 * Погасителният план на потребителя. Вноските са равни, без оскъпяване, една на месец от началото
 * на програмата, и свършват преди края ѝ. Депозитът се приспада.
 */
export function planAkademia(kraina: number, meseci: number, d: Danni): { ostatak: number; redove: { koga: string; suma: number }[] } | null {
  const depozit = prazna(d.depozit) ? 0 : (vCentove(d.depozit) ?? 0);
  const ostatak = kraina - depozit;
  if (ostatak <= 0) throw new DogovorGreshka("Депозитът трябва да е по-малък от цената", ["depozit"]);
  const redove = depozit ? [{ koga: "Депозит, който се приспада от цената", suma: depozit }] : [];
  const vednaga = `До ${STOINOSTI_TEKST.st_srok_plashtane} от подписването на договора`;
  if (d.nachin_plashtane === "kredit") return { ostatak, redove: [...redove, { koga: "С кредита от банката", suma: ostatak }] };
  if (d.nachin_plashtane === "vnoski") {
    const n = Number(d.broi_vnoski);
    if (!Number.isInteger(n) || n < 2 || n > meseci) throw new DogovorGreshka(`Вноските са от 2 до ${meseci}, колкото са месеците на програмата`, ["broi_vnoski"]);
    if (!eData(d.nachalo)) return null;
    const nachalo = d.nachalo;
    return { ostatak, redove: [...redove, ...razdeli(ostatak, n).map((suma, i) => ({ koga: i === 0 ? vednaga : `До ${dataBg(plusMeseci(nachalo, i))}`, suma }))] };
  }
  return { ostatak, redove: [...redove, { koga: vednaga, suma: ostatak }] };
}

function nieStrana(targovec: string | null): string {
  const chrez = targovec ? `, чрез ${targovec}, упълномощен представител` : "";
  return `${FIRMA.ime}, ЕИК ${FIRMA.eik}, ДДС № ${FIRMA.dds}, със седалище и адрес на управление ${FIRMA.adres}, телефон ${FIRMA.telefon}, имейл ${FIRMA.imeil}, представлявано от управителя ${FIRMA.upravitel}${chrez}`;
}

function klientStrana(vid: KlientVid, f: (k: string) => string, dds: string | undefined): string {
  const vrazka = `телефон ${f("klient_telefon")}, имейл ${f("klient_imeil")}`;
  const sDds = dds ? `, ДДС № ${dds}` : "";
  const predst = () => {
    const koi = f("klient_predstavlyavasht");
    const kato = f("klient_dlazhnost");
    const imena = imenaPredstavlyavashti(koi);
    // двама или повече се вписват само когато представляват заедно: пази го izprati()
    if (imena.length < 2) return `представлявано от ${koi} в качеството на ${kato}`;
    return `представлявано заедно от ${imena.slice(0, -1).join(", ")} и ${imena.at(-1)} в качеството им на ${/^управител$/i.test(kato) ? "управители" : kato}`;
  };
  switch (vid) {
    case "fizichesko_lice":
      return `${f("klient_ime")}, с адрес ${f("klient_adres")}, ${vrazka}`;
    case "et":
      return `${f("klient_ime")}, ЕИК ${f("klient_eik")}${sDds}, с адрес на управление ${f("klient_adres")}, ${vrazka}`;
    case "svobodna_profesia":
      return `${f("klient_ime")}, ${f("klient_profesia")}, ЕИК по БУЛСТАТ ${f("klient_eik")}${sDds}, с адрес ${f("klient_adres")}, ${vrazka}, в рамките на професионалната си дейност`;
    case "firma_es":
    case "firma_izvan_es":
      return `${f("klient_ime")}, юридическо лице, регистрирано в ${f("klient_darzhava")} под № ${f("klient_reg_nomer")}${sDds}, със седалище и адрес на управление ${f("klient_adres")}, ${vrazka}, ${predst()}`;
    default:
      return `${f("klient_ime")}, ЕИК ${f("klient_eik")}${sDds}, със седалище и адрес на управление ${f("klient_adres")}, ${vrazka}, ${predst()}`;
  }
}

/** Най-краткият път: образец + данни → готов договор. */
export const sglobiDogovor = (o: Obrazec, vhod: DogovorDanni, k: Kontekst): GotovDogovor => sglobi(o, podgotvi(o, vhod, k));
