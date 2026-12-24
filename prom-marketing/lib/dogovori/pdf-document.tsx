/**
 * PDF-ът на договора (24.12.2026): договорът, празната бланка и „Удостоверителен лист“.
 * Рисува същия GotovDogovor като страницата. Шрифтът е нов за всеки документ (svezhShrift):
 * с общ шрифт от втория PDF нататък изчезват букви.
 * Брандът (лентата, знакът, цветовете) е само вид: не влиза в каноничния текст и в хеша.
 * lineHeight винаги стои до fontSize в един стил, иначе редовете се раздалечават двойно.
 */
import { Defs, Document, LinearGradient, Page, Path, Rect, Stop, StyleSheet, Svg, Text, View, renderToBuffer } from "@react-pdf/renderer";
import type { Style } from "@react-pdf/types";
import { svezhShrift } from "@/lib/pdf/protokol-document";
import { dataBg, denSofia } from "./dati-rules";
import { FIRMA } from "./firma";
import { obrazec } from "./obrazci";
import { chuzhdZnak } from "./schema";
import { PRAZNO } from "./sglobi-rules";
import type { DogovorVid, GotovBlok, GotovDogovor, Kolona, PrietoSaglasie } from "./tipove";

export interface PodpisDanni {
  ime: string;
  dlazhnost: string | null;
  /** на кой адрес е пратен кодът */
  imeil: string;
  ip: string | null;
  ua: string | null;
  /** ISO, UTC */
  izpraten_at: string | null;
  otvoren_at: string | null;
  otvoren_ip: string | null;
  otvoren_ua: string | null;
  kod_izpraten_at: string | null;
  /** откъде е поискан кодът, номерът му при нас и на писмото при доставчика */
  kod_ip: string | null;
  kod_id: string | null;
  pismo_id: string | null;
  /** съгласието по чл. 13, ал. 4 ЗЕДЕУУ, дадено преди кода */
  saglasie_at: string | null;
  saglasie_ip: string | null;
  /** в какво качество е подписал човекът */
  kachestvo: string | null;
  /** проверката на търговеца в Търговския регистър или БУЛСТАТ */
  registar: { data: string; ime: string; proveril: string } | null;
  podpisan_at: string;
  saglasia: PrietoSaglasie[];
  /** одобрението на образеца от управителя */
  odobren_at: string | null;
  /** номерът на партидата, с която е одобрен */
  odobrenie: string | null;
  /** какво системата е отбелязала за този подпис */
  signali: string[];
}

export interface PdfKontekst {
  nomer: string | null;
  /** SHA-256 на каноничния текст; null в бланка и чернова */
  sha: string | null;
  klient: string | null;
  /** търговецът, чрез когото подписваме; null = самият управител */
  prez: string | null;
  podpis: PodpisDanni | null;
  blanka?: boolean;
  /** кой подписва за клиента и длъжността му: ред под името на фирмата в графата за подпис на ръка */
  predstavlyavasht?: string | null;
  /** представляват само заедно: всеки има своя линия за подпис */
  zaedno?: string[];
  /** надпис най-горе, например „ЧЕРНОВА“ */
  nadpis?: string;
}

const INK = "#0b1220";
const TYURKOAZ = "#0e7490";
const VTORICHEN = "#475569";
const SIVO = "#64748b";
const LINIA = "#cbd5e1";
const FON = "#ecfeff";
const PREDUPREZHDENIE = "#b45309";
/** Видът на договора за шапката: разпечатаните страници да се различават. */
const KRATKO: Record<DogovorVid, string> = {
  ai_instalacia: "AI инсталация и автоматизации",
  sistema: "Система по поръчка",
  mesechni: "Месечни услуги",
  akademia_fl: "Обучение в Академията",
  obuchenie_firma: "Обучение на фирма",
};
/** Полето отляво и отдясно; широчината на А4 в пунктове. */
const POLE = 44;
const A4 = 595.28;

