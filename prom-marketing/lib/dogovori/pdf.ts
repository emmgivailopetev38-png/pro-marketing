/**
 * Кой PDF се дава за договора (24.12.2026). Подписаният се рендерира веднъж, пази се в частното
 * хранилище с SHA-256 и после се дава само той: два рендера дават различни байтове.
 */
import "server-only";
import { createHash } from "node:crypto";
import { CRM_DOCS_BUCKET, uploadDocumentBlob } from "@/lib/crm/storage";
import { createServiceClient } from "@/lib/supabase/service";
import type { TeamActor } from "@/lib/team/session";
import { nomerNa, pregledChernova, sabitia, vidSkan } from "./baza";
import { obrazec } from "./obrazci";
import { type PdfKontekst, dogovorPdf } from "./pdf-document";
import { type Kachestvo, imenaPredstavlyavashti, kachestvoTekst } from "./kachestvo-rules";
import { sglobiDogovor } from "./podgotovka-rules";
import { signali } from "./signali";
import type { Danni, DogovorRed, DogovorVid, KlientVid } from "./tipove";

export const pdfIme = (d: Pick<DogovorRed, "nomer" | "created_at">) => `Dogovor-${nomerNa(d).replace("Д", "D")}.pdf`;
export const shaBuf = (b: Buffer) => createHash("sha256").update(b).digest("hex");
const klyuch = (id: string) => `dogovori/${id}/podpisan.pdf`;

async function svali(path: string): Promise<Buffer | null> {
  const { data, error } = await createServiceClient().storage.from(CRM_DOCS_BUCKET).download(path);
  return error || !data ? null : Buffer.from(await data.arrayBuffer());
}

/** „Иван Примеров, управител“ за графата на клиента; физическото лице подписва само с името си. */
export function redPredstavlyavasht(d: Danni): string | null {
  if (d.klient_vid === "fizichesko_lice" || typeof d.klient_predstavlyavasht !== "string" || !d.klient_predstavlyavasht) return null;
  return [d.klient_predstavlyavasht, d.klient_dlazhnost].filter((x) => typeof x === "string" && x).join(", ");
}

/** Кои подписват заедно на хартия; празно, когато подписва един. */
export function podpisvatZaedno(d: Danni): string[] {
  const imena = redPredstavlyavasht(d) ? imenaPredstavlyavashti(String(d.klient_predstavlyavasht)) : [];
  return imena.length > 1 ? imena : [];
}

async function konteksti(d: DogovorRed): Promise<PdfKontekst> {
  const s = await sabitia(d.id);
  const posledno = (vid: string) => s.filter((x) => x.vid === vid).at(-1);
  const izpraten = posledno("izpraten")?.danni;
  const prez = izpraten?.prez;
  let odobren_at: string | null = null;
  let odobrenie: string | null = null;
  if (d.odobrenie_id) {
    const { data } = await createServiceClient().from("dogovor_odobrenia").select("odobren_at, partida").eq("id", d.odobrenie_id).maybeSingle();
    const od = data as { odobren_at: string; partida: string } | null;
    odobren_at = od?.odobren_at ?? null;
    odobrenie = od?.partida ?? null;
  }
  const podpis = posledno("podpisan")?.danni;
  const niz = (x: unknown) => (typeof x === "string" ? x : null);
  const otvoren = s.find((x) => x.vid === "otvoren");
  const kod = s.filter((x) => x.vid === "kod_iskan" && x.danni.kod_id === podpis?.kod_id).at(-1);
  const pismo = kod && s.find((x) => x.vid === "kod_praten" && x.id > kod.id);
  const registar = izpraten?.registar as { data?: string; ime?: string; proveril?: string } | undefined;
  return {
    nomer: nomerNa(d),
    sha: d.tekst_sha256,
    klient: d.klient_ime,
    predstavlyavasht: redPredstavlyavasht(d.danni.poleta),
    zaedno: podpisvatZaedno(d.danni.poleta),
    prez: typeof prez === "string" ? prez : null,
    podpis:
      d.podpisal_ime && d.podpisan_at
        ? {
            ime: d.podpisal_ime,
            dlazhnost: d.podpisal_dlazhnost,
            imeil: d.klient_imeil,
            ip: d.podpis_ip,
            ua: d.podpis_ua,
            izpraten_at: d.izpraten_at,
            otvoren_at: d.otvoren_at,
            otvoren_ip: otvoren?.ip ?? null,
            otvoren_ua: otvoren?.user_agent ?? null,
            kod_izpraten_at: niz(podpis?.kod_izpraten_at),
            kod_ip: kod?.ip ?? null,
            kod_id: niz(podpis?.kod_id),
            pismo_id: niz(pismo?.danni.pismo_id),
            saglasie_at: niz(podpis?.saglasie_at),
            saglasie_ip: niz(podpis?.saglasie_ip),
            kachestvo: podpis?.kachestvo ? kachestvoTekst(podpis.kachestvo as Kachestvo, d.podpisal_dlazhnost) : null,
            registar: registar?.data && registar.ime ? { data: registar.data, ime: registar.ime, proveril: registar.proveril ?? "" } : null,
            odobrenie,
            signali: await signali(d, s),
            podpisan_at: d.podpisan_at,
            saglasia: d.saglasia ?? [],
            odobren_at,
          }
        : null,
  };
}

