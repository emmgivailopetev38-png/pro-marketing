/**
 * Известието до клоузъра за нова среща — в „💬 Съобщения“ на CRM-а (15.12.2026).
 *
 * Петър Петров се записа сам от /razgovor за чт 10.12, 10:00 и Ivan Kolev за пт 11.12, 19:00.
 * Поканата до клоузъра беше само .ics по имейл (и при /booking можеше да се изгуби, виж
 * lib/team/po-red.ts). Клоузърът не знаеше и никой не влезе. Сега всяка среща, която пада
 * на клоузър и не я е записал той сам, оставя съобщение в личната му нишка в CRM-а
 * (значката „непрочетени“ в менюто): от сайта и от Ели в нишката „Ивайло · клоузър“,
 * от сетъра в нишката „сетър · клоузър“.
 *
 * Чисти правила без база; пращането е в izvestie-closer.ts.
 */
import { directKey } from "./messages-rules";

/** Клиент на партньор без имейл: същите думи в писмото (closer-calendar.ts) и в „💬 Съобщения“. */
export const AFILIAT_BEZ_IMEIL = "Към срещата няма имейл на клиента и поканата до него не е пратена.";
export const AFILIAT_PRATI_LINKA = "Прати му линка за срещата по телефона или във Viber.";

export interface NovaSreshtaZaCloser {
  bookingId: string;
  closer: { id: string; full_name: string };
  /** кой я записа: човек от екипа (id = team_members.id, null = Ивайло) или вход без човек */
  zapisa:
    | { kind: "chovek"; id: string | null; name: string }
    | { kind: "sait"; otKade: string }
    /** партньор от /afiliat записа часа на свой клиент (30.12.2026) */
    | { kind: "afiliat"; ime: string; grad: string | null; /** има ли клиентът имейл за поканата */ imeil: boolean }
    | { kind: "eli" }
    /** Ивайло смени водещия на картона → бъдещата среща минава при този клоузър */
    | { kind: "predadena"; by: string; ot: string | null };
  ime: string;
  /** „чт 10.12 10:00“ — fmtSofia */
  koga: string;
  telefon?: string | null;
  biznes?: string | null;
  meet?: string | null;
  /** false = записът не е нов (същият час за същия човек втори път) → без второ „имаш нова среща“ */
  nova?: boolean;
  /** поканата за Google Календар наистина е тръгнала към клоузъра (наша .ics или през Cal.com) */
  pokana: boolean;
  /** https://promarketing.pw */
  site: string;
}

export interface IzvestieSaobshtenie {
  key: string;
  authorKey: string;
  authorName: string;
  body: string;
}

/** null — клоузърът сам си е записал срещата (знае я). */
export function izvestieZaNovaSreshta(a: NovaSreshtaZaCloser): IzvestieSaobshtenie | null {
  const z = a.zapisa;
  if (a.nova === false) return null;
  if (z.kind === "chovek" && z.id === a.closer.id) return null;
  const parvo = a.closer.full_name.trim().split(/\s+/)[0] || a.closer.full_name;
  const otKogo =
    z.kind === "sait"
      ? `Записа се сам от ${z.otKade}`
      : z.kind === "afiliat"
        ? `Записа го афилиейт ${z.ime}${z.grad ? ` (${z.grad})` : ""}`
        : z.kind === "eli"
          ? "Записа я Ели (гласовият агент)"
          : z.kind === "predadena"
            ? `${z.by} ти прехвърли срещата${z.ot ? ` (беше при ${z.ot})` : ""}`
            : `Записа я ${z.name}`;
  const body = [
    `📅 ${parvo}, имаш нова среща: ${a.ime.trim() || "без име"} · ${a.koga} (София)`,
    `${otKogo}. Водиш я ти.`,
    a.biznes?.trim() ? `Дейност: ${a.biznes.trim()}` : null,
    a.telefon?.trim() ? `Телефон: ${a.telefon.trim()}` : null,
    a.meet?.trim() ? `Meet: ${a.meet.trim()}` : null,
    z.kind === "afiliat" && !z.imeil ? `⚠️ ${AFILIAT_BEZ_IMEIL} Часът му е казан от партньора. ${AFILIAT_PRATI_LINKA}` : null,
    `Срещата: ${a.site.replace(/\/$/, "")}/ekip/liid/sreshta/${a.bookingId}`,
    a.pokana
      ? "Срещата е в „📅 Календар“ в CRM-а. Поканата за Google Календар е на имейла ти."
      : "Срещата е в „📅 Календар“ в CRM-а. ⚠️ Поканата за Google Календар не тръгна — добави срещата в календара си на ръка.",
  ]
    .filter(Boolean)
    .join("\n");
  if (z.kind === "predadena") return { key: directKey("owner", a.closer.id), authorKey: "owner", authorName: z.by, body };
  if (z.kind === "chovek") {
    const author = z.id ?? "owner";
    return { key: directKey(author, a.closer.id), authorKey: author, authorName: z.name, body };
  }
  if (z.kind === "afiliat") return { key: directKey("owner", a.closer.id), authorKey: "site:afiliat", authorName: `🤝 Афилиейт ${z.ime}`, body };
  return {
    key: directKey("owner", a.closer.id),
    authorKey: z.kind === "sait" ? "site:booking" : "site:eli",
    authorName: z.kind === "sait" ? `🌐 Сайтът (${z.otKade})` : "📞 Ели",
    body,
  };
}