/**
 * Всичко, което стои направо в страницата, не се свива: иначе редовете се застъпват.
 * Не 0: библиотеката прави „flexShrink: 0“ на 1 (value || 1).
 */
const NE_SE_SVIVA = 0.0001;

const s = StyleSheet.create({
  page: { fontSize: 10, color: INK, paddingTop: 50, paddingHorizontal: POLE, paddingBottom: 58 },
  lenta: { position: "absolute", top: 0, left: 0, width: A4, height: 5 },
  shapka: { position: "absolute", top: 18, left: POLE, right: POLE, height: 18, flexDirection: "row", alignItems: "center" },
  malkaMarka: { fontSize: 9.5, fontWeight: 700 },
  byalo: { position: "absolute", top: 8, left: 0, width: A4, height: 34, backgroundColor: "#ffffff" },
  parvaShapka: { flexShrink: NE_SE_SVIVA, height: 30, marginTop: -22, marginBottom: 20, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  marka: { flexDirection: "row", alignItems: "center" },
  vdyasno: { fontSize: 8, color: SIVO, textAlign: "right" },
  dolu: { position: "absolute", bottom: 22, left: POLE, right: POLE, borderTopWidth: 0.7, borderColor: LINIA, paddingTop: 5 },
  doluRed: { flexDirection: "row", justifyContent: "space-between" },
  doluTekst: { fontSize: 8, color: SIVO },
  doluMalko: { fontSize: 6.5, color: SIVO, marginTop: 2 },
  nadpis: { flexShrink: NE_SE_SVIVA, fontSize: 9, fontWeight: 700, color: PREDUPREZHDENIE, marginBottom: 6 },
  zaglavie: { flexShrink: NE_SE_SVIVA, fontSize: 19, lineHeight: 1.2, fontWeight: 700, marginBottom: 5 },
  podzaglavie: { flexShrink: NE_SE_SVIVA, fontSize: 10, lineHeight: 1.4, fontWeight: 700, color: TYURKOAZ, marginBottom: 12 },
  h1: { flexShrink: NE_SE_SVIVA, fontSize: 13, lineHeight: 1.3, fontWeight: 700, color: TYURKOAZ, borderBottomWidth: 0.8, borderColor: "#a5f3fc", paddingBottom: 3, marginTop: 14, marginBottom: 7 },
  h2: { flexShrink: NE_SE_SVIVA, fontSize: 10.5, lineHeight: 1.35, fontWeight: 700, marginTop: 8, marginBottom: 3 },
  chlen: { flexShrink: NE_SE_SVIVA, fontSize: 10.5, lineHeight: 1.35, fontWeight: 700, marginTop: 10, marginBottom: 2 },
  p: { flexShrink: NE_SE_SVIVA, fontSize: 10, lineHeight: 1.42, marginBottom: 4 },
  tochka: { flexDirection: "row", flexShrink: NE_SE_SVIVA, paddingLeft: 14, marginBottom: 0.6 },
  tochkaNomer: { width: 18, fontSize: 10, lineHeight: 1.42 },
  tochkaTekst: { flex: 1, fontSize: 10, lineHeight: 1.42 },
  red: { flexDirection: "row", flexShrink: NE_SE_SVIVA, borderLeftWidth: 0.7, borderColor: LINIA },
  kletka: { borderRightWidth: 0.7, borderBottomWidth: 0.7, borderColor: LINIA, paddingVertical: 1.8, paddingHorizontal: 5 },
  kletkaTekst: { fontSize: 8.8, lineHeight: 1.35 },
  podpisi: { flexDirection: "row", flexShrink: NE_SE_SVIVA, marginTop: 16, borderWidth: 0.7, borderColor: LINIA },
  strana: { flex: 1, padding: 8 },
  stranaZaglavie: { fontSize: 9, lineHeight: 1.4, fontWeight: 700, color: TYURKOAZ, backgroundColor: FON, marginTop: -8, marginHorizontal: -8, marginBottom: 6, paddingVertical: 4, paddingHorizontal: 8, borderBottomWidth: 0.7, borderColor: LINIA },
  stranaIme: { fontSize: 9, lineHeight: 1.4 },
  podpisLinia: { height: 34, borderBottomWidth: 0.8, borderColor: INK, marginBottom: 3 },
  malko: { flexShrink: NE_SE_SVIVA, fontSize: 7.8, lineHeight: 1.45, color: SIVO },
  otmetka: { flexDirection: "row", flexShrink: NE_SE_SVIVA, marginBottom: 4 },
  kutia: { width: 9, height: 9, borderWidth: 0.8, borderColor: INK, marginTop: 2.5, marginRight: 7 },
  otmetkaTekst: { flex: 1, fontSize: 9, lineHeight: 1.45 },
  danni: { flexDirection: "row", flexShrink: NE_SE_SVIVA, borderBottomWidth: 0.5, borderColor: LINIA, paddingVertical: 3.5 },
  danniEtiket: { width: 158, paddingRight: 10, fontSize: 8.8, lineHeight: 1.4, fontWeight: 700, color: VTORICHEN },
  danniTekst: { fontSize: 8.8, lineHeight: 1.4 },
});

/** Без пренасяне на думи: английските правила режат кирилицата грешно. */
const cyalo = (d: string) => [d];
/** Браузърът и IP-то идват отвън: знак, който шрифтът няма, става „?“. */
const bezChuzhdi = (x: string) => [...x].map((c) => (c === "\n" || chuzhdZnak(c) ? "?" : c)).join("");

const sofia = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Sofia", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
/** „24.12.2026 г., 15:04:05 ч. (София) · 2026-12-24 13:04:05 UTC“ */
export function vremeZaList(iso: string | null): string {
  if (!iso) return "няма запис";
  const d = new Date(iso);
  return `${dataBg(denSofia(d))}, ${sofia.format(d)} ч. (София) · ${d.toISOString().slice(0, 19).replace("T", " ")} UTC`;
}

/** Всеки ред е отделен Text: знакът за нов ред го няма в шрифта. */
function Redove({ redove, stil }: { redove: (string | null)[]; stil: Style }) {
  return redove
    .filter((x) => x)
    .map((x, i) => (
      <Text key={i} style={stil} hyphenationCallback={cyalo}>
        {x}
      </Text>
    ));
}

function Kutia({ slozhena }: { slozhena: boolean }) {
  return (
    <View style={s.kutia}>
      {slozhena ? (
        <Svg width={7.4} height={7.4} viewBox="0 0 11 10">
          <Path d="M1.2 5.3 L4.3 8.5 L10.2 1.1" stroke={INK} strokeWidth={1.8} fill="none" />
        </Svg>
      ) : null}
    </View>
  );
}

/** Знакът: същият вектор като components/landing/PmMark.tsx, с изрязана стрелка вместо маска. */
function Znak({ h }: { h: number }) {
  const stopove = [<Stop key="a" offset="0%" stopColor="#22d3ee" />, <Stop key="b" offset="100%" stopColor="#a855f7" />];
  return (
    <Svg width={(h * 510) / 566} height={h} viewBox="273 226 510 566">
      <Defs>
        <LinearGradient id="pm-a" x1="0" y1="1" x2="1" y2="0">
          {stopove}
        </LinearGradient>
      </Defs>
      <Rect x={288} y={236} width={132} height={546} rx={26} ry={26} fill="url('#pm-a')" />
      <Path fillRule="evenodd" d="M420 236 H598 a178 178 0 0 1 0 356 H420 z M526 530 V406 h-58 l96 -122 96 122 h-58 v124 z" fill="url('#pm-a')" />
      <Rect x={640} y={668} width={34} height={112} rx={17} ry={17} fill="#22d3ee" />
      <Rect x={692} y={614} width={34} height={166} rx={17} ry={17} fill="#8b5cf6" />
      <Rect x={744} y={544} width={34} height={236} rx={17} ry={17} fill="#ec4899" />
    </Svg>
  );
}

function Marka({ h, nadpis }: { h: number; nadpis: number }) {
  return (
    <View style={s.marka}>
      <Znak h={h} />
      <Text style={{ fontSize: nadpis, fontWeight: 700, marginLeft: h / 4 }}>
        Pro<Text style={{ color: TYURKOAZ }}>Marketing</Text>
      </Text>
    </View>
  );
}

/** Лентата най-горе на всяка страница. */
function Lenta() {
  return (
    <View style={s.lenta} fixed>
      <Svg width={A4} height={5} viewBox="0 0 100 5" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="pm-l" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0%" stopColor="#22d3ee" />
            <Stop offset="50%" stopColor="#8b5cf6" />
            <Stop offset="100%" stopColor="#ec4899" />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={100} height={5} fill="url('#pm-l')" />
      </Svg>
    </View>
  );
}

/** Редът за подпис на ръка в протоколите. */
const VISOCHINA_PODPIS = 28;
const zaPodpis = (r: string[]) => r.some((x) => /^Подпис:/.test(x));

/** Колко реда заема текстът, с малко в повече: служи само да се прецени дали блокът ще се събере на страницата. */
const broiRedove = (tekst: string, shirina: number, shrift: number) => Math.max(1, Math.ceil((tekst.length * shrift * 0.56) / shirina));

/**
 * Колко място трябва след заглавния ред: малка таблица (вноски, графи за подпис) стои цяла на една страница;
 * при дълга заглавният ред не остава сам долу, а последният ред не отива сам на нова страница.
 */
function visochiniTablica(koloni: Kolona[], redove: string[][]): { red: (n: number) => number; sledZaglavnia: number } {
  const obshto = koloni.reduce((x, k) => x + k.dyal, 0);
  const shirina = A4 - 2 * POLE;
  const visochina = (r: string[]) => zaPodpis(r) ? VISOCHINA_PODPIS : 8 + 12.4 * Math.max(...koloni.map((k, i) => broiRedove(r[i] ?? "", (k.dyal / obshto) * shirina - 11, 8.8)));
  const red = (n: number) => (n >= 0 && n === redove.length - 2 ? visochina(redove[n + 1]) : 0);
  const vsichko = redove.reduce((x, r) => x + visochina(r), 0);
  return { red, sledZaglavnia: redove.length <= 5 && vsichko <= 160 ? vsichko : redove.length ? visochina(redove[0]) + red(0) : 0 };
}

/** Мястото, което трябва под заглавие или под изречението преди таблица: не остават сами в края на страницата. */
const myastoPod = (sledvasht: GotovBlok | undefined) =>
  sledvasht?.vid === "chlen" ? 125 : sledvasht?.vid === "tablica" ? Math.max(82, 26 + visochiniTablica(sledvasht.koloni, sledvasht.redove).sledZaglavnia) : 82;

/** Редовете стоят направо в страницата, както при подписите. */
function Tablica({ koloni, redove, nova }: { koloni: Kolona[]; redove: string[][]; nova: boolean }) {
  const obshto = koloni.reduce((x, k) => x + k.dyal, 0);
  const v = visochiniTablica(koloni, redove);
  const kletka = (k: Kolona, tekst: string, i: number, debel = false) => (
    <View key={i} style={[s.kletka, { width: `${(k.dyal / obshto) * 100}%` }]}>
      <Text style={[s.kletkaTekst, { textAlign: k.dyasno ? "right" : "left", fontWeight: debel ? 700 : 400, color: debel ? TYURKOAZ : INK }]} hyphenationCallback={cyalo}>
        {tekst || " "}
      </Text>
    </View>
  );
  return (
    <>
      <View style={[s.red, { marginTop: 4, borderTopWidth: 0.7, backgroundColor: FON }]} wrap={false} break={nova} minPresenceAhead={v.sledZaglavnia}>
        {koloni.map((k, i) => kletka(k, k.tekst, i, true))}
      </View>
      {redove.map((r, n) => (
        <View key={n} style={[s.red, zaPodpis(r) ? { minHeight: VISOCHINA_PODPIS } : {}, n === redove.length - 1 ? { marginBottom: 5 } : {}]} wrap={false} minPresenceAhead={v.red(n)}>
          {koloni.map((k, i) => kletka(k, r[i] ?? "", i))}
        </View>
      ))}
    </>
  );
}

/**
 * Редовете стоят направо в страницата (Fragment): сложени в общ View, накрая на страницата
 * се свиват и се застъпват.
 */
const VISOCHINA_PODPISI = 135;
/** Още една линия с името под нея, при „само заедно“ и в бланката. */
const VISOCHINA_OSHTE = 56;
const oshtePodpisi = (g: GotovDogovor, k: PdfKontekst) => (k.podpis || g.vid === "akademia_fl" ? 0 : k.blanka ? 1 : (k.zaedno?.length ?? 0));
/** Изявленията, които на хартия се отмятат на ръка; при Академията съгласията по избор си имат приложение с графа за подпис. */
const naHartia = (g: GotovDogovor, k: PdfKontekst) => (k.podpis ? [] : g.saglasia.filter((x) => x.klyuch !== "elektronna_forma" && (g.vid !== "akademia_fl" || x.zadalzhitelno)));
/** Изявленията и графите за подпис вървят заедно, с последната алинея: подпис на празна страница не личи към какво е. */
const visochinaPodpisi = (g: GotovDogovor, k: PdfKontekst) => naHartia(g, k).reduce((x, y) => x + 4 + 13.1 * broiRedove(y.tekst, A4 - 2 * POLE - 16, 9), VISOCHINA_PODPISI + VISOCHINA_OSHTE * oshtePodpisi(g, k));

function Podpisi({ g, k, nova }: { g: GotovDogovor; k: PdfKontekst; nova: boolean }) {
  const izyavlenia = naHartia(g, k);
  const p = k.podpis;
  const otmetki = izyavlenia.length > 0;
  const zaedno = p || k.blanka || g.vid === "akademia_fl" ? [] : (k.zaedno ?? []);
  const zaKlienta = p || zaedno.length || g.vid === "akademia_fl" ? null : k.blanka ? `представлявано от ${PRAZNO}` : (k.predstavlyavasht ?? null);
  return (
    <>
      {/* на хартия отметките се слагат на ръка, преди подписа */}
      {otmetki ? (
        <Text style={[s.h2, { marginTop: 16 }]} break={nova} minPresenceAhead={visochinaPodpisi(g, k)}>
          Изявления на клиента (отбелязват се на ръка)
        </Text>
      ) : null}
      {otmetki
        ? izyavlenia.map((x) => (
            <View key={x.klyuch} style={s.otmetka} wrap={false}>
              <Kutia slozhena={false} />
              <Text style={s.otmetkaTekst} hyphenationCallback={cyalo}>
                {x.tekst}
                {x.zadalzhitelno ? "" : " (по желание)"}
              </Text>
            </View>
          ))
        : null}
      <View style={s.podpisi} wrap={false} break={nova && !otmetki}>
        <View style={s.strana}>
          <Text style={s.stranaZaglavie}>За Изпълнителя</Text>
          {p ? null : <View style={s.podpisLinia} />}
          <Redove stil={s.stranaIme} redove={[FIRMA.ime, k.blanka ? `чрез ${PRAZNO}` : k.prez ? `чрез ${k.prez}, упълномощен представител` : `${FIRMA.upravitel}, управител`]} />
          {p ? <Text style={s.malko}>Подписано електронно чрез личния профил в системата на {vremeZaList(p.izpraten_at)}</Text> : null}
        </View>
        <View style={[s.strana, { borderLeftWidth: 0.7, borderColor: LINIA }]}>
          <Text style={s.stranaZaglavie}>{g.vid === "akademia_fl" ? "Участник" : "За Възложителя"}</Text>
          {p || zaedno.length ? null : <View style={s.podpisLinia} />}
          <Redove stil={s.stranaIme} redove={[k.klient && k.klient === p?.ime ? null : k.klient || PRAZNO, p ? `${p.ime}${p.dlazhnost ? `, ${p.dlazhnost}` : ""}` : null, zaKlienta]} />
          {k.blanka && g.vid !== "akademia_fl" ? (
            <>
              <View style={s.podpisLinia} />
              <Redove stil={s.stranaIme} redove={[PRAZNO, "(втори управител, ако представляват заедно)"]} />
            </>
          ) : null}
          {zaedno.map((ime) => (
            <View key={ime}>
              <View style={s.podpisLinia} />
              <Redove stil={s.stranaIme} redove={[ime]} />
            </View>
          ))}
          {zaedno.length ? (
            <Text style={[s.malko, { marginTop: 5 }]} hyphenationCallback={cyalo}>
              Договорът е сключен, когато го подпишат всички посочени представляващи.
            </Text>
          ) : null}
          {p ? <Text style={s.malko}>Подписано електронно с еднократен код на {vremeZaList(p.podpisan_at)}</Text> : null}
        </View>
      </View>
    </>
  );
}

function Blokche({ b, g, k, nova, sledvasht }: { b: Exclude<GotovBlok, { vid: "nova_stranica" }>; g: GotovDogovor; k: PdfKontekst; nova: boolean; sledvasht: GotovBlok | undefined }) {
  switch (b.vid) {
    case "zaglavie":
      return (
        <Text style={[b.nivo === 1 ? s.h1 : s.h2, nova ? { marginTop: 0 } : {}]} break={nova} minPresenceAhead={myastoPod(sledvasht)} hyphenationCallback={cyalo}>
          {b.tekst}
        </Text>
      );
    case "chlen":
      return (
        <Text style={s.chlen} break={nova} minPresenceAhead={82} hyphenationCallback={cyalo}>
          {`Чл. ${b.nomer}. ${b.zaglavie}`}
        </Text>
      );
    case "abzac":
    case "alineya":
      return (
        <Text style={[s.p, b.vid === "abzac" && b.debel ? { fontWeight: 700 } : {}]} break={nova} orphans={2} widows={2} minPresenceAhead={sledvasht?.vid === "podpisi" ? visochinaPodpisi(g, k) + (k.podpis ? 0 : 34) : sledvasht?.vid === "tablica" ? myastoPod(sledvasht) : b.tekst.endsWith(":") ? 34 : 0} hyphenationCallback={cyalo}>
          {b.vid === "alineya" && b.nomer ? `${b.nomer} ${b.tekst}` : b.tekst}
        </Text>
      );
    case "tochka":
      return (
        <View style={s.tochka} break={nova} wrap={b.tekst.length > 700}>
          <Text style={s.tochkaNomer}>{b.nomer}</Text>
          <Text style={s.tochkaTekst} orphans={2} widows={2} hyphenationCallback={cyalo}>
            {b.tekst}
          </Text>
        </View>
      );
    case "tablica":
      return <Tablica koloni={b.koloni} redove={b.redove} nova={nova} />;
    case "podpisi":
      return <Podpisi g={g} k={k} nova={nova} />;
  }
}

/** Без „render“ в листа: ред, който порасва след оформянето, свива целия документ. Броят на страниците е долу на всяка. */
function List({ g, k, p }: { g: GotovDogovor; k: PdfKontekst; p: PodpisDanni }) {
  const ot = (ip: string | null, ua?: string | null) => [ip ? `IP ${bezChuzhdi(ip)}` : "", ua ? `браузър ${bezChuzhdi(ua.slice(0, 400))}` : ""].filter(Boolean).join(", ") || null;
  const redove: [string, (string | null)[]][] = [
    ["Договор", [`№ ${k.nomer ?? ""}, ${g.zaglavie}`]],
    ["Вид на подписа", ["електронен подпис по чл. 13, ал. 1 от ЗЕДЕУУ, който по уговорка между страните (членът „Сключване и електронен подпис“, ал. 2 от договора, и съгласието на страницата за подписване) има силата на саморъчен подпис"]],
    ["Образец", [`${g.vid}, версия ${g.versia}`]],
    ["Образецът е утвърден", [`от управителя ${FIRMA.upravitel} на ${vremeZaList(p.odobren_at)}`]],
    ["Подписал за Изпълнителя", [k.prez ? `${k.prez}, упълномощен представител на ${FIRMA.ime}` : `${FIRMA.upravitel}, управител на ${FIRMA.ime}`]],
    ["Основание за подписа на Изпълнителя", [k.prez ? `упълномощаване от управителя от ${vremeZaList(p.odobren_at)}` : "управителят подписва лично", p.odobrenie ? `одобрение № ${p.odobrenie}` : null]],
    ...(p.registar ? [["Проверка в регистъра", [`${dataBg(p.registar.data)}, представлява се поотделно от ${p.registar.ime}, проверил ${p.registar.proveril}`]] as [string, (string | null)[]]] : []),
    ["Изпратен за подпис", [vremeZaList(p.izpraten_at)]],
    ["Отворен от клиента", [vremeZaList(p.otvoren_at), ot(p.otvoren_ip, p.otvoren_ua)]],
    ["Съгласие за електронна форма и за силата на подписа (чл. 13, ал. 4 от ЗЕДЕУУ)", [`дадено на ${vremeZaList(p.saglasie_at)}`, ot(p.saglasie_ip), "преди изпращането на кода"]],
    ["Код поискан", [vremeZaList(p.kod_izpraten_at), ot(p.kod_ip), p.kod_id ? `код № ${p.kod_id}` : null]],
    ["Кодът е изпратен", [`на ${p.imeil}`, p.pismo_id ? `писмо № ${bezChuzhdi(p.pismo_id)}` : null]],
    ["Подписал за клиента", [`${p.ime}${p.dlazhnost ? `, ${p.dlazhnost}` : ""}`, k.klient !== p.ime ? k.klient : null]],
    ["Подписал в качеството на", [p.kachestvo ?? "няма запис"]],
    ["Подписан", [vremeZaList(p.podpisan_at)]],
    ["IP адрес", [bezChuzhdi(p.ip ?? "няма запис")]],
    ["Браузър", [bezChuzhdi((p.ua ?? "няма запис").slice(0, 400))]],
    ["SHA-256 на текста", k.sha ? [k.sha.slice(0, 32), k.sha.slice(32)] : ["няма запис"]],
    ["Проверка", ["Текстът, върху който е изчислен отпечатъкът SHA-256, се изтегля от страницата на договора и отпечатъкът може да се сравни от всеки."]],
    ["Копие", ["Изпраща се по имейл на двете страни веднага след подписа."]],
    ...(p.signali.length ? [["Отбелязано от системата", p.signali.map(bezChuzhdi)] as [string, (string | null)[]]] : []),
  ];
  const otmetki = p.saglasia.map((x) => (
    <View key={x.klyuch} style={s.otmetka} wrap={false}>
      <Kutia slozhena={x.prieto} />
      <Text style={s.otmetkaTekst} hyphenationCallback={cyalo}>
        {x.tekst}
        {x.prieto ? "" : " (не е отбелязана)"}
      </Text>
    </View>
  ));
  return (
    <View break>
      <Text style={[s.h1, { marginTop: 0 }]}>Удостоверителен лист</Text>
      <Text style={[s.p, { marginBottom: 8 }]}>за електронното подписване на договора</Text>
      {redove.map(([e, t]) => (
        <View key={e} style={s.danni} wrap={false}>
          <Text style={s.danniEtiket}>{e}</Text>
          <View style={{ flex: 1 }}>
            <Redove stil={s.danniTekst} redove={t} />
          </View>
        </View>
      ))}
      {/* заглавието стои с първата отметка: minPresenceAhead не го задържа */}
      <View style={{ flexShrink: NE_SE_SVIVA }} wrap={false}>
        <Text style={[s.h2, { marginTop: 12 }]}>Отметките на клиента преди подписа</Text>
        {otmetki.slice(0, 1)}
      </View>
      {otmetki.slice(1)}
      <Text style={[s.malko, { marginTop: 8 }]} hyphenationCallback={cyalo}>
        Отпечатъкът SHA-256 е изчислен върху целия текст на договора, приложенията и отметките преди подписа. Кодът е еднократен, валиден е ограничено време и се проверява от системата в момента на подписването. Записите за подписването не могат да се променят след него.
      </Text>
    </View>
  );
}

function DogovorDocument({ g, k, shrift }: { g: GotovDogovor; k: PdfKontekst; shrift: string }) {
  const nomer = k.nomer ? `№ ${k.nomer}` : k.blanka ? "№ ………………" : "";
  const ime = k.blanka ? `Образец · версия ${g.versia}` : `Договор ${nomer}`.trim();
  const vdyasno = `${ime} · ${KRATKO[g.vid]}`;
  const dolu = [ime, k.blanka ? "" : `версия ${g.versia}`, k.sha ? `SHA-256 ${k.sha.slice(0, 8)}…${k.sha.slice(-8)}` : ""].filter(Boolean).join(" · ");
  const blokove = g.blokove.flatMap((b, i) => (b.vid === "nova_stranica" ? [] : [<Blokche key={i} b={b} g={g} k={k} nova={g.blokove[i - 1]?.vid === "nova_stranica"} sledvasht={g.blokove[i + 1]} />]));
  return (
    <Document title={`${g.zaglavie} ${nomer}`.trim()} author={FIRMA.ime} language="bg">
      <Page size="A4" style={[s.page, { fontFamily: shrift }]}>
        <Lenta />
        {/* малката шапка е за страниците след първата: текстът ѝ се пропуска там, а знакът остава под бялото поле.
            Знакът не може да е в „render“: библиотеката го рисува без цвят и мащаб. */}
        <View style={s.shapka} fixed>
          <Znak h={16} />
          <Text style={[s.malkaMarka, { width: 17, marginLeft: 5 }]} render={({ pageNumber }) => (pageNumber === 1 ? "" : "Pro")} />
          <Text style={[s.malkaMarka, { width: 60, color: TYURKOAZ }]} render={({ pageNumber }) => (pageNumber === 1 ? "" : "Marketing")} />
          <Text style={[s.vdyasno, { flex: 1 }]} render={({ pageNumber }) => (pageNumber === 1 ? "" : vdyasno)} />
        </View>
        <View style={s.byalo} />
        <View style={s.parvaShapka}>
          <Marka h={28} nadpis={16} />
          <Text style={s.vdyasno}>{vdyasno}</Text>
        </View>
        {k.nadpis ? <Text style={s.nadpis}>{k.nadpis}</Text> : null}
        <Text style={s.zaglavie} hyphenationCallback={cyalo}>
          {g.zaglavie}
        </Text>
        <Text style={s.podzaglavie} hyphenationCallback={cyalo}>
          {[obrazec(g.vid).ime, `версия ${g.versia}`].filter((x) => x.toLowerCase() !== g.zaglavie.toLowerCase()).join(" · ")}
        </Text>
        {blokove}
        {k.podpis ? <List g={g} k={k} p={k.podpis} /> : null}
        <View style={s.dolu} fixed>
          <View style={s.doluRed}>
            <Text style={s.doluTekst}>
              {FIRMA.ime} · ЕИК {FIRMA.eik} · promarketing.pw · petevai.com
            </Text>
            <Text style={s.doluTekst} render={({ pageNumber, totalPages }) => `стр. ${pageNumber} от ${totalPages}`} />
          </View>
          <Text style={s.doluMalko}>{dolu}</Text>
        </View>
      </Page>
    </Document>
  );
}

export async function dogovorPdf(g: GotovDogovor, k: PdfKontekst): Promise<Buffer> {
  const shrift = await svezhShrift();
  try {
    return await renderToBuffer(<DogovorDocument g={g} k={k} shrift={shrift.family} />);
  } finally {
    shrift.osvobodi();
  }
}
