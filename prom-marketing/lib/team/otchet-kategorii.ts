/**
 * „Отчет EOD“ — категориите на възраженията и трудностите от таблицата на Рей
 * („EOD Tracker“, лист „Settings“, 11.12.2026). Ключовите думи са ДОСЛОВНО от листа:
 * разделени с `|`, без значение главни/малки, търси се „съдържа“. Един коментар се брои
 * веднъж във всяка категория, чиято дума съдържа; без съвпадение → „Некатегоризирани“.
 *
 * Сменя ли Рей думите в своя лист — сменят се само тук.
 */

export interface OtchetKategoria {
  key: string;
  /** заглавието на български */
  label: string;
  /** името в листа на Рей — за сверяване */
  rey: string;
  /** ключовите думи, дословно, с `|` */
  dumi: string;
}

export const NEKATEGORIZIRANI = { key: "nekategorizirani", label: "Некатегоризирани" } as const;

/** Възражения (Objections) — за сетъри и клоузъри. */
export const KATEGORII_VAZRAZHENIA: readonly OtchetKategoria[] = [
  {
    key: "pari",
    label: "Пари или цена",
    rey: "Money or price",
    dumi: "money|financ|afford|expens|price|pricing|cost|budget|cash|пари|финанс|цена|скъп|заплата|бюджет|евро|лева",
  },
  {
    key: "momentat",
    label: "Моментът не е сега / зает",
    rey: "Timing or too busy",
    dumi: "timing|not now|bad time|right time|too busy|no time|later|нямам време|не е моментът|не е момента|в момента не|зает|не сега|по-късно",
  },
  {
    key: "pomislya",
    label: "Ще помисля / сравнява",
    rey: "Needs to think or compare options",
    dumi: "think|diligence|dilligence|look around|compare|shop around|other options|помисл|огледам|сравн|други варианти|ще се чуем",
  },
  {
    key: "partnyor",
    label: "Решава партньорът или семейството",
    rey: "Spouse, partner or family decides",
    dumi: "wife|husband|spouse|partner|talk to|ask my|мъжа ми|мъж ми|жена ми|съпруг|партньор|семейство|роднин",
  },
  {
    key: "neresheno",
    label: "Не решава на място / объркан",
    rey: "Cannot decide on the spot or feels confused",
    dumi: "on the spot|decision|decide|confus|not sure|unsure|реша|решение|объркан|не съм сигур",
  },
  {
    key: "doverie",
    label: "Доверие / страх от измама",
    rey: "Trust or scam concerns",
    dumi: "scam|измам|legit|trust|fake|suspicious|довери|подозр|why me|why are you|защо ми пишеш|кой си|proof|доказател",
  },
  {
    key: "veche_ima",
    label: "Вече има ментор или решение",
    rey: "Already has a coach or solution",
    dumi: "already have|have a coach|my coach|треньор|коуч|ментор|вече имам|имам вече",
  },
  {
    key: "losh_opit",
    label: "Лош опит / страх да се обвърже",
    rey: "Bad past experience or afraid to commit",
    dumi: "bad exp|previous|burn|commit|лош опит|предишен|изгорих|обвърз",
  },
  {
    key: "garancia",
    label: "Гаранция или връщане на парите",
    rey: "Refund or guarantee",
    dumi: "refund|guarantee|money back|chargeback|гаранци|връщане|възстанов",
  },
  {
    key: "ne_se_interesuva",
    label: "Не се интересува / няма нужда",
    rey: "Not interested or no need",
    dumi: "not interested|no need|dont need|don't need|не ме интересува|не ми трябва|не съм заинтересуван|няма нужда",
  },
  {
    key: "lichni_danni",
    label: "Не иска да казва доходи или лични неща",
    rey: "Does not want to share income or personal details",
    dumi: "колко пари|изкарвам|how much do you|income|personal question|непрофесионал|unprofessional|private",
  },
];

/** Трудности (Struggles / help needed) — за сетъри и клоузъри. */
export const KATEGORII_TRUDNOSTI: readonly OtchetKategoria[] = [
  {
    key: "orientacia",
    label: "Ориентиране / неясни приоритети",
    rey: "Getting oriented or unclear priorities",
    dumi: "ориент|приоритет|onboard|unclear|not sure what|не знам как|нямаше хота|learning",
  },
  {
    key: "liidove",
    label: "Малко лийдове / списъкът свърши",
    rey: "Not enough leads or list finished",
    dumi: "lead|лийд|списък|ran out|няма с кого|приключих|exhaust|no one to",
  },
  {
    key: "vazrazhenia",
    label: "Възражения / трябва помощ",
    rey: "Handling objections or needs help",
    dumi: "objection|възражен|свързах с|нужда от помощ|rebut|не знаех какво|need help|asked for help",
  },
  {
    key: "frame",
    label: "Контрол на разговора",
    rey: "Frame control or keeping the prospect on track",
    dumi: "frame|comply|complying|control|through to the prospect|off topic|coping|не слуша|разсейва|goes off",
  },
  {
    key: "follow_up",
    label: "Follow-up / не отговарят",
    rey: "Follow ups or no replies",
    dumi: "follow|фоллоу|проследяв|no show|no-show|ghost|не отговарят|no repl|без отговор",
  },
  {
    key: "motivacia",
    label: "Мотивация / енергия",
    rey: "Motivation or energy",
    dumi: "motiv|energy|tired|burn|умор|мотивац|енерг|увереност|confiden|стрес",
  },
  {
    key: "tehnika",
    label: "Технически проблеми / инструменти",
    rey: "Tools or technical problems",
    dumi: "tech|zoom|crm|link|акаунт|account|блокир|banned|не работи|bug|технически",
  },
  {
    key: "zatvaryane",
    label: "Затваряне / представяне на цената",
    rey: "Closing or price presentation",
    dumi: "clos|price|pricing|payment|закрива|плащане|цената|презентация",
  },
];
