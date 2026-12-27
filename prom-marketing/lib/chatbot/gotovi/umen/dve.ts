/* ---------------------------------------------------------------------------
   Два въпроса в едно съобщение: „колко струва и за колко време“.

   Тук съобщението само се реже и отговорите се скъсяват. Дали всяка част наистина е въпрос,
   който познаваме, решава обвивката (umen.ts) през двигателя. Затова рязането е предпазливо:
   залепено остава всичко, което без началото си няма смисъл („за салон и хотел“).
--------------------------------------------------------------------------- */

import { dumi } from "../skelet";

const NAI_MNOGO_CHASTI = 3;
/** Половината от тавана за отговор (340 знака) без празния ред. */
const NAI_DALGA_CHAST = 165;
const NAI_DALAG_OTGOVOR = 340;
/** Два отговора по две изречения: законът за текста пуска до 4. */
const IZRECHENIYA_NA_CHAST = 2;

/* ── Отричането ────────────────────────────────────────────────────────────
   „Нямам нужда от crm и реклами“ не бива да продаде и двете. Грешката към „отрича“ струва малко
   (човекът получава обикновения отговор), затова всичко непознато след „не“ се брои за отказ,
   а тук са изредени случаите, в които „не“ не отхвърля тема. */

const OTRICHA = /^(?:ne|nyama(?:me?)?|nede(?:y|yte|i|ite)|nito|bez|otkazvame?|nikak[auy]v|nikakv[aio]|osven|vmesto|dont|vithout)$/;
/** Между „не“ и думата, която решава: „не ми ги“, „не съм“, „не е“. */
const PALNEZH = new Set(dumi("ми ме ни ви се си го я ги им аз ние вие те съм сме сте са е съвсем много още все вече точно изобщо"));
/** „Не знам колко струва“, „никой не вдига“, „не съм сигурен“: оплакване, незнание или уговорка. */
const NE_E_OTKAZ =
  /^(?:zna(?:m|em|ya)|razb\w+|razbiram\w*|s[auy]m|sigur\w*|yasn\w*|nayasno|pomnya|vijdam\w*|vidyah|vijdal\w*|namiram\w*|namerih|otkri\w*|vdig\w+|smog\w+|uspy?a\w+|uspe\w*|stiga\w*|dostig\w*|idva\w*|doh?ojda\w*|obajda\w*|obadi\w*|zv[auy]n\w*|rabot\w+|otgov\w+|t[auy]rsyat|kupuva\w*|pora4vat|zapisva\w*|vr[auy]6tat|poyavya\w*|yavya\w*|ostava\w*|prodava\w*|mog[aua]\w*|mojem?|moje(?:te)?|bih\w*|samo|kolko|kak|kakvo|kakva|kakav|kakvi|koga|k[auy]de|koy|koe|za6to|dali|zabrav\w*|propus\w*|gub\w+)$/;
/** „Не ми звънете повече“ е забрана, а „не ми звънят клиенти“ е болка. */
const ZABRANA = /^(?:zv[auy]n(?:i|ay|nete|ete|ayte)|obajday(?:te)?|obad(?:i|ete)|t[auy]rs(?:i|ete))$/;
/** Какво може да ни липсва, без да отказваме нещо: „нямам време“, „няма кой да вдига“. */
const LIPSVA =
  /^(?:vreme\w*|predstava|ideya|koy|kogo|koga|k[auy]de|kak|hora|4ovek\w*|personal|slujitel\w*|klient\w*|zapitvan\w*|pora4k\w*|prodajb\w*|rezultat\w*|opit|znaniya|pari|problem\w*|v[auy]pros\w*|dostat[auy]4no)$/;
