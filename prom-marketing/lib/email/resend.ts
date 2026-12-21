import "server-only";
import { Resend } from "resend";

let cached: Resend | null = null;

function getClient(): Resend {
  if (cached) return cached;
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error("RESEND_API_KEY not configured");
  cached = new Resend(key);
  return cached;
}

export interface SendAttachment {
  /** Filename to display in the email client. */
  filename: string;
  /** Base64-encoded file contents. */
  content: string;
  /** MIME type. Defaults to application/octet-stream. */
  contentType?: string;
}

export interface SendArgs {
  to: string | string[];
  /** копие (CC) — вижда се от получателите */
  cc?: string | string[];
  /** скрито копие (BCC) */
  bcc?: string | string[];
  subject: string;
  html: string;
  text?: string;
  /** Where replies land (one address or several). Defaults to EMAIL_REPLY_TO env or the From address. */
  replyTo?: string | string[];
  attachments?: SendAttachment[];
  /**
   * Допълнителни заглавки (11.12.2026): поредиците пращат `List-Unsubscribe` +
   * `List-Unsubscribe-Post` — Gmail/Yahoo показват бутон „Отписване“ до подателя,
   * вместо човекът да натисне „Спам“ (това гори домейна на цялата поща на CRM-а).
   */
  headers?: Record<string, string>;
  /** Тагове в Resend (само латиница, цифри, _ и -) — поток, стъпка, аудитория. */
  tags?: Array<{ name: string; value: string }>;
  /** Idempotency-Key към Resend — повторен опит със същия ключ не праща второ писмо. */
  idempotencyKey?: string;
  /**
   * Друго име на подателя на СЪЩИЯ адрес (17.12.2026, демотата: „Георги · ProMarketing“):
   * получава EMAIL_FROM и връща „Име <адрес>“ — домейнът остава като на офертите.
   */
  fromName?: (envFrom: string) => string;
}

// ── Релей за чужда система (ccgroup-crm на Иво няма свой Resend ключ) ───────
export interface RelayArgs {
  /** пълният подател „Име <адрес>“ — адресът трябва да е на потвърдения ни домейн */
  from: string;
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
  headers?: Record<string, string>;
  tags?: Array<{ name: string; value: string }>;
  /** Idempotency-Key към Resend — повторен опит със същия ключ не праща второ писмо */
  idempotencyKey?: string;
  /** скрито копие (BCC) */
  bcc?: string | string[];
  /** прикачени файлове; contentId = вградена картинка (<img src="cid:…">) */
  attachments?: Array<SendAttachment & { contentId?: string }>;
}

export interface RelayResult {
  id: string | null;
  error: string | null;
  /** HTTP статусът от Resend при грешка (429 = лимит, 5xx = техен проблем) */
  statusCode: number | null;
}

/**
 * Праща писмо от името на друга система през НАШИЯ Resend акаунт, без да
 * сменя подателя по подразбиране на sendEmail. Грешката носи и статуса, за да
 * може викащият да реши дали да опита пак.
 */
export async function sendRelayEmail(args: RelayArgs): Promise<RelayResult> {
  try {
    const client = getClient();
    const { data, error } = await client.emails.send(
      {
        from: args.from,
        to: args.to,
        subject: args.subject,
        html: args.html,
        ...(args.text ? { text: args.text } : {}),
        ...(args.replyTo ? { replyTo: args.replyTo } : {}),
        ...(args.bcc && args.bcc.length > 0 ? { bcc: args.bcc } : {}),
        ...(args.attachments && args.attachments.length > 0
          ? {
              attachments: args.attachments.map((a) => ({
                filename: a.filename,
                content: a.content,
                contentType: a.contentType,
                ...(a.contentId ? { contentId: a.contentId } : {}),
              })),
            }
          : {}),
        ...(args.headers && Object.keys(args.headers).length > 0 ? { headers: args.headers } : {}),
        ...(args.tags && args.tags.length > 0 ? { tags: args.tags } : {}),
      },
      args.idempotencyKey ? { idempotencyKey: args.idempotencyKey } : undefined
    );
    if (error) {
      return { id: null, error: `${error.name}: ${error.message}`, statusCode: error.statusCode ?? null };
    }
    return { id: data?.id ?? null, error: null, statusCode: null };
  } catch (e) {
    return { id: null, error: e instanceof Error ? e.message : String(e), statusCode: null };
  }
}

export async function sendEmail(args: SendArgs): Promise<{ id: string | null; error: string | null }> {
  // Use || (not ??) so an empty-string env var also falls back to a valid sender.
  const envFrom = process.env.EMAIL_FROM || "ProMarketing <onboarding@resend.dev>";
  const from = args.fromName ? args.fromName(envFrom) : envFrom;
  const replyTo =
    (Array.isArray(args.replyTo) ? (args.replyTo.length > 0 ? args.replyTo : undefined) : args.replyTo) ||
    process.env.EMAIL_REPLY_TO ||
    undefined;
  try {
    const client = getClient();
    const nonEmpty = (v?: string | string[]) => (Array.isArray(v) ? (v.length > 0 ? v : undefined) : v || undefined);
    const cc = nonEmpty(args.cc);
    const bcc = nonEmpty(args.bcc);
    const { data, error } = await client.emails.send(
      {
        from,
        to: args.to,
        subject: args.subject,
        html: args.html,
        text: args.text,
        ...(cc ? { cc } : {}),
        ...(bcc ? { bcc } : {}),
        ...(replyTo ? { replyTo } : {}),
        ...(args.attachments && args.attachments.length > 0
          ? {
              attachments: args.attachments.map((a) => ({
                filename: a.filename,
                content: a.content,
                contentType: a.contentType,
              })),
            }
          : {}),
        ...(args.headers && Object.keys(args.headers).length > 0 ? { headers: args.headers } : {}),
        ...(args.tags && args.tags.length > 0 ? { tags: args.tags } : {}),
      },
      args.idempotencyKey ? { idempotencyKey: args.idempotencyKey } : undefined
    );
    if (error) {
      return { id: null, error: error.message ?? String(error) };
    }
    return { id: data?.id ?? null, error: null };
  } catch (e) {
    return { id: null, error: e instanceof Error ? e.message : String(e) };
  }
}
