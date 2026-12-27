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
const KAK_SE_PRAVI = /(?:^| )kak (?:(?:da|se|mi|si|mu|go|ya|i) )*(?:smen\w*|oprav\w*|poprav\w*|naprav\w*|pravi\w*|(?:s)?gotv\w*|sva[r]\w*|izpe4\w*|remont\w*|montira\w*|bo[yj]adis\w*|(?:po)?4ist\w*) (.+)$/;
const POMOGNI_S = /(?:^| )(?:pomogn\w*|pomo6t) (?:(?:mi|li|malko) )*(?:s|sas) (.+)$/;
/** Думи без собствен смисъл: не казват за какво се пита. */
const PRAZNI = /^(?:da|se|si|mi|mu|go|ya|i|na|za|s|sas|ot|v|vav|ili|li|po|do|pri|edin|edna|edno|moy\w*|moya\w*|moeto|tozi|tazi|tova|nov\w*|star\w*|vkav?6ti|doma|\d+)$/;
const NAI_KASA = 4;

const ADRES = /(?:https?:\/\/|www\.)\S+/gi;
const PREDI_LINK = /^(?:vij|viji|eto|tova|tuk|link|linka|a|i)?$/;

/** „виж https://…“: само чужд линк, без въпрос. Няма какво да познаваме по буквите в адреса. */
export const samoLink = (tekst: string): boolean => {
  const bez = tekst.replace(ADRES, " ");
  return bez !== tekst && PREDI_LINK.test(skelet(bez));
};

export function napraviIzvan(podgotveni: Podgotveno[], temi: Tema[]): (tekst: string, sigurna: string | null) => boolean {
  const vProgramata = new Set<string>();
  podgotveni.forEach((p, i) => {
    const x = temi[i];
    if (x.grupa === null || x.kluch.startsWith("bransh-")) return;
    for (const pr of p.priznaci) for (const k of pr.koreni) vProgramata.add(k.s.slice(0, KOREN));
  });
  const imaTema = temi.some((x) => x.kluch === KLUCH_IZVAN);

  return (tekst, sigurna) => {
    // сигурна тема на програмата е по-силна от правилото; браншът обикновено е само обстановката
    if (!imaTema || (sigurna !== null && sigurna !== KLUCH_IZVAN && !sigurna.startsWith("bransh-"))) return false;
    const s = skelet(tekst);
    const predmet = (KAK_SE_PRAVI.exec(s) ?? POMOGNI_S.exec(s))?.[1].split(" ").find((d) => !PRAZNI.test(d));
    return !!predmet && predmet.length >= NAI_KASA && !vProgramata.has(predmet.slice(0, KOREN));
  };
}
