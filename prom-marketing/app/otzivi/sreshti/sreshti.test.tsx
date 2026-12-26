import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { SRESHTI_KLIPOVE, SRESHTI_VSICHKI, TOP_6, kuka, nameriKlip } from "@/lib/site/otzivi-sreshti";
import { ZAB, ZAB_TEKST } from "@/lib/site/otzivi-sreshti-zab";

const h = vi.hoisted(() => ({
  nalichni: null as null | string[],
  podpisani: [] as Array<{ path: string; download?: string }>,
  ima: true,
}));

// 22.12.2026: шрифтовете на темата (app/v2/shrift.ts) съществуват само в компилацията на Next
vi.mock("next/font/google", () => {
  const shrift = () => ({ variable: "", className: "" });
  return { Montserrat: shrift, Commissioner: shrift };
});
vi.mock("next/navigation", () => ({
  usePathname: () => "/otzivi/sreshti",
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));
vi.mock("@/lib/site/otzivi-sreshti-media", () => ({
  nalichniKlipove: async () =>
    SRESHTI_KLIPOVE.filter((k) => !h.nalichni || h.nalichni.includes(k.id)).map((k) => ({ ...k, leko: true })),
  nalichenKlip: async (id: string) => {
    const k = nameriKlip(id);
    return k && (!h.nalichni || h.nalichni.includes(id)) ? { ...k, leko: true } : null;
  },
}));
vi.mock("@/lib/team/obuchenie-video", () => ({
  ekipVideoUrl: async (path: string, download?: string) => {
    h.podpisani.push({ path, download });
    return h.ima ? `https://x.supabase.co/storage/v1/object/sign/ekip-video/${path}?token=t` : null;
  },
}));

import OtziviSreshtiPage, { metadata } from "./page";
import OtziviSreshtiKlipPage, { generateMetadata as klipMeta, generateStaticParams } from "./[id]/page";
import OtziviSreshtiGrupaPage from "./grupa/[kluch]/page";
import { GET } from "./media/[fail]/route";

beforeEach(() => {
  h.nalichni = null;
  h.podpisani = [];
  h.ima = true;
});

const vidimTekst = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&quot;|&#x27;|&amp;/g, " ");

function chist(html: string) {
  // 22.12.2026: менюто и футърът са общите за сайта (там е адресът на нашата фирма, Пловдив),
  // затова забраненото се търси в съдържанието на страницата.
  const main = html.match(/<main[\s\S]*<\/main>/)?.[0];
  expect(main).toBeTruthy();
  const sadarzhanie = vidimTekst(main!);
  expect(sadarzhanie).not.toMatch(ZAB);
  expect(sadarzhanie).not.toMatch(ZAB_TEKST);
  const t = vidimTekst(html);
  expect(t).toContain("petevai.com");
  expect(t).toContain("promarketing.pw");
}

describe("/otzivi/sreshti", () => {
  it("Топ 6 и всички видими по групи, без предварително теглене на видео, с честния ред и бутона за час", async () => {
    const html = renderToStaticMarkup(await OtziviSreshtiPage());
    expect(html.match(/<article id="/g)).toHaveLength(64);
    expect(html.match(/<video /g)).toHaveLength(64 + 6);
    expect(html).not.toMatch(/autoplay|preload="(auto|metadata)"/i);
    expect(html.match(/preload="none"/g)).toHaveLength(70);
    expect(html).toContain('href="#g-terapevt"');
    expect(html).toContain('src="/otzivi/sreshti/media/krediten-konsultant-00-otziv.mp4"');
    expect(html).toContain('src="/otzivi-sreshti/krediten-konsultant-00-otziv.jpg"');
    expect(html).toContain('href="/booking?v=otzivi-sreshti"');
    expect(html).toContain("гласът им е променен");
    // отгоре: броят хора, как са подбрани, строителят пръв, бутонът веднага след топа, после групите
    const mesta = ["14 души · 7 от тях клиенти и курсисти", "Клиповете са подбрани от нас.", `media/${TOP_6[0]}.mp4`, "Запиши си безплатна консултация", 'href="#g-terapevt"', 'id="g-krediten-konsultant"'].map((t) => html.indexOf(t));
    expect(mesta.every((m) => m > 0)).toBe(true);
    expect(mesta).toEqual([...mesta].sort((a, b) => a - b));
    for (const k of SRESHTI_VSICHKI.filter((x) => x.skrit)) expect(html, k.id).not.toContain(k.id);
    chist(html);
  });

  it("noindex и картинка за Viber", () => {
    expect(metadata.robots).toEqual({ index: false, follow: false });
    const img = (metadata.openGraph?.images as Array<{ url: string }>)[0];
    expect(img.url).toMatch(/^\/otzivi-sreshti\/[a-z0-9-]+\.jpg$/);
  });

  it("клип без файл в бъкета не се показва", async () => {
    h.nalichni = [SRESHTI_KLIPOVE[0].id, SRESHTI_KLIPOVE[1].id];
    const html = renderToStaticMarkup(await OtziviSreshtiPage());
    expect(html.match(/<article id="/g)).toHaveLength(2);
    expect(html.match(/<video /g)).toHaveLength(3); // единият е и в топа
  });
});

describe("/otzivi/sreshti/<клип> и /grupa/<група>", () => {
  it("един клип голям + „виж и останалите“; OG от етикета и куката", async () => {
    const id = "terapevt-01-otziv";
    const html = renderToStaticMarkup(await OtziviSreshtiKlipPage({ params: Promise.resolve({ id }) }));
    expect(html).toContain("Виж и останалите");
    expect(html).toContain('href="/otzivi/sreshti/grupa/terapevt"');
    chist(html);
    const m = await klipMeta({ params: Promise.resolve({ id }) });
    expect(m.robots).toEqual({ index: false, follow: false });
    expect(String(m.description)).toContain(SRESHTI_KLIPOVE.find((k) => k.id === id)!.citati[0]);
    expect((m.openGraph?.images as Array<{ url: string }>)[0].url).toBe(`/otzivi-sreshti/${id}.jpg`);
    expect(generateStaticParams()).toHaveLength(70);
  });

  it("скрит клип: прекият адрес работи, картата във Viber носи думите на човека", async () => {
    const id = "terapevt-05-posledovateli-bez-pari";
    const params = Promise.resolve({ id });
    expect(renderToStaticMarkup(await OtziviSreshtiKlipPage({ params }))).toContain(`/otzivi/sreshti/media/${id}.mp4`);
    const k = nameriKlip(id)!;
    const opis = String((await klipMeta({ params })).description);
    expect(opis).toBe(`„${kuka(k)}“`);
    expect(opis).not.toContain(k.citati[0]);
  });

  it("непознат клип или клип без файл → 404", async () => {
    await expect(OtziviSreshtiKlipPage({ params: Promise.resolve({ id: "nyama" }) })).rejects.toThrow("NEXT_NOT_FOUND");
    h.nalichni = [];
    await expect(OtziviSreshtiKlipPage({ params: Promise.resolve({ id: "terapevt-01-otziv" }) })).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("групата показва само своите", async () => {
    const html = renderToStaticMarkup(await OtziviSreshtiGrupaPage({ params: Promise.resolve({ kluch: "kolegi" }) }));
    expect(html.match(/<article id="/g)).toHaveLength(3);
    chist(html);
  });
});

describe("/otzivi/sreshti/media/<файл>", () => {
  const get = (fail: string, q = "") => GET(new Request(`https://promarketing.pw/otzivi/sreshti/media/${fail}${q}`), { params: Promise.resolve({ fail }) });

  it("чужд път → 404, без да се пита бъкетът", async () => {
    for (const f of ["obuchenie-crm.mp4", "otziv-kati-9x16.mp4", "..%2Fobuchenie-crm.mp4", "krediten-konsultant-00-otziv.jpg"]) {
      expect((await get(f)).status, f).toBe(404);
    }
    expect(h.podpisani).toHaveLength(0);
  });

  it("клип от списъка → 302 към подписания линк; ?svali=1 → с име на кирилица", async () => {
    const r = await get("krediten-konsultant-00-otziv-leko.mp4", "?svali=1");
    expect(r.status).toBe(302);
    expect(r.headers.get("location")).toContain("/ekip-video/otzivi-sreshti/krediten-konsultant-00-otziv-leko.mp4");
    expect(h.podpisani[0]).toEqual({
      path: "otzivi-sreshti/krediten-konsultant-00-otziv-leko.mp4",
      download: "Отзив от среща · кредитен консултант 1.mp4",
    });
    const v = await get("krediten-konsultant-00-otziv.mp4");
    expect(v.status).toBe(302);
    expect(h.podpisani[1].download).toBeUndefined();
  });

  it("файлът го няма в бъкета → 404", async () => {
    h.ima = false;
    expect((await get("krediten-konsultant-00-otziv.mp4")).status).toBe(404);
  });
});
