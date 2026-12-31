/* =====================================================================
   Коя картинка върви с кой раздел на ръководството.

   ЗАЩО: одитът от 24.12.2026 измери, че на телефон между героя и въпросите
   няма нищо за гледане. Тук всеки раздел получава сцена ПО СМИСЪЛ: 3D макет
   от components/scena3d (по име) или цветна диорама от public/demo-3d
   (с „k:“ отпред).

   Нов или преименуван раздел не остава празен: ако липсва в PO_RAZDEL,
   сцената се избира по думите в заглавието (PO_DUMI). Една сцена не се
   повтаря в същото ръководство. Раздел с графика или видео няма нужда от
   сцена: там числата са картинката.
   ===================================================================== */
import type { Vid3D } from "@/components/scena3d/sceni";
import type { Guide, GuideSection } from "@/lib/seo/guides";
import { koricaZa, type Kadar } from "@/lib/seo/korici";
import { visochina } from "./pauzi";
import { chislovaKolona } from "./tablica";

export type Vizia = Vid3D | `k:${Kadar}`;

export const PO_RAZDEL: Record<string, Record<string, Vizia | null>> = {
  "ai-agencia-balgaria-izbor": {
    vidove: "k:konsult",
    "devette-vaprosa": "spisak",
    "chervenite-flagove": "filtar",
    dogovorat: "partnyor",
    "kak-se-meri": "uspeh",
    "kak-izglezhda": "protses",
  },
  "ai-agent-ili-chatbot": {
    razlikata: "vapros",
    "koga-chatbot": "chat",
    "koga-agent": "crm",
    "kak-vurvyat-zaedno": "protses",
  },
  "ai-avtomatizacia-rakovodstvo": {
    "kakvo-e": "integracii",
    "koi-procesi": "spisak",
    "kolko-struva": "smetka",
    "kade-ne-raboti": "vapros",
    riskove: "partnyor",
    "kak-zapochva": "protses",
  },
  "ai-chatbot-facebook-instagram": {
    "zashto-sabshteniyata": "mrezhi",
    "kakvo-pravi": "chat",
    komentari: "marketing",
    "pravilata-na-meta": "spisak",
    "vrazka-s-crm": "crm",
    "kade-ne-raboti": "vapros",
    "otkade-da-zapochna": "protses",
  },
  "ai-za-advokatska-kantora": {
    "parvoto-obazhdane": "glas",
    "kakvo-nyama-pravo": "vapros",
    "advokatska-taina": "k:dokumenti",
    "srokove-i-dokumenti": "spisak",
    "zakonat-za-reklamata": "sait",
    "kade-ne-raboti": "k:konsult",
    "otkade-da-zapochna": "protses",
  },
  "ai-za-avtoservice": {
    "zashto-telefonat-zvani-naprazno": "glas",
    napomnyaniata: "poshta",
    "kade-ne-raboti": "vapros",
    smetkata: "smetka",
  },
  "ai-za-hotel-i-restorant": {
    "kade-e-problemat": "k:gosti",
    "koeto-ai-poema": "glas",
    "koeto-ne-biva": "vapros",
    "primeren-razgovor": "chat",
    "premeri-parvo": "smetka",
    "otkade-se-zapochva": "protses",
  },
  "ai-za-imoten-broker": {
    "parviyat-otgovoril": "obratno",
    "koeto-ai-poema": "chat",
    otsyavaneto: "filtar",
    "kade-ne-raboti": "k:apartament",
    "otkade-se-zapochva": "protses",
    "lichnite-danni": "spisak",
  },
  "ai-za-klinika-i-kabinet": {
    "kade-iztichat-pacientite": "glas",
    "koeto-ai-poema": "poshta",
    "kade-ne-raboti": "vapros",
    "lichnite-danni": "spisak",
    "otkade-se-zapochva": "protses",
    "kak-da-ne-zvuchi-kato-mashina": "chat",
  },
  "ai-za-onlain-magazin": {
    "kade-se-gubyat-pari": "smetka",
    "nalozhen-platezh": "glas",
    "vaprosi-predi-pokupka": "chat",
    "kolichki-i-povtorni": "poshta",
    "vrashtane-i-reklamacii": "crm",
    "kade-ne-raboti": "vapros",
    "otkade-da-zapochna": "protses",
  },
  "ai-za-salon-i-fitnes": {
    neyavyavaniyata: "smetka",
    zapisvane: "chat",
    napomnyaniya: "poshta",
    "osvobodeni-chasove": "k:barber",
    "redovni-klienti": "k:fitnes",
    "kade-ne-raboti": "vapros",
    "otkade-da-zapochna": "protses",
  },
  "ai-za-schetovoditel-vs-softuer": {
    "dve-razlichni-zadachi": "vapros",
    "kakvo-pravi-programata": "k:schetovodstvo",
    "kade-ai-pecheli": "poshta",
    zastapvaneto: "softuer",
    shemata: "integracii",
    "kade-ne-raboti": "uspeh",
    "kak-da-reshish": "spisak",
  },
  "ai-za-schetovodna-kantora": {
    "kade-otiva-vremeto": "k:dokumenti",
    "koeto-se-avtomatizira": "poshta",
    "mesetsat-po-dati": "protses",
    "koeto-ne-biva": "vapros",
    "danni-i-gdpr": "spisak",
    "otkade-se-zapochva": "integracii",
  },
  "ai-za-stroitelna-firma": {
    "kade-se-gubi-zapitvaneto": "glas",
    "nashite-chisla": "crm",
    "parviyat-otgovor": "chat",
    "oferta-po-tvoite-ceni": "smetka",
    "ogledi-avansi-plashtania": "k:remont",
    "kade-ne-raboti": "vapros",
    "otkade-da-zapochna": "protses",
  },
  "ai-za-transportna-firma": {
    "kade-otivat-chasovete": "poshta",
    "oferti-za-prevoz": "smetka",
    "kade-e-pratkata": "chat",
    "dokumenti-ot-snimka": "k:dokumenti",
    "srokove-i-shofyori": "spisak",
    "kade-ne-raboti": "vapros",
    "otkade-da-zapochna": "protses",
  },
  "ai-za-zastrahovatelen-broker": {
    podnovyavaniyata: "poshta",
    vnoskite: "smetka",
    zapitvaniyata: "sait",
    "kakvo-se-svarzva": "integracii",
    "kade-ne-raboti": "vapros",
    "kakvo-ostava-za-broker": "k:konsult",
  },
  "chatgpt-sam-ili-agencia": {
    "kakvo-mozhesh-sam": "softuer",
    "kade-svarshva": "integracii",
    "smetkata-v-chasove": "smetka",
    "sredniyat-pat": "niva",
  },
  "eu-ai-act-za-malak-biznes": {
    "kakvo-vazhi-sega": "narachnik",
    visokorisk: "filtar",
    "chlen-50": "chat",
    gramotnost: "obuchenie",
    balgaria: "klienti",
    spisak: "spisak",
    "kade-ne-vazhi": "vapros",
  },
  "kak-da-avtomatiziram-biznesa-si": {
    "greshniyat-krai": "vapros",
    "stapka-1": "narachnik",
    "stapka-2": "spisak",
    "stapka-3": "uspeh",
    "kade-ne-raboti": "filtar",
    "sled-parviya": "protses",
  },
  "kakvo-e-ai-agent": {
    "kakvo-e": "agent",
    "ot-kakvo-se-sastoi": "integracii",
    "kak-raboti": "protses",
    "kade-ne-raboti": "vapros",
    granici: "spisak",
  },
  "kolko-struva-ai-avtomatizacia": {
    "ot-kakvo-zavisi": "integracii",
    diapazoni: "softuer",
    "skritite-razhodi": "vapros",
    "koga-se-izplashta": "smetka",
    "ot-praktikata": "uspeh",
    "koga-ne-si-struva": "filtar",
    "kak-da-plashtash-po-malko": "spisak",
  },
  "kolko-struva-chatbot": {
    diapazoni: "smetka",
    "gotova-ili-izrabotena": "sait",
    "ot-kakvo-zavisi": "integracii",
    "skritite-razhodi": "narachnik",
    "kade-ne-raboti": "vapros",
    "kak-se-chete-oferta": "partnyor",
  },
  "n8n-make-ili-agencia": {
    "vaprosat-ne-e-koe-e-po-dobro": "vapros",
    "kakvo-sa-trite": "integracii",
    "istinskata-smetka": "smetka",
    "koga-sam-e-po-evtino": "softuer",
    "koga-agencia-e-po-evtino": "partnyor",
    "kade-ne-raboti": "protses",
    "kak-se-reshava": "spisak",
  },
  "optimizacia-za-ai-tarsachki": {
    "kakvo-se-promeni": "vapros",
    "koi-roboti": "integracii",
    "osemte-neshta": "sadarjanie",
    "primer-prepravka": "filtar",
    "kakvo-ostava-ot-seo": "sait",
    "kak-se-proverqva": "uspeh",
  },
  "propusnati-zapitvania-ot-sayta": {
    "kade-izticha": "sait",
    skorostta: "obratno",
    "sluchayat-ni": "crm",
    proverka: "spisak",
    sistemata: "protses",
    "kade-ne-raboti": "vapros",
    "sledvasht-hod": "k:konsult",
  },
  "propusnatite-obazhdania": {
    "zashto-ne-se-vizhda": "vapros",
    smetkata: "smetka",
    "trite-nachina": "glas",
    "gotovi-saobshtenia": "poshta",
    "kakvo-kazva-agentat": "chat",
    "kakvo-da-napravish-dnes": "spisak",
  },
};