/** „Без предплащане“, „без да пипам“: условие, а не отказ от услуга. */
const BEZ_USLOVIE = /^(?:da|predplat\w*|predpla6t\w*|avans\w*|kart\w+|registrac\w*|angaj\w*|obv[auy]rz\w*|vreme|problem\w*|opit|znaniya|programist\w*|4ovek\w*|hora|pari|pla6tane|dds|skrit\w*|v[auy]pros\w*|bavene|prek[auy]svane)$/;
/** „Не искам да губя клиенти“ е болка, която искаме да чуем. */
const ISKA = /^(?:iskame?|jela(?:ya|em)|6ta|tryabva)$/;
const LO6O = /^(?:gub\w+|izgub\w*|propus\w*|izpus\w*|4aka\w*|izostava\w*|za(?:tv|kas)\w*|vdigam|pla6tam|preplat\w*|gre6\w*)$/;

/** Отрича ли съобщението нещо пред тема („нямам нужда от crm и реклами“). */
export function imaOtricanie(tekst: string): boolean {
  const d = dumi(tekst);
  return d.some((duma, i) => {
    if (!OTRICHA.test(duma)) return false;
    // „няма ли“, „не може ли“, „не ви ли трябва“: въпрос
    if (d.slice(i + 1, i + 4).includes("li")) return false;
    if (duma === "bez") return !BEZ_USLOVIE.test(d[i + 1] ?? "");
    if (duma.startsWith("nyama")) return !LIPSVA.test(d[i + 1] ?? "");
    if (duma !== "ne") return true;
    let j = i + 1;
    while (j < d.length && PALNEZH.has(d[j])) j++;
    const sledva = d[j] ?? "";
    if (ISKA.test(sledva) && d[j + 1] === "da") {
      let k = j + 2;
      while (k < d.length && PALNEZH.has(d[k])) k++;
      return !LO6O.test(d[k] ?? "");
    }
    // „защо не направите сайт“, „дали не“: предложение
    if (/^(?:za6to|dali)$/.test(d[i - 1] ?? "")) return false;
    return ZABRANA.test(sledva) || !NE_E_OTKAZ.test(sledva);
  });
}

/* ── Рязането ──────────────────────────────────────────────────────────────── */

/** Край на изречение, запетая, нов ред, тире или интервал (около съюза). Точката в „n8n.io“ и „24.12“ не е край. */
const GRANICA = /(\s*(?:[.!?…;]+(?=\s|$)|,(?!\d)|\n+|\s[-–—+&]\s)\s*|\s+)/u;
/** Както е написано, а не в скелет: „we need a crm“ не се дели на английското „a“. */
const SAYUZ = new Set(["и", "а", "плюс", "та", "i", "plus", "and"]);
/** След тях идва пояснение, а не нов въпрос: „бот, който отговаря“, „и че работи“. */
const POYASNYAVA = new Set(dumi("който която което които че защото понеже за като ако когато докато където чиито чийто тоест например или ли"));
const VMETNATO = new Set(dumi("който която което които"));
const PITA = new Set(dumi("колко как какво каква какъв какви кога къде кой коя кое кои защо дали откъде докога what how when where"));
/** „Имате ли“, „искам“, „може ли“, „да праща“: частта има свое сказуемо. */
const SKAZUEMO = /^(?:li|da|iska\w*|jela\w*|ima(?:m|me|te|6)?|moje\w*|moga|mojem|pravi\w*|predlaga\w*|dava\w*|tryabva\w*|t[auy]rs[yai]\w*|interesuva\w*|raboti\w*|struva\w*|ka(?:ji|jete)|zv[auy]n\w*|pi6\w*)$/;
/** Сами по себе си са въпрос, където и да стоят: „колко струва и срок“. */
const SAM_VAPROS = /^(?:cen[ai]\w*|srok\w*|garanci\w*|podd?r[auy]j\w*|demo\w*|testov\w*|dogovor\w*|vnosk\w*|pla6tane\w*|integraci\w*|primer\w*|portfolio)$/;
/** „С crm и календар“, „на английски и немски“: предлогът важи и за втората дума. */
const PREDLOG = new Set(dumi("с със за на в във при към между до"));
/** „Питам за crm и чатбот“: тук предлогът само въвежда темите. */
const VAVEJDA = /^(?:pita\w*|inf\w+|interesuva\w*|razkaj\w*|kaj\w*|podrobnosti)$/;
/** „Каква е разликата между чатбот и агент“ е един въпрос. */
const SRAVNYAVA = /^(?:mejdu|razlik\w*|sravn\w*)$/;
/** Любезности и уводи: сами не са част. */
const UVOD = new Set(
  dumi(
    "здравей здравейте здрасти привет добър ден добро утро вечер моля благодаря мерси ок добре да ами ама хей ало hello hi hey кажи кажете ми ни ви те се и а още също освен това " +
      "питам искам да питам попитам въпрос имам един два три въпроса имаме интересува ме нас следното",
  ),
);

