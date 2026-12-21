import { z } from "zod";

/**
 * Проверката на тялото към POST /api/demo/protokol/pdf. Таваните пазят
 * маршрута: Vercel приема до 4,5 MB, снимката е ≤ 1280 px JPEG (~150–400 KB),
 * подписите са PNG от по няколко десетки KB.
 */
const tekst = (max: number) => z.string().max(max);
const ymd = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const iso = z
  .string()
  .max(40)
  .refine((v) => !Number.isNaN(Date.parse(v)), "невалидна дата");
const png = z
  .string()
  .max(450_000)
  .regex(/^data:image\/png;base64,[A-Za-z0-9+/]+=*$/);
const jpeg = z
  .string()
  .max(3_200_000)
  .regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/);

const zapisProverka = z.object({
  status: z.enum(["ok", "npr", "zab"]).nullable(),
  zabelezhka: tekst(600),
  podtochki: z.record(tekst(40), z.enum(["ok", "npr"])).optional(),
});

const vazel = z.object({
  broi: z.number().int().min(0).max(100_000),
  marka: tekst(80),
  mesto: tekst(200),
});

export const protokolShema = z.object({
  versia: z.literal(1),
  sadarzhanie: z.object({
    firma: tekst(40),
    nomer: z.number().int().min(1).max(999_999),
    datum: ymd,
    vid: z.enum(["1M", "3M", "GO"]),
    obekt: z.object({
      id: tekst(80),
      ime: tekst(160).min(1),
      vazlozhitel: tekst(160),
      eik: tekst(20),
      adres: tekst(200),
      litseZaKontakt: tekst(120),
      telefon: tekst(40),
      email: tekst(120),
      dogovor: tekst(80),
      tsentrala: tekst(120),
      imaPozharogasitelna: z.boolean(),
      tsentralaPozharogasitelna: tekst(120),
    }),
    proverki: z.record(tekst(40), zapisProverka),
    pozharogasitelna: zapisProverka,
    vazli: z.object({ PT: vazel, POD: vazel, SV: vazel, RB: vazel }),
    sistemataRaboti: z.enum(["normalno", "neizpravnosti"]),
    zabelezhki: tekst(2000),
    sledvashto: ymd,
    snimka: jpeg.nullable(),
    tehnik: z.object({ id: tekst(60), ime: tekst(120) }),
    podpisalVazlozhitel: tekst(120).min(1),
  }),
  podpisVazlozhitel: png,
  podpisIzpalnitel: png,
  sazdadenNa: iso,
  odit: z.object({
    hash: z.string().regex(/^[0-9a-f]{64}$/),
    ustroistvo: tekst(120),
    vazlozhitel: z.object({ vreme: iso, nachin: z.enum(["ekran", "telefon"]) }),
    izpalnitel: z.object({ vreme: iso, avtomatichen: z.boolean() }),
  }),
});
