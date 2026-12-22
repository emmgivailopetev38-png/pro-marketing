/* Всички диорами: описание за екранните четци и мързеливо зареждане.
   Нова диорама = файл в temi/ + ред тук + кадър public/demo-3d/<име>.webp. */
import type { Tema } from "./osnova/dvigatel";

type Red = { alt: string; zaredi: () => Promise<{ default: Tema }> };

export const TEMI = {
  barber: { alt: "3D макет: барбършоп с два бръснарски стола пред огледала, чакалня и екран със записан час", zaredi: () => import("./temi/barber") },
  obuchenie: { alt: "3D макет: обучение по AI в барбършоп, маса с лаптопи и екран с програмата", zaredi: () => import("./temi/obuchenie") },
  fitnes: { alt: "3D макет: фитнес зала с пътеки, силова рамка и вход с карта", zaredi: () => import("./temi/fitnes") },
  transport: { alt: "3D макет: склад с рампи, камиони, мотокар и карта на маршрута", zaredi: () => import("./temi/transport") },
  patronazh: { alt: "3D макет: кухня с порции, микробус за доставка и вратата на получателя", zaredi: () => import("./temi/patronazh") },
  schetovodstvo: { alt: "3D макет: счетоводна кантора, документите излизат от скенера и се подреждат в папки", zaredi: () => import("./temi/schetovodstvo") },
  ohrana: { alt: "3D макет: охраняема сграда с камери, бариера на входа и пулт с екрани", zaredi: () => import("./temi/ohrana") },
  proizvodstvo: { alt: "3D макет: производствена линия с роботи, конвейер и контрол на качеството", zaredi: () => import("./temi/proizvodstvo") },
  reciklirane: { alt: "3D макет: площадка за рециклиране с контейнери, камион на кантара и бали", zaredi: () => import("./temi/reciklirane") },
  recepcia: { alt: "3D макет: хотелска рецепция със звънящ телефон, лоби и AI рецепция", zaredi: () => import("./temi/recepcia") },
  obyavi: { alt: "3D макет: жилищен блок с маркирани апартаменти и обяви по телефона", zaredi: () => import("./temi/obyavi") },
  apartament: { alt: "3D макет: обзаведен апартамент в разрез с хол, кухня, спалня и баня", zaredi: () => import("./temi/apartament") },
  protokol: { alt: "3D макет: проверка на пожароизвестяване с датчици, техник и подписан протокол на таблет", zaredi: () => import("./temi/protokol") },
  studio: { alt: "3D макет: студио за съдържание с камера, осветление и екран с публикации", zaredi: () => import("./temi/studio") },
  video: { alt: "3D макет: снимане на палет със стока и готово видео на екрана", zaredi: () => import("./temi/video") },
  ofis: { alt: "3D макет: подреден офис след почистване и готова публикация на екрана", zaredi: () => import("./temi/ofis") },
  remont: { alt: "3D макет: стая преди и след ремонт, снимана с телефон за публикация", zaredi: () => import("./temi/remont") },
  platforma: { alt: "3D макет: хотел на море и хотел в планината, свързани с карта за настаняване", zaredi: () => import("./temi/platforma") },
  gradina: { alt: "3D макет: градина с езеро, зелена стена и оферта на екрана", zaredi: () => import("./temi/gradina") },
  gosti: { alt: "3D макет: два апартамента до морето и отговор към госта по телефона", zaredi: () => import("./temi/gosti") },
  magazin: { alt: "3D макет: магазин за хранителни добавки с рафтове, каса и екран с каналите", zaredi: () => import("./temi/magazin") },
  shop: { alt: "3D макет: онлайн магазин, маса за опаковане, рафтове със стока и пратки за куриера", zaredi: () => import("./temi/shop") },
  b2b: { alt: "3D макет: фирмен офис с маса за срещи и табло със сделки", zaredi: () => import("./temi/b2b") },
  dokumenti: { alt: "3D макет: архив с рафтове, скенер и документи, които се подреждат сами", zaredi: () => import("./temi/dokumenti") },
  zayavki: { alt: "3D макет: хладилен бус, склад с продукти и звънящ телефон със заявки", zaredi: () => import("./temi/zayavki") },
  advokat: { alt: "3D макет: адвокатска кантора с библиотека, бюро и записана консултация", zaredi: () => import("./temi/advokat") },
  mesarnica: { alt: "3D макет: месарница с хладилна витрина и телефон с поръчка", zaredi: () => import("./temi/mesarnica") },
  stroezh: { alt: "3D макет: сграда в строеж с кран, скеле и график на обекта", zaredi: () => import("./temi/stroezh") },
  kvartal: { alt: "3D макет: жилищна сграда, хотел и къща в един квартал", zaredi: () => import("./temi/kvartal") },
  konsult: { alt: "3D макет: среща с консултант, папка с условия и готов профил на екрана", zaredi: () => import("./temi/konsult") },
  medicina: { alt: "3D макет: лекарски кабинет с кушетка, уреди и картон на екрана", zaredi: () => import("./temi/medicina") },
  salon: { alt: "3D макет: козметично студио с кушетка, продукти и записан час", zaredi: () => import("./temi/salon") },
  mebeli: { alt: "3D макет: мебелно производство с циркуляр, плоскости и готов шкаф", zaredi: () => import("./temi/mebeli") },
  led: { alt: "3D макет: шоурум за осветление с лампи, ленти и поръчка на екрана", zaredi: () => import("./temi/led") },
  elektro: { alt: "3D макет: подстанция, соларни панели и табло с потреблението", zaredi: () => import("./temi/elektro") },
  tabeli: { alt: "3D макет: работилница за рекламни табели със светещи букви", zaredi: () => import("./temi/tabeli") },
  pechat: { alt: "3D макет: печатна машина, листове и готови кутии", zaredi: () => import("./temi/pechat") },
  vik: { alt: "3D макет: баня в разрез с видими тръби и заявка за майстор", zaredi: () => import("./temi/vik") },
  parking: { alt: "3D макет: паркинг с бариера, разпознаване на номера и таксова кабина", zaredi: () => import("./temi/parking") },
  kompyutri: { alt: "3D макет: магазин за компютри и периферия с поръчка на екрана", zaredi: () => import("./temi/kompyutri") },
  zastrahovka: { alt: "3D макет: къща и кола под голям чадър, полица и напомняне за датата", zaredi: () => import("./temi/zastrahovka") },
} satisfies Record<string, Red>;

export type ImeTema = keyof typeof TEMI;
