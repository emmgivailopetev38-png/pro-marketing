import { describe, expect, it } from "vitest";
import {
  GLAVEN_ORIGIN,
  UEBINAR_ORIGIN,
  UEBINAR_PIXEL_ID,
  KONSULTACIA_URL,
  isUebinarHost,
  konsultaciaKamUebinar,
  podaraciRewrite,
  uebinarHostAction,
} from "./domen";

describe("ivailopetev.com — домейнът на уебинара", () => {
  it("разпознава домейна с и без www, с порт и с главни букви", () => {
    expect(isUebinarHost("ivailopetev.com")).toBe(true);
    expect(isUebinarHost("www.ivailopetev.com")).toBe(true);
    expect(isUebinarHost("IvailoPetev.com:443")).toBe(true);
    expect(isUebinarHost("promarketing.pw")).toBe(false);
    expect(isUebinarHost("evil-ivailopetev.com")).toBe(false);
    expect(isUebinarHost(null)).toBe(false);
  });

  it("началната страница показва лендинга и пази UTM и fbclid", () => {
    expect(uebinarHostAction("ivailopetev.com", "/")).toEqual({ kind: "rewrite", to: "/na-zhivo" });
    expect(uebinarHostAction("ivailopetev.com", "/", "?utm_source=fb&fbclid=abc")).toEqual({
      kind: "rewrite",
      to: "/na-zhivo?utm_source=fb&fbclid=abc",
    });
  });

  it("/na-zhivo на новия домейн отива на чистия адрес", () => {
    expect(uebinarHostAction("ivailopetev.com", "/na-zhivo", "?a=1")).toEqual({
      kind: "redirect",
      to: `${UEBINAR_ORIGIN}/?a=1`,
      status: 307,
    });
  });

  it("www отива на домейна без www", () => {
    expect(uebinarHostAction("www.ivailopetev.com", "/", "?x=1")).toEqual({
      kind: "redirect",
      to: `${UEBINAR_ORIGIN}/?x=1`,
      status: 308,
    });
  });

  it("формата и файловете на Next минават, останалите страници са на основния сайт", () => {
    expect(uebinarHostAction("ivailopetev.com", "/api/uebinar/register")).toEqual({ kind: "next" });
    expect(uebinarHostAction("ivailopetev.com", "/_next/data/x.json")).toEqual({ kind: "next" });
    // иконите и манифестът на уебинара остават на домейна (не отиват на promarketing.pw)
    expect(uebinarHostAction("ivailopetev.com", "/ivailo/manifest.webmanifest")).toEqual({ kind: "next" });
    expect(uebinarHostAction("ivailopetev.com", "/ivailo/ikona.ico")).toEqual({ kind: "next" });
    // кратките линкове: /viber → Viber канала; /vlez → страницата за влизане на Notifier
    expect(uebinarHostAction("ivailopetev.com", "/viber")).toMatchObject({ kind: "redirect", status: 307 });
    expect((uebinarHostAction("ivailopetev.com", "/viber") as { to: string }).to).toContain("invite.viber.com");
    expect(uebinarHostAction("ivailopetev.com", "/vlez")).toEqual({ kind: "redirect", to: "https://notifierbg.com/bg/join/xzwxpbyr", status: 307 });
    // ?email=… се предава към Notifier — страницата предпопълва имейла (Алекс, 29.11.2026)
    expect(uebinarHostAction("ivailopetev.com", "/vlez", "?email=ivan%40abv.bg")).toEqual({
      kind: "redirect",
      to: "https://notifierbg.com/bg/join/xzwxpbyr?email=ivan%40abv.bg",
      status: 307,
    });
    // /razgovor (лентата „Запишете си разговор“ в презентацията) → чистата страница с календара, UTM-ите остават
    expect(uebinarHostAction("ivailopetev.com", "/razgovor")).toEqual({ kind: "rewrite", to: "/na-zhivo/razgovor" });
    expect(uebinarHostAction("ivailopetev.com", "/razgovor/", "?utm_source=uebinar")).toEqual({
      kind: "rewrite",
      to: "/na-zhivo/razgovor?utm_source=uebinar",
    });
    // Вътрешният път се връща на чистия адрес (както при /podaraci).
    expect(uebinarHostAction("ivailopetev.com", "/na-zhivo/razgovor")).toEqual({
      kind: "redirect",
      to: "https://ivailopetev.com/razgovor",
      status: 307,
    });
    const kal = uebinarHostAction("ivailopetev.com", "/kalendar") as { kind: string; to: string };
    expect(kal.kind).toBe("redirect");
    expect(kal.to).toMatch(/^https:\/\/calendar\.google\.com\/calendar\/render\?/);
    expect(uebinarHostAction("ivailopetev.com", "/admin")).toEqual({
      kind: "redirect",
      to: `${GLAVEN_ORIGIN}/admin`,
      status: 307,
    });
    expect(uebinarHostAction("ivailopetev.com", "/privacy", "?q=1")).toEqual({
      kind: "redirect",
      to: `${GLAVEN_ORIGIN}/privacy?q=1`,
      status: 307,
    });
  });

  it("подаръците са на ivailopetev.com/podaraci (вътре — /na-zhivo/podaraci)", () => {
    expect(uebinarHostAction("ivailopetev.com", "/podaraci")).toEqual({ kind: "rewrite", to: "/na-zhivo/podaraci" });
    expect(uebinarHostAction("ivailopetev.com", "/podaraci/", "?utm_source=zoom")).toEqual({
      kind: "rewrite",
      to: "/na-zhivo/podaraci?utm_source=zoom",
    });
    expect(uebinarHostAction("ivailopetev.com", "/podaraci/test")).toEqual({ kind: "rewrite", to: "/na-zhivo/podaraci/test" });
    expect(uebinarHostAction("ivailopetev.com", "/na-zhivo/podaraci/ceni", "?a=1")).toEqual({
      kind: "redirect",
      to: `${UEBINAR_ORIGIN}/podaraci/ceni?a=1`,
      status: 307,
    });
    expect(uebinarHostAction("ivailopetev.com", "/na-zhivo/podaraci")).toEqual({
      kind: "redirect",
      to: `${UEBINAR_ORIGIN}/podaraci`,
      status: 307,
    });
    // Само точният път — /podaracix не е подарък.
    expect(uebinarHostAction("ivailopetev.com", "/podaracix")).toEqual({
      kind: "redirect",
      to: `${GLAVEN_ORIGIN}/podaracix`,
      status: 307,
    });
  });

  it("на другите адреси /podaraci… също води до подаръците", () => {
    expect(podaraciRewrite("/podaraci")).toBe("/na-zhivo/podaraci");
    expect(podaraciRewrite("/podaraci/danaci", "?x=1")).toBe("/na-zhivo/podaraci/danaci?x=1");
    expect(podaraciRewrite("/")).toBeNull();
    expect(podaraciRewrite("/na-zhivo/podaraci")).toBeNull();
    expect(podaraciRewrite("/podaracix")).toBeNull();
  });

  it("стратегическият разговор е на ivailopetev.com/konsultacia (вътре — /na-zhivo/konsultacia)", () => {
    expect(KONSULTACIA_URL).toBe("https://ivailopetev.com/konsultacia");
    expect(uebinarHostAction("ivailopetev.com", "/konsultacia")).toEqual({ kind: "rewrite", to: "/na-zhivo/konsultacia" });
    // UTM-ите и fbclid от рекламата остават
    expect(uebinarHostAction("ivailopetev.com", "/konsultacia/", "?utm_source=fb&fbclid=x")).toEqual({
      kind: "rewrite",
      to: "/na-zhivo/konsultacia?utm_source=fb&fbclid=x",
    });
    // Вътрешният път се връща на чистия адрес.
    expect(uebinarHostAction("ivailopetev.com", "/na-zhivo/konsultacia", "?utm_source=t")).toEqual({
      kind: "redirect",
      to: "https://ivailopetev.com/konsultacia?utm_source=t",
      status: 307,
    });
    expect(uebinarHostAction("ivailopetev.com", "/na-zhivo/konsultacia/")).toEqual({
      kind: "redirect",
      to: "https://ivailopetev.com/konsultacia",
      status: 307,
    });
    // www първо отива без www, после горното
    expect(uebinarHostAction("www.ivailopetev.com", "/konsultacia", "?a=1")).toEqual({
      kind: "redirect",
      to: "https://ivailopetev.com/konsultacia?a=1",
      status: 308,
    });
    // Томболата (/podaraci/konsultacia) и /programa не се пипат.
    expect(uebinarHostAction("ivailopetev.com", "/podaraci/konsultacia")).toEqual({ kind: "rewrite", to: "/na-zhivo/podaraci/konsultacia" });
    expect(uebinarHostAction("ivailopetev.com", "/programa")).toEqual({ kind: "redirect", to: `${GLAVEN_ORIGIN}/programa`, status: 307 });
    expect(uebinarHostAction("ivailopetev.com", "/konsultaciax")).toEqual({ kind: "redirect", to: `${GLAVEN_ORIGIN}/konsultaciax`, status: 307 });
  });

  it("promarketing.pw/konsultacia пренасочва към ivailopetev.com/konsultacia — само на истинския домейн", () => {
    expect(konsultaciaKamUebinar("promarketing.pw", "/konsultacia", "?utm_source=t&fbclid=x")).toBe(
      "https://ivailopetev.com/konsultacia?utm_source=t&fbclid=x"
    );
    expect(konsultaciaKamUebinar("www.promarketing.pw", "/konsultacia/")).toBe("https://ivailopetev.com/konsultacia");
    expect(konsultaciaKamUebinar("PROMARKETING.PW:443", "/konsultacia")).toBe("https://ivailopetev.com/konsultacia");
    // preview-тата и localhost показват страницата си
    expect(konsultaciaKamUebinar("pro-marketing-git-x.vercel.app", "/konsultacia")).toBeNull();
    expect(konsultaciaKamUebinar("localhost:3000", "/konsultacia")).toBeNull();
    expect(konsultaciaKamUebinar(null, "/konsultacia")).toBeNull();
    // другите страници — не
    expect(konsultaciaKamUebinar("promarketing.pw", "/programa")).toBeNull();
    expect(konsultaciaKamUebinar("promarketing.pw", "/")).toBeNull();
    expect(konsultaciaKamUebinar("promarketing.pw", "/konsultacia/x")).toBeNull();
    expect(konsultaciaKamUebinar("promarketing.pw", "/podaraci/konsultacia")).toBeNull();
  });

  it("пикселът на уебинара е само цифри (влиза в скрипт на страницата)", () => {
    expect(UEBINAR_PIXEL_ID).toMatch(/^\d{15,17}$/);
  });
});
