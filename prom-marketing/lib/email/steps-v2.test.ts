import { describe, it, expect } from "vitest";
import {
  D_9DUMI_FIRMA,
  S1B_ISTORIYA,
  S1_DOKAZATELSTVA,
  TRACK_NEYAVIL_FIRMA,
  TRACK_NE_VDIGNA_FIRMA,
  WARM_PROOF_FIRMA,
  W_KRAJ_FIRMA,
  temaSIme,
} from "./steps-firmi-v2";
import {
  D_9DUMI_PROGRAMA,
  PROGRAMA_COLD,
  PROGRAMA_WARM,
  TRACK_GOVORILI_PROGRAMA,
  TRACK_NEYAVIL_PROGRAMA,
  TRACK_NE_VDIGNA_PROGRAMA,
  W_KRAJ_PROGRAMA,
} from "./steps-programa";
import { VIDEOS_FIRMI, VIDEOS_PROGRAMA } from "./dokazatelstva";
import { LEAD_SEQUENCE, VOICE_LEAD_SEQUENCE, firstStepForForm, KURS_FORM_IDS, NARACHNIK_FORM_IDS } from "./lead-steps";
import { ALL_WARM_STEPS, WARM_SEQUENCE } from "./warm-steps";
import {
  BOOKING_URL,
  KONSULTACIA_URL,
  bookingLink,
  signature,
  signatureText,
  type BuildCtx,
  type SequenceStep,
} from "./sequence-layout";

const CTX_F: BuildCtx = {
  contactId: "abc12345-0000-0000-0000-000000000000",
  produkt: "ai_avtomatizacii",
  unsubscribeUrl: "https://www.promarketing.pw/api/email/unsubscribe?c=x&t=y",
};
const CTX_P: BuildCtx = {
  contactId: "def67890-0000-0000-0000-000000000000",
  produkt: "programa",
  unsubscribeUrl: "https://www.promarketing.pw/api/email/unsubscribe?c=x&t=y",
  consentUrl: "https://www.promarketing.pw/api/email/saglasie?c=x&t=y",
};

const FIRMI: SequenceStep[] = [
  S1_DOKAZATELSTVA,
  S1B_ISTORIYA,
  ...TRACK_NE_VDIGNA_FIRMA,
  ...TRACK_NEYAVIL_FIRMA,
  ...WARM_PROOF_FIRMA,
  D_9DUMI_FIRMA,
  W_KRAJ_FIRMA,
];
const PROGRAMA: SequenceStep[] = [
  ...PROGRAMA_COLD,
  ...TRACK_GOVORILI_PROGRAMA,
  ...TRACK_NE_VDIGNA_PROGRAMA,
  ...TRACK_NEYAVIL_PROGRAMA,
  ...PROGRAMA_WARM,
  D_9DUMI_PROGRAMA,
  W_KRAJ_PROGRAMA,
];
const ALL: { step: SequenceStep; ctx: BuildCtx; aud: "🏢" | "🎓" }[] = [
  ...FIRMI.map((step) => ({ step, ctx: CTX_F, aud: "🏢" as const })),
  ...PROGRAMA.map((step) => ({ step, ctx: CTX_P, aud: "🎓" as const })),
];

/** Писмата от 9 думи: тема = името, един въпрос, без линк. */
const DEVET_DUMI = new Set(["t_nv_f4", "t_ny_f3", "d_9dumi_f", "g5_9dumi", "t_nv_p4", "t_ny_p3", "d_9dumi_p"]);
const KRAJ = new Set(["w_kraj_f", "w_kraj_p"]);

/** Тялото без подписа: подписът (и правният ред) е общ и не е работа на текстовете. */
function body(step: SequenceStep, ctx: BuildCtx, name: string | null = null): { html: string; text: string } {
  const { html, text } = step.build(name, ctx);
  const sig = signature(ctx);
  const sigT = signatureText(ctx);
  const hi = html.indexOf(sig);
  const ti = text.lastIndexOf(sigT);
  expect(hi, `${step.key}: HTML без подписа`).toBeGreaterThan(0);
  expect(ti, `${step.key}: текстът без подписа`).toBeGreaterThan(0);
  return { html: html.slice(0, hi), text: text.slice(0, ti) };
}

function count(hay: string, needle: string): number {
  return hay.split(needle).length - 1;
}

const DASHES = /[—–]/;

describe("писмата v2 · всяко се сглобява", () => {
  it.each(ALL.map((a) => [a.step.key + (a.step.variant ? `/${a.step.variant}` : ""), a] as const))(
    "%s: с име и без име, HTML и текст, подписът накрая",
    (_k, { step, ctx }) => {
      for (const name of [null, "Иван"]) {
        const { html, text } = step.build(name, ctx);
        expect(html.length).toBeGreaterThan(200);
        expect(text.length).toBeGreaterThan(100);
        expect(text.endsWith(signatureText(ctx))).toBe(true);
        expect(text.startsWith(name ? `Здравей, ${name},` : "Здравей,")).toBe(true);
        expect(html).toContain(name ? `Здравей, ${name},` : "Здравей,");
      }
    }
  );

  it("името се ескейпва в HTML, а в текста стои както е", () => {
    for (const { step, ctx } of ALL) {
      const { html, text } = step.build("<b>", ctx);
      expect(html).toContain("Здравей, &lt;b&gt;,");
      expect(html).not.toContain("Здравей, <b>,");
      expect(text.startsWith("Здравей, <b>,")).toBe(true);
    }
  });
});

