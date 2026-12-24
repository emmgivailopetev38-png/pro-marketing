/** Измислени данни за проба на образците: тестовете и печатът за четене. Никога истински клиент. */
import { nachalniDanni } from "../podgotovka-rules";
import { vyarno } from "../sglobi-rules";
import type { Kontekst } from "../podgotovka-rules";
import type { Danni, DogovorDanni, KlientVid, Obrazec, Pole, Stoinost } from "../tipove";

export const PRIMEREN_KONTEKST: Kontekst = {
  nomer: "Д-2026-000",
  data: "2026-12-24",
  targovec: "Петър Примеров",
  adres: "https://promarketing.pw/dogovor/primerenprimerenprimeren",
};

const IME: Record<KlientVid, string> = {
  targovec: "„Примерна фирма“ ООД",
  et: "ЕТ „Пример – Иван Примеров“",
  svobodna_profesia: "Иван Петров Примеров",
  fizichesko_lice: "Мария Иванова Примерова",
  firma_es: "Beispiel GmbH",
  npo: "Сдружение „Пример“",
  byudzhetna: "Община Примерово",
  firma_izvan_es: "Example Ltd",
};

const PO_KLYUCH: Danni = {
  klient_eik: "123456786",
  klient_profesia: "архитект",
  klient_darzhava: "Германия",
  klient_reg_nomer: "HRB 00000",
  klient_adres: "гр. Примерово 1000, ул. „Първа“ № 1",
  klient_predstavlyavasht: "Иван Петров Примеров",
  cena_neto: 2500,
  cena_agent: 300,
  cena_marketing: 1800,
  cena_vnedryavane: 2500,
  usluga_poddrazhka: true,
  usluga_marketing: true,
  sreden_etap: "предаване на работна версия",
  garancia: "nyama",
  plateno_predi_data: "2026-12-21",
  ime_sistema: "Система за заявки и график на екипа",
  grafik: "вторник и четвъртък, 10:00 ч.",
  broi_obuchaemi: 8,
  softuer_plan: "основен план, 8 профила",
  mk_publikacii: 12,
  mk_videa: 4,
  mk_kampanii: 2,
};

/** Редовете за списък, който образецът оставя празен. */
const REDOVE = [
  { kakvo: "Форма за заявки", opisanie: "1 брой, на сайта на клиента" },
  { kakvo: "Табло с графика", opisanie: "1 брой, до 5 потребители" },
];

function stoinost(p: Pole): Stoinost {
  switch (p.tip) {
    case "chislo":
    case "pari":
      return p.min ?? 1;
    case "data":
      return "2027-01-11";
    case "imeil":
      return "klient@example.com";
    case "telefon":
      return "0888 000 000";
    case "izbor":
      return p.izbor![0].v;
    case "da_ne":
      return false;
    default:
      return `[${p.etiket}]`;
  }
}

/** Пълни всички задължителни полета; `promeni` ги надписва. */
export function primerDanni(o: Obrazec, klient: KlientVid, promeni: Danni = {}): DogovorDanni {
  const n = nachalniDanni(o, klient);
  const d: Danni = { ...n.poleta };
  for (const p of o.poleta) if (Object.hasOwn(PO_KLYUCH, p.klyuch)) d[p.klyuch] = PO_KLYUCH[p.klyuch];
  d.klient_ime = IME[klient];
  if (klient === "firma_es") Object.assign(d, { klient_dds_nomer: "DE000000000", vies_proveren: true, vies_data: "2026-12-23" });
  if (klient === "firma_izvan_es" && o.poleta.some((p) => p.klyuch === "shema_plashtane")) d.shema_plashtane = "predvaritelno";
  Object.assign(d, promeni);
  // две минавания: поле може да се появи заради стойност, сложена в първото
  for (let i = 0; i < 2; i++)
    for (const p of o.poleta) {
      const iska = typeof p.zadalzhitelno === "object" ? vyarno(p.zadalzhitelno, d) : p.zadalzhitelno;
      if (iska && vyarno(p.ako, d) && (d[p.klyuch] === undefined || d[p.klyuch] === null)) d[p.klyuch] = stoinost(p);
    }
  for (const p of o.poleta) if (!vyarno(p.ako, d)) delete d[p.klyuch];
  const spisaci = { ...n.spisaci };
  for (const s of o.spisaci)
    if (!spisaci[s.klyuch]?.length)
      spisaci[s.klyuch] = REDOVE.map((r) => ({ ...r, opisanie: s.klyuch === "kriterii" ? "" : r.opisanie }));
  return { poleta: d, spisaci };
}
