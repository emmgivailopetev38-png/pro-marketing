/* Въпроси, които не са за програмата, макар в тях да има позната дума.

   „Клиентът ми от сервиза пита как се сменя ангренажен ремък“ носи браншова дума, но никой не пита
   за сервиза като клиент. Правилото: пита се как се прави нещо с ръце или иска помощ с нещо, а
   предметът му го няма в нито една тема на програмата. Тогава отговаря „Извън програмата“. */

import type { Podgotveno } from "@/lib/chatbot/gotovi/razpoznai";
import { skelet } from "@/lib/chatbot/gotovi/skelet";
import type { Tema } from "./tipove";

const KLUCH_IZVAN = "drugo";
const KOREN = 5;
/** „как се сменя …“, „как да си направи …“, „как да оправя …“: след него идва предметът. */
const KAK_SE_PRAVI = /(?:^| )kak (?:(?:da|se|mi|si|mu|go|ya|i) )*(?:smen\w*|oprav\w*|poprav\w*|naprav\w*|pravi\w*|(?:s)?gotv\w*|sva[r]\w*|izpe4\w*|remont\w*|montira\w*|bo[yj]adis\w*|(?:po|iz)?4ist\w*) (.+)$/;
const POMOGNI_S = /(?:^| )(?:pomogn\w*|pomo6t) (?:(?:mi|li|malko) )*(?:s|sas) (.+)$/;
/** Думи без собствен смисъл: не казват за какво се пита. */
const PRAZNI = /^(?:da|se|si|mi|mu|go|ya|i|na|za|s|sas|ot|v|vav|ili|li|po|do|pri|edin|edna|edno|moy\w*|moya\w*|moeto|tozi|tazi|tova|nov\w*|star\w*|vkav?6ti|doma|\d+)$/;
const NAI_KASA = 4;
/** За програмата са, макар да не са признак на никоя тема. */
const OSHTE_V_PROGRAMATA = ["презиме", "фамилия", "питч", "рилс", "сторис", "език", "клип", "шрифт", "разговор", "собственик", "собственичка", "автоматизации", "превод", "продажби", "труден"];
/** Стоят и в признаци, но сами не казват, че се пита за програмата: „дипломната работа“, „крушката на колата“. */
const NE_SPASYAVAT = ["работа", "кола", "колата", "коли", "стена", "стената", "къща", "вкъщи", "ден", "рожден", "първи", "първо", "добре", "бързо", "лесно", "сам", "сама", "диплома", "рецепция", "петно", "покрив", "диван"];
/** „Стената“ е за програмата само като място за пост. */
const STENA_ZA_POST = /(?:^| )(?:post\w*|pusna\w*|puskam|grup\w*)(?: |$)/;
/** „Препоръчай ми хотел в Гърция“: браншът е предметът на съвета, а не клиент. */
const PREPORACHAY = /(?:^| )prepor[auy]4a\w* (?:(?:mi|ni) )(?:\w+ ){0,2}(?:hotel|restorant|zavedeni|film|knig|lekar|z[auy]bolekar|frizyor|pi4ariy|doktor)/;
/** „Помогни ми“ само по себе си е за менюто, не за предмета след него. */
const NE_E_SIGURNA = new Set([KLUCH_IZVAN, "kakvo-mozhesh"]);

const ADRES = /(?:https?:\/\/|www\.)\S+/gi;
const PREDI_LINK = /^(?:vij|viji|eto|tova|tuk|link|linka|a|i)?$/;

/** „виж https://…“: само чужд линк, без въпрос. Няма какво да познаваме по буквите в адреса. */
export const samoLink = (tekst: string): boolean => {
  const bez = tekst.replace(ADRES, " ");
  return bez !== tekst && PREDI_LINK.test(skelet(bez));
};

/** Реплика без въпрос: само знаци, „еми“, „мм не знам“, „друго“. */
const SHUM = /^(?:(?:e?mi|am[ai]|a|e|i|o|u|m|hm|hmm|em|uf|oh|ne znam|ne znaya|drugo|de|be|ta|abe)(?: |$))+$/;
export const eShum = (tekst: string): boolean => {
  if (!tekst.trim()) return false;
  const s = skelet(tekst);
  // емоджитата си имат отговор, тук са само препинателните знаци
  if (!s) return /^[\s\p{P}]+$/u.test(tekst);
  return SHUM.test(s);
};

export function napraviIzvan(podgotveni: Podgotveno[], temi: Tema[]): (tekst: string, sigurna: string | null) => boolean {
  const vProgramata = new Set<string>();
  podgotveni.forEach((p, i) => {
    const x = temi[i];
    if (x.grupa === null || x.kluch.startsWith("bransh-")) return;
    for (const pr of p.priznaci) for (const k of pr.koreni) vProgramata.add(k.s.slice(0, KOREN));
  });
  for (const d of OSHTE_V_PROGRAMATA) vProgramata.add(skelet(d).slice(0, KOREN));
  for (const d of NE_SPASYAVAT) vProgramata.delete(skelet(d).slice(0, KOREN));
  const imaTema = temi.some((x) => x.kluch === KLUCH_IZVAN);

  return (tekst, sigurna) => {
    if (imaTema && PREPORACHAY.test(skelet(tekst))) return true;
    // сигурна тема на програмата е по-силна от правилото; браншът обикновено е само обстановката
    if (!imaTema || (sigurna !== null && !NE_E_SIGURNA.has(sigurna) && !sigurna.startsWith("bransh-"))) return false;
    const s = skelet(tekst);
    const predmet = (KAK_SE_PRAVI.exec(s) ?? POMOGNI_S.exec(s))?.[1].split(" ").filter((d) => !PRAZNI.test(d));
    if (!predmet?.some((d) => d.length >= NAI_KASA) || STENA_ZA_POST.test(s)) return false;
    // една дума от програмата стига: „как да направя рилс с линка ми“, „помогни ми с отговор на собственик“
    return !predmet.some((d) => vProgramata.has(d.slice(0, KOREN)));
  };
}