/** Подписаният PDF: от хранилището, а първия път се прави и записва. Хвърля при грешка. */
export async function podpisanPdf(d: DogovorRed): Promise<Buffer> {
  if (!d.tekst_gotov || !d.podpisal_ime) throw new Error("договорът не е подписан онлайн");
  if (d.pdf_path) {
    const b = await svali(d.pdf_path);
    if (!b) throw new Error("подписаният PDF липсва в хранилището");
    if (d.pdf_sha256 !== shaBuf(b)) throw new Error("подписаният PDF не съвпада със записания отпечатък");
    return b;
  }
  const path = klyuch(d.id);
  // паднало записване след качването или второ извикване в същия миг: важи първият файл
  let pdf = await svali(path);
  if (!pdf) {
    const nov = await dogovorPdf(d.tekst_gotov, await konteksti(d));
    const { error } = await uploadDocumentBlob({ key: path, buf: nov, mimeType: "application/pdf" });
    pdf = error ? await svali(path) : nov;
    if (!pdf) throw new Error(`PDF не се качи: ${error}`);
  }
  const pdf_sha256 = shaBuf(pdf);
  const { error } = await createServiceClient().from("dogovori").update({ pdf_path: path, pdf_sha256 }).eq("id", d.id).is("pdf_path", null);
  if (error) throw new Error(error.message);
  return pdf;
}

/**
 * PDF-ът за сваляне според статуса. Черновата е с надпис; изпратеният може да се подпише на ръка.
 * `actor` е нужен само за чернова.
 */
export async function pdfZaDogovor(d: DogovorRed, actor?: TeamActor): Promise<Buffer | null> {
  if (d.podpisal_ime) return podpisanPdf(d);
  if (d.tekst_gotov) return dogovorPdf(d.tekst_gotov, await konteksti(d));
  if (!actor) return null;
  const { g } = pregledChernova(actor, d);
  return dogovorPdf(g, { nomer: nomerNa(d), sha: null, klient: d.klient_ime || null, predstavlyavasht: redPredstavlyavasht(d.danni.poleta), zaedno: podpisvatZaedno(d.danni.poleta), prez: actor.member?.full_name ?? null, podpis: null, nadpis: "ЧЕРНОВА, НЕ Е ЗА ПОДПИС" });
}

/** Сканът на подписания на хартия, сверен с отпечатъка. */
export async function skanZaEkipa(d: DogovorRed): Promise<{ buf: Buffer; mime: string; ime: string } | null> {
  if (!d.harti_skan_path) return null;
  const buf = await svali(d.harti_skan_path);
  const v = buf && vidSkan(buf);
  if (!buf || !v) return null;
  if (shaBuf(buf) !== d.harti_skan_sha256) throw new Error("сканът не съвпада със записания отпечатък");
  return { buf, mime: v.mime, ime: `${pdfIme(d).replace(/\.pdf$/, "")}-hartia.${v.ext}` };
}

/** Празната бланка за попълване на ръка. */
export async function pdfBlanka(vid: DogovorVid, klient?: KlientVid): Promise<Buffer> {
  const o = obrazec(vid);
  const k = klient && o.klienti.includes(klient) ? klient : o.klienti[0];
  const g = sglobiDogovor(o, { poleta: { klient_vid: k }, spisaci: {} }, { blanka: true });
  return dogovorPdf(g, { nomer: null, sha: null, klient: null, prez: null, podpis: null, blanka: true });
}
