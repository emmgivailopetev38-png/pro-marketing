// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { OBRAZCI } from "./obrazci";
import { PRIMEREN_KONTEKST, primerDanni } from "./obrazci/primer";
import { dogovorPdf, vremeZaList, type PdfKontekst } from "./pdf-document";
import { podpisvatZaedno } from "./pdf";
import { sglobiDogovor } from "./podgotovka-rules";
import { DOGOVOR_VIDOVE } from "./tipove";

vi.mock("server-only", () => ({}));

const K: PdfKontekst = { nomer: "Д-2026-000", sha: "ab".repeat(32), klient: "„Примерна фирма“ ООД", prez: "Петър Примеров", podpis: null };
const stranici = (b: Buffer) => (b.toString("latin1").match(/\/Type \/Page\b(?!s)/g) ?? []).length;
/** Знак, който нашият шрифт няма, пада върху вградения Helvetica и излиза като друг символ. */
const chuzhdShrift = (b: Buffer) => /BaseFont \/Helvetica/.test(b.toString("latin1"));

describe("PDF на договора", () => {
  it.each(DOGOVOR_VIDOVE)("%s: договор и бланка, без липсващи знаци", async (vid) => {
    const o = OBRAZCI[vid];
    const g = sglobiDogovor(o, primerDanni(o, o.klienti[0]), PRIMEREN_KONTEKST);
    const d = await dogovorPdf(g, K);
    const b = await dogovorPdf(sglobiDogovor(o, { poleta: { klient_vid: o.klienti[0] }, spisaci: {} }, { blanka: true }), { ...K, nomer: null, sha: null, klient: null, prez: null, blanka: true });
    for (const x of [d, b]) {
      expect(x.subarray(0, 5).toString()).toBe("%PDF-");
      expect(chuzhdShrift(x)).toBe(false);
    }
  }, 30_000);

  it("подписаният има удостоверителен лист на нова страница; чужд знак в браузъра не чупи", async () => {
    const o = OBRAZCI.ai_instalacia;
    const g = sglobiDogovor(o, primerDanni(o, "targovec"), PRIMEREN_KONTEKST);
    const at = "2026-12-24T13:04:05.000Z";
    const p = await dogovorPdf(g, {
      ...K,
      podpis: { ime: "Иван Примеров", dlazhnost: "управител", imeil: "klient@example.com", ip: "203.0.113.7", ua: "Mozilla/5.0 😀 漢", izpraten_at: at, otvoren_at: at, otvoren_ip: "203.0.113.7", otvoren_ua: "Mozilla/5.0 😀 漢", kod_izpraten_at: at, kod_ip: "203.0.113.7", kod_id: "1", pismo_id: "e-1", saglasie_at: at, saglasie_ip: "203.0.113.7", kachestvo: "законен представител", registar: { data: "2026-12-23", ime: "Иван Примеров", proveril: "Петър Примеров" }, odobrenie: "1", signali: ["проба 漢"], podpisan_at: at, odobren_at: at, saglasia: g.saglasia.map((s) => ({ klyuch: s.klyuch, tekst: s.tekst, prieto: s.zadalzhitelno })) },
    });
    // листът е поне една страница отгоре; свие ли се текстът (застъпени редове), страниците стават по-малко
    expect(stranici(p)).toBeGreaterThan(stranici(await dogovorPdf(g, K)));
    expect(chuzhdShrift(p)).toBe(false);
  }, 30_000);

  it("„само заедно“: всеки вписан има линия за подпис, при един управител нищо не се мени", async () => {
    const o = OBRAZCI.ai_instalacia;
    const d = primerDanni(o, "targovec", { klient_predstavlyavasht: "Иван Петров Примеров, Мария Иванова Примерова" });
    const imena = ["Иван Петров Примеров", "Мария Иванова Примерова"];
    expect(podpisvatZaedno(d.poleta)).toEqual(imena);
    expect(podpisvatZaedno(primerDanni(o, "targovec").poleta)).toEqual([]);
    const f = primerDanni(OBRAZCI.akademia_fl, "fizichesko_lice").poleta;
    expect(podpisvatZaedno(f)).toEqual([]);
    const g = sglobiDogovor(o, d, PRIMEREN_KONTEKST);
    const p = await dogovorPdf(g, { ...K, predstavlyavasht: imena.join(", "), zaedno: imena });
    expect(chuzhdShrift(p)).toBe(false);
    expect(p.length).toBeGreaterThan((await dogovorPdf(g, K)).length);
  }, 30_000);

  it("нищо не се свива: в стиловете няма „flexShrink: 0“ (библиотеката го прави 1), а „render“ има само в шапката и долния ред", () => {
    const kod = readFileSync(new URL("./pdf-document.tsx", import.meta.url), "utf8");
    expect(kod).not.toMatch(/flexShrink: 0\s*[,}]/);
    expect(kod.match(/render=\{/g)).toHaveLength(4);
  });

  it("проверката за липсващи знаци наистина хваща", async () => {
    const o = OBRAZCI.ai_instalacia;
    const g = sglobiDogovor(o, primerDanni(o, "targovec"), PRIMEREN_KONTEKST);
    expect(chuzhdShrift(await dogovorPdf({ ...g, zaglavie: "Договор 漢" }, K))).toBe(true);
  }, 30_000);

  it("часът е по София и по UTC", () => {
    expect(vremeZaList("2026-12-24T13:04:05.000Z")).toBe("24.12.2026 г., 15:04:05 ч. (София) · 2026-12-24 13:04:05 UTC");
    expect(vremeZaList(null)).toBe("няма запис");
  });
});
