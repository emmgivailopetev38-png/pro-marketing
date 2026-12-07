import fs from "node:fs";
import path from "node:path";
import { Circle, Document, Font, Image, Page, Path, StyleSheet, Svg, Text, View, renderToBuffer } from "@react-pdf/renderer";
import type { Style } from "@react-pdf/types";
import type { Izgled, IzgledRed, Kletka, Segment } from "@/lib/protokol/logika";
import { znakNaFirma } from "@/lib/protokol/logo";
import { INSTRUKCIA, INSTRUKCIA_PODZAGLAVIE, INSTRUKCIA_ZAGLAVIE, KOLONA_ETIKET, KOLONI, type StilKletka } from "@/lib/protokol/sadarzhanie";

/**
 * „Протокол за абонаментно обслужване“ — PDF по Word образеца на клиента
 * (EN 54-14), с бланката на фирмата-изпълнител. Документът е на КЛИЕНТА:
 * никъде няма promarketing.pw, petevai.com или наше име — нито в текста,
 * нито в метаданните.
 *
 * Шрифтът — НОВ екземпляр за всеки PDF. fontkit пази глифовете в общ кеш и
 * подмножеството на един документ ги „пипа“: от втория PDF в същия процес
 * латинското „T“ изчезваше („Teletek“ → „eletek“). Затова байтовете се четат
 * веднъж (локалният файл от public/fonts или същият файл от сайта), а всеки
 * рендер регистрира своя фамилия и я маха след себе си.
 */
const FONT_HOST = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "https://promarketing.pw";
const BAYTOVE = new Map<string, Promise<string>>();

function shriftDataUrl(fail: string): Promise<string> {
  let p = BAYTOVE.get(fail);
  if (!p) {
    p = (async () => {
      let buf: Buffer;
      try {
        buf = await fs.promises.readFile(path.join(process.cwd(), "public", "fonts", fail));
      } catch {
        const r = await fetch(`${FONT_HOST}/fonts/${fail}`);
        if (!r.ok) throw new Error(`шрифт ${fail}: ${r.status}`);
        buf = Buffer.from(await r.arrayBuffer());
      }
      return `data:font/ttf;base64,${buf.toString("base64")}`;
    })();
    BAYTOVE.set(fail, p);
    p.catch(() => BAYTOVE.delete(fail));
  }
  return p;
}

let poreden = 0;

/** Фамилия само за един PDF; `osvobodi()` я маха от регистъра след рендера. */
export async function svezhShrift(): Promise<{ family: string; osvobodi: () => void }> {
  const [obiknoven, debel] = await Promise.all([shriftDataUrl("NotoSans-Regular.ttf"), shriftDataUrl("NotoSans-Bold.ttf")]);
  const family = `ProtokolNoto${++poreden}`;
  Font.register({
    family,
    fonts: [
      { src: obiknoven, fontWeight: 400 },
      { src: debel, fontWeight: 700 },
    ],
  });
  return {
    family,
    osvobodi: () => {
      delete (Font.getRegisteredFonts() as Record<string, unknown>)[family];
    },
  };
}

/** Без автоматично пренасяне със „-“ — английските правила цепят кирилицата грешно. */
const bezPrenasyane = (dyma: string) => [dyma];

const INK = "#111111";
const RAMKA = "#bfbfbf";
const SHIRINA_TABLICA = 503;
const KOL = { npr: 20, kolona: 22 };
const KOL_TEKST = SHIRINA_TABLICA - KOL.npr - 3 * KOL.kolona;