describe("писмата v2 · правилата за текста", () => {
  it("без дълго и средно тире в темите и в тялото (bg-ne-kato-ai)", () => {
    for (const { step, ctx } of ALL) {
      const { html, text } = body(step, ctx, "Иван");
      expect(step.subject, `${step.key}: темата`).not.toMatch(DASHES);
      expect(temaSIme(step, "Иван"), `${step.key}: темата с име`).not.toMatch(DASHES);
      expect(html, `${step.key}: HTML`).not.toMatch(DASHES);
      expect(text, `${step.key}: текст`).not.toMatch(DASHES);
    }
  });

  it("никъде „да се чуем ли“", () => {
    for (const { step, ctx } of ALL) {
      const { html, text } = step.build("Иван", ctx);
      expect(`${step.subject} ${html} ${text}`.toLowerCase()).not.toContain("да се чуем ли");
    }
  });

  it("темите: без „БЕЗПЛАТНО“, „!!!“, суми и фалшиви Re:/Fwd:", () => {
    for (const { step } of ALL) {
      const s = step.subject;
      expect(s.toLowerCase()).not.toContain("безплатн");
      expect(s).not.toContain("!!!");
      expect(s).not.toContain("€");
      expect(s).not.toMatch(/\bпари\b/i);
      expect(s).not.toMatch(/^(re|fwd?|отг)\s*:/i);
    }
  });

  it("🎓: без обещания за доход и без суми", () => {
    const zabraneni = ["гарантир", "лесни пари", "втора заплата", "пасивен доход", "доход", "€", "заплат"];
    for (const step of PROGRAMA) {
      const { html, text } = body(step, CTX_P, "Иван");
      const all = `${step.subject}\n${html}\n${text}`.toLowerCase();
      for (const z of zabraneni) expect(all, `${step.key}: „${z}“`).not.toContain(z);
    }
  });

  it("клиентът с хранителния магазин не е в нито едно писмо (няма разрешение)", () => {
    for (const { step, ctx } of ALL) {
      const { html, text } = body(step, ctx);
      expect(`${html}${text}`.toLowerCase()).not.toMatch(/магазин(а|ът)? за храни|хранителн|magazin\.mp4/);
    }
  });

  it("строителят е без име и фирма", () => {
    for (const { step, ctx } of ALL) {
      const { html, text } = body(step, ctx);
      expect(`${html}${text}`).not.toMatch(/Homers|Йовчев|Иван Йовчев/);
    }
  });
});

describe("писмата v2 · линкът за записване", () => {
  it("всяко писмо без 9-те думи има точно един линк за записване с ключа си", () => {
    for (const { step, ctx } of ALL) {
      if (DEVET_DUMI.has(step.key)) continue;
      const link = bookingLink(ctx, step.key);
      const { html, text } = body(step, ctx, "Иван");
      expect(count(html, `href="${link}"`), `${step.key}: HTML`).toBe(1);
      expect(count(text, link), `${step.key}: текст`).toBe(1);
    }
  });

  it("🏢 води към /booking, 🎓 към /konsultacia, дори двигателят да не подаде продукта", () => {
    for (const step of FIRMI.filter((s) => !DEVET_DUMI.has(s.key))) {
      const { text } = step.build(null, { contactId: "x" });
      expect(text).toContain(`${BOOKING_URL}?v=${step.key}`);
      expect(text).not.toContain(KONSULTACIA_URL);
    }
    for (const step of PROGRAMA.filter((s) => !DEVET_DUMI.has(s.key))) {
      const { text } = step.build(null, { contactId: "x" });
      expect(text).toContain(`${KONSULTACIA_URL}?v=${step.key}`);
      expect(text).not.toContain(`${BOOKING_URL}?`);
    }
  });

  it("всяко писмо без 9-те думи и без „да продължа ли“ има P.S.", () => {
    for (const { step, ctx } of ALL) {
      if (DEVET_DUMI.has(step.key) || KRAJ.has(step.key)) continue;
      expect(body(step, ctx).text, step.key).toContain("P.S. ");
    }
  });

  it("най-много една видео карта на писмо", () => {
    for (const { step, ctx } of ALL) {
      expect(count(body(step, ctx).html, "/otzivi/email/"), step.key).toBeLessThanOrEqual(1);
    }
  });
});