/** За раздел без свой ред: първото съвпадение по думите в заглавието. */
const PO_DUMI: [RegExp, Vizia][] = [
  [/струва|цен[аи]|смет|изплащ|разход|пари|загуб/i, "smetka"],
  [/телефон|обажда|звън|гласов|вдига/i, "glas"],
  [/чат|съобщени|messenger|viber/i, "chat"],
  [/crm|клиентска база/i, "crm"],
  [/сайт|форма|запитван/i, "sait"],
  [/напомн|имейл|писм|подновя/i, "poshta"],
  [/свърз|връзва|интеграц|програма|систем/i, "integracii"],
  [/закон|данни|провер|какво да питаш|списък/i, "spisak"],
  [/откъде|започ|стъпк|как става|как протича|как работи/i, "protses"],
  [/резултат|мер[иия]|числа/i, "uspeh"],
  [/обучени|екип|научи/i, "obuchenie"],
  [/какво е|основи|накратко/i, "narachnik"],
  [/не работи|не върши|няма да|не бива|кога|защо|грешк/i, "vapros"],
];

/** Разделът вече има своя картинка: графика, видео или таблица, която става графика. */
export function imaSvoyaKartinka(s: GuideSection): boolean {
  return s.blocks.some(
    (b) => b.type === "grafika" || b.type === "video" || (b.type === "table" && chislovaKolona(b.head, b.rows) !== null),
  );
}