const s = StyleSheet.create({
  page: {
    fontSize: 8,
    color: INK,
    paddingTop: 27,
    paddingBottom: 30,
    paddingLeft: 46,
    paddingRight: 26,
  },
  demo: {
    position: "absolute",
    top: 10,
    left: 0,
    right: 0,
    textAlign: "center",
    fontSize: 7.5,
    letterSpacing: 1.2,
    color: "#d3d6db",
  },
  kolontitul: { position: "absolute", bottom: 14, left: 46, fontSize: 6.6, color: "#8b939c" },
  stranica: { position: "absolute", bottom: 14, right: 26, fontSize: 6.6, color: "#a7adb5" },
  blanka: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  blankaMarka: { fontSize: 14, fontWeight: 700, letterSpacing: 0.4, lineHeight: 1.05 },
  blankaSlogan: { fontSize: 7, color: "#5b6470", marginTop: 1.5, letterSpacing: 0.3 },
  blankaIme: { fontSize: 8, fontWeight: 700, textAlign: "right", marginBottom: 1 },
  blankaRed: { fontSize: 7, color: "#3d4550", textAlign: "right", lineHeight: 1.35 },
  zaglavie: { fontSize: 12, fontWeight: 700, textAlign: "center", marginTop: 5, marginBottom: 4, letterSpacing: 0.2 },
  vidRed: { flexDirection: "row", alignItems: "center", marginLeft: 14, marginBottom: 4, flexWrap: "wrap" },
  vidEtiket: { fontSize: 9.5, fontWeight: 700, marginLeft: 3.5, marginRight: 12 },
  vavedenie: { fontSize: 8.7, lineHeight: 1.38, marginLeft: 14, marginRight: 10, marginBottom: 3 },
  legenda: { fontSize: 7.2, fontWeight: 700, marginLeft: 300, marginBottom: 2 },
  tablica: { width: SHIRINA_TABLICA, borderTopWidth: 0.75, borderLeftWidth: 0.75, borderColor: RAMKA },
  red: { flexDirection: "row" },
  kletka: {
    borderRightWidth: 0.75,
    borderBottomWidth: 0.75,
    borderColor: RAMKA,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 1.25,
  },
  kletkaTekst: {
    width: KOL_TEKST,
    borderRightWidth: 0.75,
    borderBottomWidth: 0.75,
    borderColor: RAMKA,
    paddingVertical: 1.25,
    paddingHorizontal: 4,
    justifyContent: "center",
  },
  kolonaEtiket: { fontSize: 7.3, fontWeight: 700 },
  redTekst: { fontSize: 7.4, lineHeight: 1.25 },
  zabelezhka: { fontSize: 7, color: "#8a1c1c", marginTop: 1.5, lineHeight: 1.3 },
  podtochkiRed: { flexDirection: "row", flexWrap: "wrap", alignItems: "flex-end" },
  podtochka: { flexDirection: "row", alignItems: "flex-end" },
  zaglavieKletka: { fontSize: 8.2, lineHeight: 1.3 },
  raboti: { flexDirection: "row", marginTop: 7, marginBottom: 1 },
  rabotiLqvo: { width: 262 },
  rabotiEtiket: { fontSize: 9, fontWeight: 700 },
  opcia: { flexDirection: "row", alignItems: "center" },
  opciaTekst: { fontSize: 9, fontWeight: 700, marginLeft: 4 },
  zabelezhki: { flex: 1, paddingLeft: 8 },
  zabelezhkiRed: {
    fontSize: 8.2,
    lineHeight: 1.4,
    borderBottomWidth: 0.6,
    borderBottomStyle: "dotted",
    borderColor: "#7a7a7a",
    paddingBottom: 1,
  },
  podzaglavie: { fontSize: 8.5, marginTop: 6, marginBottom: 2.5, marginLeft: 3.7 },
  vazelIme: { fontSize: 7.5, fontWeight: 700 },
  vazelMesto: { fontWeight: 400, color: "#444444" },
  dvustranen: { flexDirection: "row", marginTop: 6, marginLeft: 33, marginRight: 110 },
  dvustranenTekst: { fontSize: 8.4, lineHeight: 1.3, marginLeft: 5, flex: 1 },
  sledvashto: { fontSize: 10, fontWeight: 700, marginTop: 6, marginLeft: 33 },
  podpisi: { flexDirection: "row", marginTop: 7 },
  podpisKolona: { width: 230 },
  podpisEtiket: { fontSize: 9 },
  podpisPole: {
    height: 34,
    justifyContent: "flex-end",
    borderBottomWidth: 0.8,
    borderBottomStyle: "dotted",
    borderColor: "#444444",
    width: 190,
  },
  podpisKartina: { height: 32, objectFit: "contain", objectPosition: "left bottom" },
  podpisIme: { fontSize: 8.6, marginTop: 2.5 },
  podpisFirma: { fontSize: 7.2, color: "#555555", marginTop: 1 },
  pechat: { position: "absolute", left: 198, top: 0, width: 60, height: 60, alignItems: "center", justifyContent: "center" },
  pechatTekst: { fontSize: 5.6, color: "#9aa0a6", textAlign: "center", lineHeight: 1.25, width: 46 },
  podpisanoEl: { fontSize: 6.3, color: "#7c838b", marginTop: 2, lineHeight: 1.3 },
  instrZaglavie: { fontSize: 10.5, fontWeight: 700, textAlign: "center", marginTop: 4, marginHorizontal: 30 },
  instrPodzaglavie: { fontSize: 8.6, textAlign: "center", marginTop: 3, marginBottom: 8 },
  instrH: { fontSize: 8, fontWeight: 700, marginTop: 4, marginBottom: 1 },
  instrHU: { fontSize: 8, fontWeight: 700, textDecoration: "underline", marginTop: 4, marginBottom: 1 },
  instrP: { fontSize: 7.6, lineHeight: 1.33, marginTop: 2.6 },
  instrPB: { fontSize: 7.6, fontWeight: 700, lineHeight: 1.33, marginTop: 2.6 },
  instrLi: { flexDirection: "row", marginTop: 2.6, paddingLeft: 12 },
  instrLiTochka: { width: 9, fontSize: 7.6, lineHeight: 1.33 },
  instrLiTekst: { flex: 1, fontSize: 7.6, lineHeight: 1.33 },
  snimkaZaglavie: { fontSize: 10, fontWeight: 700, marginBottom: 4, marginTop: 4 },
  snimkaPodzaglavie: { fontSize: 8, color: "#444444", marginBottom: 10, lineHeight: 1.4 },
  snimka: { maxWidth: 523, maxHeight: 600, objectFit: "contain" },
  odit: { marginTop: 10, borderTopWidth: 0.6, borderColor: "#c8ccd1", paddingTop: 4 },
  oditZaglavie: { fontSize: 6.6, fontWeight: 700, color: "#3d434a", marginBottom: 1.5 },
  oditRed: { fontSize: 6.2, color: "#4b525a", lineHeight: 1.4 },
  oditHash: { color: "#1f2328", letterSpacing: 0.1 },
});