describe("писмата от 9 думи и краят", () => {
  const devet = ALL.filter((a) => DEVET_DUMI.has(a.step.key));

  it("всичките 7 са тук", () => {
    expect(devet.map((a) => a.step.key).sort()).toEqual([...DEVET_DUMI].sort());
  });

  it("без линк и без картинка преди подписа, един въпрос", () => {
    for (const { step, ctx } of devet) {
      const { html, text } = body(step, ctx, "Иван");
      expect(html, step.key).not.toContain("http");
      expect(text, step.key).not.toContain("http");
      expect(html, step.key).not.toContain("<img");
      expect(count(text, "?"), step.key).toBe(1);
      expect(text.trim().endsWith("?"), step.key).toBe(true);
      expect(step.kind).toBe("ИЗХОД");
    }
  });

  it("темата е името, без име е „Здравей“", () => {
    for (const { step } of devet) {
      expect(temaSIme(step, "Иван")).toBe("Иван");
      expect(temaSIme(step, null)).toBe("Здравей");
      expect(temaSIme(step, "  ")).toBe("Здравей");
    }
  });

  it("„да продължа ли да ти пиша?“ носи името отпред", () => {
    for (const step of [W_KRAJ_FIRMA, W_KRAJ_PROGRAMA]) {
      expect(temaSIme(step, "Иван")).toBe("Иван, да продължа ли да ти пиша?");
      expect(temaSIme(step, null)).toBe("Да продължа ли да ти пиша?");
    }
  });

  it("другите теми не се пипат", () => {
    expect(temaSIme(S1B_ISTORIYA, "Иван")).toBe(S1B_ISTORIYA.subject);
  });
});

describe("писмата v2 · ключовете и сроковете", () => {
  it("ключовете са уникални в новите писма", () => {
    const keys = ALL.map((a) => a.step.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("не се бият със старите писма; единственото общо е слотът s1_lichno (вариант)", () => {
    const stari = new Set(
      [
        ...LEAD_SEQUENCE,
        ...VOICE_LEAD_SEQUENCE,
        firstStepForForm([...NARACHNIK_FORM_IDS][0]),
        firstStepForForm([...KURS_FORM_IDS][0]),
        ...ALL_WARM_STEPS,
        ...WARM_SEQUENCE,
      ].map((s) => s.key)
    );
    const obshti = ALL.map((a) => a.step).filter((s) => stari.has(s.key));
    expect(obshti.map((s) => s.key)).toEqual(["s1_lichno"]);
    expect(obshti[0].variant).toBe("dokazatelstva");
  });

  it("сроковете са като в рамката", () => {
    expect(PROGRAMA_COLD.map((s) => s.afterDays)).toEqual([0, 1, 3, 6, 10]);
    expect(PROGRAMA_WARM.map((s) => s.afterDays)).toEqual([7, 14, 21, 28, 35, 42, 49, 56]);
    expect(TRACK_NE_VDIGNA_FIRMA.map((s) => s.gapDays)).toEqual([0, 2, 3, 5]);
    expect(TRACK_NEYAVIL_FIRMA.map((s) => s.gapDays)).toEqual([0, 2, 4]);
    expect(TRACK_NE_VDIGNA_PROGRAMA.map((s) => s.gapDays)).toEqual([0, 2, 3, 5]);
    expect(TRACK_NEYAVIL_PROGRAMA.map((s) => s.gapDays)).toEqual([0, 2, 4]);
    expect(TRACK_GOVORILI_PROGRAMA.map((s) => s.gapDays)).toEqual([0, 3]);
    expect([S1_DOKAZATELSTVA.afterDays, S1B_ISTORIYA.afterDays]).toEqual([0, 1]);
    expect(S1_DOKAZATELSTVA.key).toBe("s1_lichno");
    expect(D_9DUMI_FIRMA.kind).toBe("ИЗХОД");
    expect(W_KRAJ_PROGRAMA.kind).toBe("ИЗХОД");
  });
});

describe("видео доказателствата", () => {
  it("всяко има кой, ред и alt; без тирета и без HTML знаци", () => {
    for (const v of [...VIDEOS_FIRMI, ...VIDEOS_PROGRAMA]) {
      expect(v.who.length).toBeGreaterThan(3);
      expect(v.line.length).toBeGreaterThan(20);
      expect(v.alt.length).toBeGreaterThan(10);
      expect(`${v.who}${v.line}${v.alt}`).not.toMatch(DASHES);
      expect(v.line).not.toMatch(/[<>&]/);
    }
  });

  it("числата са дословно от файла с отзивите", () => {
    const [stroitel, ivo, neli] = VIDEOS_FIRMI;
    expect(stroitel.line).toContain("50-60");
    expect(stroitel.line).toContain("по неговите думи");
    expect(ivo.line).toContain("„В момента времето е сведено до под две минути.“");
    expect(neli.line).toContain("„Определено много по-бързо стават нещата.“");
    expect(VIDEOS_PROGRAMA[0].line).toContain("278 000");
  });
});
