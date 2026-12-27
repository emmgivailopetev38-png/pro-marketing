/* ---------------------------------------------------------------------------
   Какво праща прозорецът на чата към POST /api/chatbot/message.

   Отговорът вече е на екрана: двигателят върви в браузъра. Заявката е само за
   дневника (/admin/chatbots) и за картона на човека. Сървърът смята отговора
   наново със същия двигател, затова на текст от браузъра не се вярва.
--------------------------------------------------------------------------- */

import { z } from "zod";
import { DEMO_BRANSHOVE, type DemoBransh } from "@/lib/site/priziv";
import { KLUCH2_RE, NAI_DALAG_KLUCH, OTP_RE, TEMA_RE, VODACH_RE } from "./umen/kluchove";
import { NAI_DRUGI, NAI_PAK, NAI_TEMA_NA } from "./umen/sastoyanie";
import { ASPEKTI_SPISAK } from "./umen/temi";

const BRANSHOVE = Object.keys(DEMO_BRANSHOVE) as [DemoBransh, ...DemoBransh[]];

/**
 * Натиснат бутон с действие. Записва се в дневника, отговор няма.
 *   zapisvane = отвори записването · forma = отвори „остави телефон“ ·
 *   vrazka = отвори страница или телефон · liid = формата е изпратена успешно
 */
export const SABITIYA = ["zapisvane", "forma", "vrazka", "liid"] as const;
export type Sabitie = (typeof SABITIYA)[number];

const NAI_DALAG_ADRES = 2000;

export const sastoyanieSchema = z.object({
  posledno: z.string().max(60).nullable(),
  bransh: z.enum(BRANSHOVE).nullable(),
  nerazbrani: z.number().int().min(0).max(1000),
  // Паметта на обвивката. Грешно поле отпада само, а записът остава: дневникът и отказът не бива да се губят заради него.
  tema: z.string().max(NAI_DALAG_KLUCH).regex(TEMA_RE).optional().catch(undefined),
  temaNa: z.number().int().min(1).max(NAI_TEMA_NA).optional().catch(undefined),
  temaOt: z.literal("s").optional().catch(undefined),
  aspekt: z.enum(ASPEKTI_SPISAK).optional().catch(undefined),
  drugi: z.array(z.string().max(NAI_DALAG_KLUCH).regex(KLUCH2_RE)).max(NAI_DRUGI).optional().catch(undefined),
  pak: z.number().int().min(1).max(NAI_PAK).optional().catch(undefined),
  otp: z.string().regex(OTP_RE).optional().catch(undefined),
  vodach: z.string().max(NAI_DALAG_KLUCH).regex(VODACH_RE).optional().catch(undefined),
});

export const chatZapisSchema = z.object({
  sessionId: z.string().min(8).max(64),
  /** Написаното от човека или текстът на натиснатия бутон. */
  message: z.string().min(1).max(4000),
  /** Бутон с ключ на намерение: отговаря се направо с него. */
  kam: z.string().max(60).optional(),
  /** Бутон с действие. Има ли го, отговор не се смята. */
  sabitie: z.enum(SABITIYA).optional(),
  /** Състоянието на разговора ПРЕДИ това съобщение. Без него се смята от начало. */
  sastoyanie: sastoyanieSchema.optional(),
  /** Прозорец с обвивката „umen“. Старият кеширан прозорец не праща `v` и за него всичко е както преди. */
  v: z.literal(2).optional(),
  /** Браузърът е отговорил „тихо“: човекът вече е отказал да го търсим (Razgovor.otkazal). */
  tiho: z.literal(true).optional(),
  visitor: z
    .object({
      name: z.string().max(120).optional(),
      email: z.email().optional(),
      phone: z.string().max(40).optional(),
    })
    .optional(),
  /**
   * Само за справка, затова никога не отхвърля съобщението: кешираният стар прозорец праща целия
   * адрес, а рекламните опашки минават 2000 знака. Каквото не е http(s), се изхвърля.
   */
  sourceUrl: z
    .string()
    .optional()
    .transform((u) => {
      if (!u || !/^https?:\/\//i.test(u)) return undefined;
      return u.length <= NAI_DALAG_ADRES ? u : u.split(/[?#]/)[0].slice(0, NAI_DALAG_ADRES);
    }),
});
export type ChatZapis = z.infer<typeof chatZapisSchema>;

/** Така се подписват отговорите в колоната `model` на chatbot_messages. */
export const MODEL_GOTOVI = "gotovi-v1";