/** Първият раздел идва след „Накратко“ и съдържанието. Стои ли собствената му картинка
    чак след половин екран текст, сцената при заглавието остава. */
function kasnaKartinka(s: GuideSection): boolean {
  const parva = s.blocks.findIndex((b) => imaSvoyaKartinka({ ...s, blocks: [b] }));
  return s.blocks.slice(0, parva).reduce((n, b) => n + visochina(b), 0) > 700;
}

/** Сцената за всеки раздел на едно ръководство, без повторения и без корицата. */
export function viziiZa(g: Pick<Guide, "slug" | "sections">): Record<string, Vizia | undefined> {
  const svoi = PO_RAZDEL[g.slug] ?? {};
  const zaeti = new Set<Vizia>([`k:${koricaZa(g.slug).kadar}`]);
  for (const s of g.sections) {
    const v = svoi[s.id];
    if (v) zaeti.add(v);
  }
  const out: Record<string, Vizia | undefined> = {};
  for (const s of g.sections) {
    if (imaSvoyaKartinka(s) && !(s === g.sections[0] && s.id in svoi && kasnaKartinka(s))) continue;
    if (s.id in svoi) {
      out[s.id] = svoi[s.id] ?? undefined;
      continue;
    }
    const v = PO_DUMI.find(([re, vid]) => re.test(s.h2) && !zaeti.has(vid))?.[1];
    if (v) zaeti.add(v);
    out[s.id] = v;
  }
  return out;
}