/** „Имам салон“, „зъболекар съм“, „правя ремонти“: човекът се представя, въпросът идва след това. */
const PREDSTAVYA_SE = /^(?:imame?|s[uy]m|sme|pravya|rabotya|rabotim|d[auy]rja|vodya)$/;

interface Parche {
  tekst: string;
  /** Със съюз ли е отделено: „и“, „а“. */
  sasSayuz: boolean;
  /** Край на изречение пред него: тогава винаги е отделно. */
  novo: boolean;
}

/** Нарязано на всяка възможна граница. */
function narezhi(tekst: string): Parche[] {
  const izhod: Parche[] = [];
  let tek: Parche = { tekst: "", sasSayuz: false, novo: true };
  const zatvori = (novo: boolean, sasSayuz: boolean) => {
    if (tek.tekst.trim()) izhod.push({ ...tek, tekst: tek.tekst.trim() });
    // „време, и колко“: знакът и съюзът са една граница
    else {
      novo ||= tek.novo;
      sasSayuz ||= tek.sasSayuz;
    }
    tek = { tekst: "", sasSayuz, novo };
  };
  tekst.split(GRANICA).forEach((k, i) => {
    if (i % 2 === 1) {
      if (/^\s+$/.test(k) && !k.includes("\n")) tek.tekst += " ";
      else {
        // въпросителната остава при своя въпрос
        if (k.includes("?")) tek.tekst += "?";
        zatvori(/[.!?…;\n]/.test(k), false);
      }
      return;
    }
    if (SAYUZ.has(k.toLowerCase())) zatvori(false, true);
    else tek.tekst += k;
  });
  zatvori(true, false);
  return izhod;
}

const samoUvod = (d: string[]): boolean => d.every((t) => UVOD.has(t));

const samoPredstavyane = (p: Parche): boolean => {
  const d = dumi(p.tekst);
  return !p.tekst.includes("?") && d.some((t) => PREDSTAVYA_SE.test(t)) && !d.some((t) => t === "li" || PITA.has(t) || /^(?:iska|tryabva|t[auy]rs|interesuva)/.test(t));
};

/** Над толкова думи човек разказва: части са само въпросите, а разказът остава при тях. */
const RAZKAZ = 25;
const eVapros = (p: Parche): boolean => p.tekst.includes("?") || dumi(p.tekst).some((t) => t === "li" || PITA.has(t) || /^(?:iska|interesuva)/.test(t));

/** Стои ли частта сама след `predi`, или е продължение на същия въпрос. */
function stoiSama(p: Parche, predi: string[]): boolean {
  if (p.novo) return true;
  const d = dumi(p.tekst);
  const vaprosSled = d[0] === "za" && PITA.has(d[1] ?? "");
  if (vaprosSled) return true;
  if (predi.some((t) => SRAVNYAVA.test(t))) return false;
  if (d[0] === "za") return predi.some((t) => VAVEJDA.test(t));
  if (POYASNYAVA.has(d[0])) return false;
  // „бот, който отговаря и записва“, „да записва и да отговаря“: същото изречение продължава
  if (!eVapros(p) && !SAM_VAPROS.test(d[0]) && (predi.some((t) => VMETNATO.has(t)) || (d[0] === "da" && predi.includes("da")))) return false;
  if (PREDLOG.has(d[0]) && !PITA.has(d[1] ?? "")) return false;
  if (d.some((t) => PITA.has(t) || SKAZUEMO.test(t))) return true;
  if (SAM_VAPROS.test(d[0])) return true;
  // „колко струва сайт и реклама“: въпросът е един и важи за двете
  if (predi.some((t) => PITA.has(t))) return d.length > 3;
  // предлогът точно пред последните думи: „работи ли с crm и календар“
  const kray = predi.slice(-4);
  const m = kray.findIndex((t) => PREDLOG.has(t));
  if (m >= 0) return kray.slice(0, m).some((t) => VAVEJDA.test(t)) || predi.slice(-4 - 1).some((t) => VAVEJDA.test(t));
  return true;
}

