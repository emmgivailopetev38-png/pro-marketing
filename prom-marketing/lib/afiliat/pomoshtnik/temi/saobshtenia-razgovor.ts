/* Кога съобщенията отговарят според разговора: „какво да му пиша“ след възражение, отказ, бранш или видео,
   „дай пример“ според темата и кой пост пасва на бранша. Ползва се от saobshtenia.ts. */

import { podVideo, SAOBSHTENIA } from "@/lib/afiliat/tekstove";
import { evro, KOMISIONA, komisiona, MIN_CENA } from "@/lib/site/targovci";
import { gotov, kam, o } from "../blokove";
import type { Blok, Kontekst, Otgovor, Sastoyanie } from "../tipove";
import { branshNa, dopishi, ima, linkatVliza, SAOB, sledOtkaz, VIDEA, zaGost } from "./saobshtenia-gotovi";

/** Текстът под файла минава през същия строител като съобщенията, за да му се сложи линкът. */
export const podFayla = (ime: string, tekst: string, k: Kontekst): Blok => gotov({ id: "pod-fayla", ime, tekst }, k);

/* ── „Какво да му пиша“ според това, за което говорим ──────────────────────── */

const KAKVO_DA_PISHA = / (?:kakvo|kak) (?:da )?(?:(?:mu|i|im|go|ya) )*(?:da )?(?:pi6a|napi6a|pratya|izpratya|kaja|otgovor\w*) /;
const POZNAT = SAOBSHTENIA.find((g) => g.id === "poznat")!;
/** Клиентът вече е при екипа и чака обаждане. */
const CHAKA_NI = ["klient-ne-vdiga", "koga-zvanite", "moite-klienti", "sled-zapisa"];

/** Менюто с шестте е за първи въпрос. Щом случаят личи от разговора, даваме направо него. */
export function poRazgovora(k: Kontekst, st: Sastoyanie, vapros: string): Otgovor | null {
  if (!vapros || !ima(vapros, KAKVO_DA_PISHA)) return null;
  const posledno = st.posledno ?? "";
  const otkaz = sledOtkaz(st, vapros);
  if (otkaz) return otkaz;
  if (posledno.startsWith("kp-"))
    return o("Точно за това е готовият отговор от предишното съобщение. Копирай го и го прати. Ако си с него на живо, кажи го с твои думи.", [
      kam("Покажи го пак", posledno, true),
      kam("Напомняне", "sa-napomnyane"),
      kam("Друго възражение", "vazrazhenia"),
      SAOB,
    ]);
  if (posledno === "videa-otzivi")
    return o(["Под видеото слагаш този текст:", podFayla("Текст под видеото", podVideo("", "{LINK}"), k), linkatVliza(k)], [zaGost(k), kam("Гледа го, а сега?", "sa-sled-video"), SAOB]);
  if (CHAKA_NI.includes(posledno))
    return o("Докато чака да му се обадим, прати му видео от клиент с готовия текст под него. Не иска ли да чака обаждане, през линка ти сам си избира ден и час. Кога му е удобно, напиши и в бележката.", [
      { ...VIDEA, glaven: true },
      kam("Бележки и снимки", "belezhki"),
      SAOB,
    ]);
  // Решение 36 (Ивайло, 27.12.2026)
  if (st.bransh)
    return o(["Познаваш ли го, прати му това. На непознат пишеш на „Вие“ и първо задаваш един въпрос за работата му, а линка пращаш, след като отговори. Съобщението казва и кои са Pro Marketing.", dopishi(st), gotov(POZNAT, k), linkatVliza(k)], [
      zaGost(k),
      kam("Не го познаваш: въпрос", "sa-vapros"),
      kam("Каза „да“: презентацията", "sa-sled-da-prezentacia"),
      kam("След разговор", "sa-sled-razgovor"),
      kam("Имейл до фирма", "imeil"),
      kam("Как да пиша ясно", "kak-pisha-yasno"),
    ]);
  return null;
}

/** Кой пост пасва на болката на бранша. Няма ли ясен, избира човекът. */
const POST_OBAZHDANIA = ["imoti", "krasota", "hoteli", "hrani", "avtoservizi", "lekari"];
const POST_OFERTI = ["proizvodstvo", "turizam", "pechat", "interior", "schetovodstvo", "advokati", "zemedelie"];
export function postZa(b: ReturnType<typeof branshNa>): "obazhdania" | "oferti" | "marketing" | null {
  if (!b) return null;
  if (POST_OBAZHDANIA.includes(b.id)) return "obazhdania";
  if (POST_OFERTI.includes(b.id)) return "oferti";
  return b.paket === "marketing" ? "marketing" : null;
}

const ZA_PARI = ["kolko-poluchavam", "varhu-kakvo", "smetachka", "kolko-moga", "mesechno", "na-chasti-vrashtane", "koga-plashtate", "povtorna-pokupka", "ceni"];
const ZA_TEKST = ["saobshtenia", "kade-tarsya", "kak-zapochvam", "kanali", "vapros-ili-link", "samo-pisane"];
/** „Дай пример“ е за това, което току-що сме казали. Без такъв разговор си остава въпрос за демо. */
export function primerZa(k: Kontekst, st: Sastoyanie): Otgovor | null {
  const posledno = st.posledno ?? "";
  if (ZA_PARI.includes(posledno))
    return o(`Пример: сделка за ${evro(MIN_CENA)} без ДДС. Твоите ${Math.round(KOMISIONA * 100)} % от нея са ${evro(komisiona(MIN_CENA))}.`, [
      kam("Сметни друга сума", "smetachka", true),
      kam("Кога получавам парите", "koga-plashtate"),
      kam("Цените и моите проценти", "ceni"),
    ]);
  if (ZA_TEKST.includes(posledno)) return o(["Ето пример, съобщение до познат с фирма:", dopishi(st), gotov(POZNAT, k), linkatVliza(k)], [zaGost(k), kam("Каза „да“: презентацията", "sa-sled-da-prezentacia"), SAOB]);
  return null;
}