/* ─────────────────────────── малките части ─────────────────────────── */

function Otmetka({ razmer }: { razmer: number }) {
  return (
    <Svg style={{ position: "absolute", left: -0.8, top: -2.2 }} width={razmer + 3} height={razmer + 2} viewBox="0 0 11 10">
      <Path d="M1.2 5.3 L4.3 8.5 L10.2 1.1" stroke="#0b0b0b" strokeWidth={1.9} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** ✓ в текста на ред Д1.7 (NotoSans няма знака ✓ — рисува се). */
function MalkaOtmetka() {
  return (
    <Svg width={7.2} height={6.6} viewBox="0 0 11 10" style={{ marginBottom: 1.6 }}>
      <Path d="M1.2 5.3 L4.3 8.5 L10.2 1.1" stroke="#0b0b0b" strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** Кутийката от образеца: удебелена и подчертана (задължителна), сива или черна. */
function Kutiya({ stil = "plain", otmetka, razmer = 7.4 }: { stil?: StilKletka; otmetka: boolean; razmer?: number }) {
  const cvyat = stil === "opt" ? "#a3a3a3" : INK;
  return (
    <View style={{ width: razmer, height: razmer + (stil === "req" ? 2.2 : 0) }}>
      <View style={{ width: razmer, height: razmer, borderWidth: stil === "req" ? 0.95 : 0.6, borderColor: cvyat }} />
      {stil === "req" ? (
        <View style={{ position: "absolute", left: -0.6, top: razmer + 1.2, width: razmer + 1.2, height: 0.7, backgroundColor: cvyat }} />
      ) : null}
      {otmetka ? <Otmetka razmer={razmer} /> : null}
    </View>
  );
}

function Segmenti({ segmenti, style }: { segmenti: Segment[]; style: Style }) {
  return (
    <Text style={style} hyphenationCallback={bezPrenasyane}>
      {segmenti.map((sg, i) => (
        <Text key={i} style={sg.b ? { fontWeight: 700 } : undefined}>
          {sg.t}
        </Text>
      ))}
    </Text>
  );
}

function KolonaKletka({ k, kletka }: { k: (typeof KOLONI)[number]; kletka: Kletka }) {
  return (
    <View style={[s.kletka, { width: k === "npr" ? KOL.npr : KOL.kolona }]}>
      <Kutiya stil={kletka.stil} otmetka={kletka.otmetka} />
    </View>
  );
}

function ZaglavenRed({ otmetka, tekst, panel }: { otmetka: boolean; tekst: string; panel: string }) {
  return (
    <View style={s.red} wrap={false}>
      {KOLONI.map((k) => (
        <View key={k} style={[s.kletka, { width: k === "npr" ? KOL.npr : KOL.kolona }]}>
          <Text style={s.kolonaEtiket}>{KOLONA_ETIKET[k]}</Text>
        </View>
      ))}
      <View style={[s.kletkaTekst, { flexDirection: "row", alignItems: "flex-start" }]}>
        <View style={{ marginTop: 2.2, marginRight: 4 }}>
          <Kutiya otmetka={otmetka} razmer={7.8} />
        </View>
        <Text style={[s.zaglavieKletka, { flex: 1 }]} hyphenationCallback={bezPrenasyane}>
          <Text style={{ fontWeight: 700 }}>{tekst}</Text>
          <Text> с контролен панел </Text>
          <Text style={{ fontWeight: 700, textDecoration: "underline" }}>{panel || "………………"}</Text>
        </Text>
      </View>
    </View>
  );
}

function RedProverka({ red }: { red: IzgledRed }) {
  return (
    <View style={s.red} wrap={false}>
      {KOLONI.map((k) => (
        <KolonaKletka key={k} k={k} kletka={red.kletki[k]} />
      ))}
      <View style={s.kletkaTekst}>
        {red.podtochki ? (
          // Д1.7 както в образеца: „…(С): асансьори… / врати… / …“ в самия ред; проверената — с ✓.
          <View style={s.podtochkiRed}>
            <Segmenti style={s.redTekst} segmenti={[{ t: `${red.kod} `, b: true }, ...red.segmenti, { t: " " }]} />
            {red.podtochki.map((p, i) => (
              <View key={p.ime} style={s.podtochka}>
                <Text style={s.redTekst}>
                  {/* неразделящ интервал: react-pdf реже обикновения в началото на елемента */}
                  {i ? "\u00a0/ " : ""}
                  {p.ime}
                  {p.status === "prazno" ? "…" : p.status === "npr" ? " НПр" : " "}
                </Text>
                {p.status === "ok" ? <MalkaOtmetka /> : null}
              </View>
            ))}
          </View>
        ) : (
          <Segmenti style={s.redTekst} segmenti={red.kod ? [{ t: `${red.kod} `, b: true }, ...red.segmenti] : red.segmenti} />
        )}
        {red.zabelezhka ? (
          <Text style={s.zabelezhka} hyphenationCallback={bezPrenasyane}>
            Забележка: {red.zabelezhka}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

function Pechat() {
  return (
    <View style={s.pechat}>
      <Svg style={{ position: "absolute", left: 0, top: 0 }} width={64} height={64} viewBox="0 0 64 64">
        <Circle cx={32} cy={32} r={30} stroke="#b7bcc2" strokeWidth={0.9} strokeDasharray="3 2.4" fill="none" />
      </Svg>
      <Text style={s.pechatTekst}>място за печат (качва се веднъж)</Text>
    </View>
  );
}

function Znak({ iz, shirina }: { iz: Izgled; shirina: number }) {
  const z = znakNaFirma({ logo: iz.blanka.logo, tema: iz.blanka.tema });
  return (
    <Svg width={shirina} height={(shirina * z.visochina) / z.shirina} viewBox={z.viewBox}>
      {z.elementi.map((e, i) =>
        e.stroke ? (
          <Path key={i} d={e.d} stroke={e.stroke} strokeWidth={e.strokeWidth ?? 2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <Path key={i} d={e.d} fill={e.fill ?? INK} />
        )
      )}
    </Svg>
  );
}

/** Бланката горе на първата страница: знакът, името и данните на фирмата. */
function Blanka({ iz }: { iz: Izgled }) {
  const b = iz.blanka;
  return (
    <View>
      <View style={s.blanka}>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Znak iz={iz} shirina={30} />
          <View style={{ marginLeft: 8 }}>
            <Text style={[s.blankaMarka, { color: b.tema.osnoven }]}>{b.kratko.toUpperCase()}</Text>
            <Text style={s.blankaSlogan}>{b.slogan}</Text>
          </View>
        </View>
        <View style={{ maxWidth: 280 }}>
          <Text style={s.blankaIme}>{b.ime}</Text>
          {b.redove.map((r) => (
            <Text key={r} style={[s.blankaRed, b.neutralna ? { color: "#9aa0a6" } : {}]}>
              {r}
            </Text>
          ))}
        </View>
      </View>
      <View style={{ height: 1.1, backgroundColor: b.tema.akcent }} />
    </View>
  );
}

/** Горе (ДЕМО) и долу (фирмата + страницата) на всяка страница. */
function Poleta({ iz }: { iz: Izgled }) {
  return (
    <>
      <Text style={s.demo} fixed>
        ДЕМО · примерен протокол
      </Text>
      <Text style={s.kolontitul} fixed>
        {iz.kolontitul}
      </Text>
      <Text style={s.stranica} fixed render={({ pageNumber, totalPages }) => `Протокол № ${iz.nomer} · стр. ${pageNumber} от ${totalPages}`} />
    </>
  );
}

function Odit({ iz }: { iz: Izgled }) {
  return (
    <View style={s.odit} wrap={false}>
      <Text style={s.oditZaglavie}>{iz.odit.zaglavie}</Text>
      {iz.odit.redove.slice(0, -1).map((r, i) => (
        <Text key={i} style={s.oditRed} hyphenationCallback={bezPrenasyane}>
          {r}
        </Text>
      ))}
      <Text style={s.oditRed}>
        {iz.odit.redove[iz.odit.redove.length - 1]} <Text style={s.oditHash}>{iz.odit.hash}</Text>
      </Text>
      <Text style={[s.oditRed, { marginTop: 1.5 }]}>{iz.odit.pravno}</Text>
    </View>
  );
}

/* ─────────────────────────── документът ─────────────────────────── */

export function ProtokolDocument({ iz, shrift }: { iz: Izgled; shrift: string }) {
  return (
    <Document
      title={`Протокол за абонаментно обслужване № ${iz.nomer}`}
      author={iz.firmaIme}
      creator={iz.firmaIme}
      producer={iz.firmaIme}
      subject="Абонаментно обслужване на пожароизвестителна система (EN 54-14)"
      language="bg"
    >
      <Page size="A4" style={[s.page, { fontFamily: shrift }]}>
        <Poleta iz={iz} />
        <Blanka iz={iz} />

        <Text style={s.zaglavie}>{iz.zaglavie}</Text>

        <View style={s.vidRed}>
          {iz.vidove.map((v, i) => (
            <View key={v.kod} style={{ flexDirection: "row", alignItems: "center" }}>
              <Kutiya otmetka={v.izbran} razmer={8} />
              <Text style={s.vidEtiket}>
                {v.ime} {v.kod}
                {i === iz.vidove.length - 1 ? " обслужване" : ";"}
              </Text>
            </View>
          ))}
        </View>

        <Segmenti style={s.vavedenie} segmenti={iz.vavedenie} />

        <Text style={s.legenda}>{iz.legenda}</Text>

        <View style={s.tablica}>
          <ZaglavenRed otmetka tekst="пожароизвестителна система" panel={iz.sistema.panel} />
          {iz.sistema.redove.map((r) => (
            <RedProverka key={r.id} red={r} />
          ))}
        </View>

        <View style={[s.tablica, { marginTop: 5 }]} wrap={false}>
          <ZaglavenRed
            otmetka={iz.pozharogasitelna.ima}
            tekst="пожароизвестителна част на пожарогасителна система"
            panel={iz.pozharogasitelna.panel}
          />
          <RedProverka red={iz.pozharogasitelna.red} />
        </View>

        <View style={s.raboti} wrap={false}>
          <View style={s.rabotiLqvo}>
            <View style={s.opcia}>
              <Text style={[s.rabotiEtiket, { marginRight: 6 }]}>Системата работи:</Text>
              <Kutiya otmetka={iz.raboti.normalno} razmer={8} />
              <Text style={s.opciaTekst}>НОРМАЛНО</Text>
            </View>
            <View style={[s.opcia, { marginLeft: 89, marginTop: 3 }]}>
              <Kutiya otmetka={!iz.raboti.normalno} razmer={8} />
              <Text style={s.opciaTekst}>НЕИЗПРАВНОСТИ / ПОВРЕДИ</Text>
            </View>
          </View>
          <View style={s.zabelezhki}>
            <Text style={s.rabotiEtiket}>ЗАБЕЛЕЖКИ:</Text>
            {(iz.raboti.zabelezhki.length ? iz.raboti.zabelezhki : ["Няма."]).map((z, i) => (
              <Text key={i} style={[s.zabelezhkiRed, { marginTop: i ? 1.5 : 3 }]} hyphenationCallback={bezPrenasyane}>
                {z}
              </Text>
            ))}
          </View>
        </View>

        <View wrap={false}>
          <Text style={s.podzaglavie}>
            По време на обслужването са тествани следните възли и детайли на пожароизвестителната система:
          </Text>
          <View style={s.tablica}>
            <View style={s.red}>
              {(
                [
                  ["N0", 22],
                  ["Наименование/адрес/местоположение", 326],
                  ["Марка", 85],
                  ["Количество", 70],
                ] as const
              ).map(([t, w]) => (
                <View key={t} style={[s.kletka, { width: w, alignItems: t === "N0" ? "center" : "flex-start", paddingHorizontal: 4 }]}>
                  <Text style={{ fontSize: 7.3 }}>{t}</Text>
                </View>
              ))}
            </View>
            {iz.vazli.map((v) => (
              <View key={v.n} style={s.red}>
                <View style={[s.kletka, { width: 22 }]}>
                  <Text style={{ fontSize: 7.5 }}>{v.n}</Text>
                </View>
                <View style={[s.kletka, { width: 326, alignItems: "flex-start", paddingHorizontal: 4 }]}>
                  <Text style={s.vazelIme} hyphenationCallback={bezPrenasyane}>
                    {v.ime}
                    {v.mesto ? <Text style={s.vazelMesto}>{` · ${v.mesto}`}</Text> : null}
                  </Text>
                </View>
                <View style={[s.kletka, { width: 85, alignItems: "flex-start", paddingHorizontal: 4 }]}>
                  <Text style={{ fontSize: 7.5 }}>{v.marka}</Text>
                </View>
                <View style={[s.kletka, { width: 70, alignItems: "flex-start", paddingHorizontal: 4 }]}>
                  <Text style={{ fontSize: 7.5, fontWeight: 700 }}>{v.broi}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        <View style={s.dvustranen} wrap={false}>
          <View style={{ marginTop: 2 }}>
            <Kutiya otmetka={iz.dvustranen.otmetka} razmer={7.8} />
          </View>
          <Text style={s.dvustranenTekst}>{iz.dvustranen.tekst}</Text>
        </View>

        <Text style={s.sledvashto}>
          Следващо обслужване: месец {iz.sledvashto.mesec} {iz.sledvashto.godina} година
        </Text>

        <View wrap={false}>
          <View style={s.podpisi}>
            <View style={s.podpisKolona}>
              <Text style={s.podpisEtiket}>за Възложителя:</Text>
              <View style={s.podpisPole}>
                {/* eslint-disable-next-line jsx-a11y/alt-text */}
                {iz.vazlozhitel.podpis ? <Image src={iz.vazlozhitel.podpis} style={s.podpisKartina} /> : null}
              </View>
              <Text style={s.podpisIme}>{iz.vazlozhitel.ime}</Text>
              <Text style={s.podpisanoEl}>Подписан електронно. Одитната следа е на последната страница.</Text>
            </View>
            <View style={[s.podpisKolona, { marginLeft: 40 }]}>
              <Text style={s.podpisEtiket}>за Изпълнителя:</Text>
              <View style={s.podpisPole}>
                {/* eslint-disable-next-line jsx-a11y/alt-text */}
                {iz.izpalnitel.podpis ? <Image src={iz.izpalnitel.podpis} style={s.podpisKartina} /> : null}
              </View>
              <Text style={s.podpisIme}>
                {iz.izpalnitel.ime}
                {iz.izpalnitel.telefon ? `, тел. ${iz.izpalnitel.telefon}` : ""}
              </Text>
              <Text style={s.podpisFirma}>{iz.izpalnitel.firma}</Text>
              <Pechat />
            </View>
          </View>
        </View>
      </Page>

      <Page size="A4" style={[s.page, { fontFamily: shrift }]}>
        <Poleta iz={iz} />
        <Text style={s.instrZaglavie}>{INSTRUKCIA_ZAGLAVIE}</Text>
        <Text style={s.instrPodzaglavie}>{INSTRUKCIA_PODZAGLAVIE}</Text>
        {INSTRUKCIA.map((b, i) => {
          if (b.vid === "h")
            return (
              <Text key={i} style={i === 0 ? s.instrH : s.instrHU}>
                {b.tekst}
              </Text>
            );
          if (b.vid === "liH")
            return (
              <View key={i} style={[s.instrLi, { paddingLeft: 0 }]}>
                <Text style={s.instrLiTochka}>•</Text>
                <Text style={[s.instrHU, { marginTop: 0, marginBottom: 0 }]}>{b.tekst}</Text>
              </View>
            );
          if (b.vid === "li")
            return (
              <View key={i} style={s.instrLi} wrap={false}>
                <Text style={s.instrLiTochka}>•</Text>
                <Text style={s.instrLiTekst} hyphenationCallback={bezPrenasyane}>
                  {b.tekst}
                </Text>
              </View>
            );
          return (
            <Text key={i} style={b.vid === "pb" ? s.instrPB : s.instrP} hyphenationCallback={bezPrenasyane}>
              {b.tekst}
            </Text>
          );
        })}

        {!iz.snimka ? <Odit iz={iz} /> : null}
      </Page>

      {iz.snimka ? (
        <Page size="A4" style={[s.page, { fontFamily: shrift }]}>
          <Poleta iz={iz} />
          <Text style={s.snimkaZaglavie}>Приложение: снимка към протокол № {iz.nomer}</Text>
          <Text style={s.snimkaPodzaglavie} hyphenationCallback={bezPrenasyane}>
            Направена на обекта на {iz.datum} г.
            {iz.raboti.zabelezhki.length ? ` Забележки: ${iz.raboti.zabelezhki.map((z) => z.replace(/[.;\s]+$/, "")).join("; ")}.` : ""}
          </Text>
          {/* eslint-disable-next-line jsx-a11y/alt-text */}
          <Image src={iz.snimka} style={s.snimka} />
          <Odit iz={iz} />
        </Page>
      ) : null}
    </Document>
  );
}

/** Готовият PDF: свеж шрифт само за този документ, махнат след рендера. */
export async function protokolPdf(iz: Izgled): Promise<Buffer> {
  const shrift = await svezhShrift();
  const dokument = <ProtokolDocument iz={iz} shrift={shrift.family} />;
  try {
    return await renderToBuffer(dokument);
  } finally {
    shrift.osvobodi();
  }
}