/** Частите на съобщението, от 1 до 3. Нищо не се губи: излишното остава в последната част. */
export function chasti(tekst: string): string[] {
  const parcheta = narezhi(tekst);
  const izhod: string[] = [];
  const razkaz = dumi(tekst).length > RAZKAZ;
  let uvod = "";
  let predi: string[] = [];
  for (const p of parcheta) {
    const d = dumi(p.tekst);
    if (d.length === 0 || samoUvod(d)) {
      // „здравейте, колко струва“: уводът отива при първия въпрос, а накрая се маха
      if (izhod.length === 0) uvod += `${p.tekst} `;
      continue;
    }
    // „имам салон, колко струва“ е един въпрос: представянето отива при него
    if (izhod.length === 0 && (samoPredstavyane(p) || (razkaz && !eVapros(p)))) {
      uvod += `${p.tekst}, `;
      continue;
    }
    const vrazka = p.sasSayuz ? " и " : ", ";
    if (izhod.length === 0) {
      izhod.push(uvod + p.tekst);
      predi = d;
    } else if (izhod.length < NAI_MNOGO_CHASTI && (!razkaz || eVapros(p)) && stoiSama(p, predi)) {
      izhod.push(p.tekst);
      predi = d;
    } else {
      izhod[izhod.length - 1] += vrazka + p.tekst;
      predi = [...predi, ...d];
    }
  }
  return izhod.length > 0 ? izhod : [tekst.trim()];
}

/* ── Сглобяването ──────────────────────────────────────────────────────────── */

/** Съкращение пред точката: изречението продължава. */
const SAKRASHTENIE = /(?:^|[^\p{L}])(?:тел|моб|напр|бр|гр|ул|бул|т\.н|т\.е|др|г|лв)$/iu;

/** Първите цели изречения (до 2) в `nai` знака, 165 по подразбиране. Не се ли събира и първото → null. */
export function kratko(otgovor: string, nai: number = NAI_DALGA_CHAST): string | null {
  const tekst = otgovor.trim();
  const krai = /[.!?…]+[“”"')]*(?=\s|$)/gu;
  let dotuk = 0;
  let broi = 0;
  for (let m = krai.exec(tekst); m && broi < IZRECHENIYA_NA_CHAST; m = krai.exec(tekst)) {
    if (m[0] === "." && m.index + 1 < tekst.length && SAKRASHTENIE.test(tekst.slice(0, m.index))) continue;
    const kray = m.index + m[0].length;
    if (kray > nai) break;
    dotuk = kray;
    broi++;
  }
  if (dotuk > 0) return tekst.slice(0, dotuk);
  // текст без точка накрая е едно изречение
  return tekst && tekst.length <= nai && !/[.!?…](?=\s)/.test(tekst) ? tekst : null;
}

/** „a\n\nb“ или null, ако минава 340 знака или няма какво да се сглоби. */
export function sglobi(a: string, b: string): string | null {
  const [x, y] = [a.trim(), b.trim()];
  if (!x || !y || x === y) return null;
  const zaedno = `${x}\n\n${y}`;
  return zaedno.length <= NAI_DALAG_OTGOVOR ? zaedno : null;
}
