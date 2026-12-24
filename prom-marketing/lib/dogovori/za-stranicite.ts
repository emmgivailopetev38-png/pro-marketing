/**
 * Всичко, което страниците викат от сървърната част на договорите (24.12.2026).
 *
 * Rez<T> = { ok: true } & T | { ok: false; greshka: string; poleta?: Record<поле, текст> }
 * Otkade = { ip: string | null; ua: string | null } — взима се от headers() в действието.
 * Правата се проверяват вътре. Функциите за четене (dogovorPoId, dogovorPoToken, sabitia, spisak,
 * sastoyanieOdobrenie, dogovorZaKlienta) хвърлят при паднала база; останалите връщат Rez.
 *
 * ЕКИП (TeamActor от lib/team/session)
 *   spisak(actor, { contact_id? }) → DogovorVSpisak[]                 статусът за екрана: statusNa(d)
 *   dogovorZaEkipa(actor, id) → Rez<{ d: DogovorRed; mozhe_da_pishe }>  винаги преди sabitia(id) и PDF
 *   zapaziChernova(actor, { vid, poleta, spisaci?, contact_id?, offer_id? }, id?) → Rez<{ id }>
 *   pregledChernova(actor, d) → { g: GotovDogovor; pulna; greshki }   само за чернова
 *   izprati(actor, id, { validen_dni?, proverka: { registar?, adres?, kanal_link? }, versia, ip, ua }) → Rez<{ adres; valid_until; nomer }>
 *        versia = d.updated_at на прочетената чернова; „само заедно“ минава само от собственика и е само за хартия
 *        не праща нищо; registar се иска винаги освен за потребител, adres когато sverkaImeil(d) не е „savpada“
 *   udalzhi(actor, id, dni?) → Rez<{ valid_until }>
 *   anulirai(actor, id, prichina?) → Rez
 *        иска действащо одобрение със същия хеш; отваря наново и подпис, спрян след 15 грешни кода
 *   predai(actor, id, "zaedno"?) → Rez                                „Предай на Ивайло“: само чернова
 *   reshiOtkaz(actor, id, priema) → Rez                               само собственикът: заявен или погрешно записан отказ
 *   zameni(actor, id) → Rez<{ id }>                                   новата чернова
 *   otbelezhiHarti(actor, id, HartiVhod, skan: Buffer) → Rez             само със скан; през /ekip/dogovori/<id>/harti
 *   potvardiHarti(actor, id, "ГГГГ-ММ-ДД") → Rez                      само собственикът, за Академията
 *   skanZaEkipa(d) → { buf; mime; ime } | null
 *   zapochvane(d) → { etiket; stoinost }[]                            трите реда за Академията след подписа
 *   sabitia(id) → Sabitie[]
 *   sastoyanieOdobrenie() → SastoyanieOdobrenie                       за картата на собственика
 *   odobri(actor, { tekst, ip, ua }) → Rez<{ partida; saobshtenie }>  tekst = sastoyanieOdobrenie().tekst, както е показан
 *   dovarshiNezavarsheni(naivednazh?) → number                        в after() при отваряне на /ekip/dogovori и от cron
 *
 * PDF (маршрутът сам проверява правата преди това)
 *   pdfZaDogovor(d, actor?) → Buffer | null;  pdfBlanka(vid, klient_vid?) → Buffer;  pdfIme(d) → string
 *
 * КЛИЕНТ (/dogovor/[token])
 *   dogovorZaKlienta(token) → DogovorZaKlient | null                  null = notFound()
 *   otvori(token, otkade) → boolean                                   маяк от браузъра; преди това eBot(ua)
 *   kanonichenZaKlienta(token) → { tekst; nomer } | null               текстът зад отпечатъка
 *   poiskaiKod({ token, tekst_sha256, ime, dlazhnost, saglasia, kachestvo? }, otkade) → Rez<{ imeil; minuti }>
 *   podpishi({ token, tekst_sha256, ime, dlazhnost, saglasia: { [klyuch]: boolean }, kod }, otkade) → Rez<{ id }>
 *        след ok: after(() => dovarshi(id)); id не се връща в браузъра
 *   nePodpisvam({ token, prichina }, otkade) → Rez
 *   otkazhiPotrebitel({ token, ime, imeil }, otkade) → Rez<{ otkaz_at; potvarden; chaka }>
 *   BUTON_PODPIS.potrebitel | .firma, BUTON_OTKAZ.otvori | .potvardi  надписите, дословно
 */
import "server-only";

export {
  type DogovorVSpisak,
  type HartiVhod,
  type ProverkaPredi,
  KANALI,
  SKAN_MAX,
  kanonichenZaKlienta,
  potvardiHarti,
  sverkaImeil,
  type DogovorZaKlient,
  type Sabitie,
  type VhodChernova,
  anulirai,
  broiIztichashti,
  dogovorPoToken,
  dogovorZaEkipa,
  dogovorZaKlienta,
  eSamoHarti,
  gotoviChernovi,
  izprati,
  nomerNa,
  otbelezhiHarti,
  otvori,
  predai,
  pregledChernova,
  sabitia,
  spisak,
  statusNa,
  udalzhi,
  zameni,
  zapaziChernova,
} from "./baza";
export { type SastoyanieOdobrenie, odobri, sasSmenenObrazec, sastoyanieOdobrenie } from "./odobrenie";
export { BUTON_OTKAZ, type OtkazRezultat, otkazhiPotrebitel, reshiOtkaz } from "./otkaz";
export { pdfBlanka, pdfIme, pdfZaDogovor, skanZaEkipa } from "./pdf";
export { BUTON_PODPIS, dovarshi, dovarshiNezavarsheni, nePodpisvam, podpishi, poiskaiKod } from "./podpis";
export { type Otkade, type Rez, dogovorAdres } from "./sreda";
export { zapochvane } from "./zapochvane";
