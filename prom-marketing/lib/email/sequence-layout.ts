/**
 * Общата обвивка на автоматичните имейли — подпис, шел, линкове, име.
 *
 * Изнесено от `lead-sequence.ts`, за да го ползва и топлата поредица
 * (`warm-sequence.ts`). Файлът НЕ е "server-only" нарочно: така текстовете
 * на писмата могат да се четат от тест и от скрипта за преглед, без да
 * дърпат Supabase и Resend.
 */

export const SITE = "https://www.promarketing.pw";
/** Petev.ai — платформата на Ивайло; по правило стои до promarketing.pw във всеки подпис. */
export const PETEVAI_URL = "https://petevai.com";
export const YT = "https://www.youtube.com/@promarketingbg";
/** Viber каналът „Ивайло Петев · Допълнителен доход с AI“ (от 20.10.2026; до 25.11 „AI България · Пари с AI“) — кратък адрес, сочи към поканата. */
export const VIBER_URL = "https://promarketing.pw/viber";
export const PHONE = "+359 877 399 963";

/**
 * Гласовият агент на началната страница, отворен направо от писмото.
 *
 * `?glas=1` кара бутона в героя да се отвори още при зареждане — човекът
 * натиска линка в имейла, попълва три полета и говори. Агентът му записва
 * час в календара на Ивайло, докато е на линията. Това е най-късият път от
 * „чета имейл" до „имам среща" и затова стои във всеки подпис.
 */
export const VOICE_URL = `${SITE}/?glas=1`;

/**
 * Браншовите демота (`app/demo/<slug>`), подредени така, както лийдовете ни идват:
 * първо фирмите и производството, магазинът и личният бранд накрая.
 *
 * Държи се тук, а не се внася от `app/demo/vertical-demo.tsx`, защото онзи файл е
 * "use client" React компонент — внасянето му в имейл модула дърпа цялото демо в
 * сървърния бъндъл. Ако се добави нов бранш там, добавя се и един ред тук.
 */
export const VERTICAL_DEMOS: { slug: string; label: string; line: string }[] = [
  { slug: "b2b", label: "B2B и фирми", line: "CRM, оферти, фактури и проекти, свързани в едно" },
  { slug: "proizvodstvo", label: "Производство и цех", line: "поръчки, машини, склад и качество в реално време" },
  { slug: "transport", label: "Транспорт и логистика", line: "курсове, шофьори и документи на едно място" },
  { slug: "schetovodstvo", label: "Счетоводство", line: "фактури, ДДС, банка и заплати вървят по график" },
  { slug: "dokumenti", label: "Документи и архив", line: "сканираш веднъж, а системата подрежда и напомня" },
  { slug: "ohrana", label: "Видеонаблюдение и охрана", line: "камери, достъп и аларми на едно табло" },
  { slug: "reciklirane", label: "Рециклиране и отпадъци", line: "всяка партида проследима от контейнера до везната" },
  { slug: "shop", label: "Онлайн магазин", line: "реклами, поръчки и отговори без да висиш на телефона" },
  { slug: "influencer", label: "Инфлуенсър и личен бранд", line: "съдържанието се пише и пуска, докато ти твориш" },
];

/** Първо име, за да звучи като писано на ръка, а не като циркуляр. */
export function firstName(full: string | null | undefined): string | null {
  const n = (full ?? "").trim().split(/\s+/)[0];
  if (!n || n.length < 2 || /^[^\p{L}]/u.test(n)) return null;
  return n;
}

/**
 * Контекст за построяване на един имейл от поредицата.
 *
 * `stage` и `followupStatus` избират пътеката — човек с оферта на масата
 * получава други писма от човек, с когото само сме се чули.
 * `source` казва откъде е дошъл лийдът: който е говорил с гласовия агент,
 * получава първо писмо, което тръгва от този разговор.
 * `unsubscribeUrl` идва отвън, защото се подписва с ключ от сървъра.
 */
export interface BuildCtx {
  contactId?: string;
  stage?: string;
  followupStatus?: string | null;
  source?: string;
  unsubscribeUrl?: string;
  /**
   * За кого е писмото (11.12.2026): 🏢 фирма за AI автоматизации или 🎓 човек
   * за програмата „Пари с AI“. Различни текстове, различен подпис, различен
   * линк за записване. Без стойност = 🏢 (както беше досега).
   */
  produkt?: SeqProdukt;
  /** Ключът на писмото — влиза в линка за записване (`?v=`), за да се види кое писмо доведе часа. */
  src?: string;
  /** Линк „да, искам седмичните писма“ (съгласие за 🎓, ЗЕС чл. 261) — подписан като отписването. */
  consentUrl?: string;
}

/** 🏢 фирми (Pro Marketing) или 🎓 програмата (Ивайло Петев AI) — същите ключове като lib/leads/produkt.ts. */
export type SeqProdukt = "ai_avtomatizacii" | "programa";

export function isPrograma(ctx?: BuildCtx): boolean {
  return ctx?.produkt === "programa";
}

/** Страницата за записване: 🏢 /booking (45 мин за фирмата), 🎓 /konsultacia (стратегическият разговор). */
export const BOOKING_URL = `${SITE}/booking`;
export const KONSULTACIA_URL = `${SITE}/konsultacia`;
/** Страницата с видео отзивите (`app/otzivi`) — котвите са id-тата в `dokazatelstva.ts`. */
export const OTZIVI_URL = `${SITE}/otzivi`;

/**
 * Директният линк за записване — никога „да се чуем ли?“ (правилото на Ивайло).
 * `?v=<ключа на писмото>` стига до картона заедно с часа, за да се мери кое писмо води до среща.
 */
export function bookingLink(ctx?: BuildCtx, src?: string): string {
  const base = isPrograma(ctx) ? KONSULTACIA_URL : BOOKING_URL;
  const v = src ?? ctx?.src;
  return v ? `${base}?v=${encodeURIComponent(v)}` : base;
}

/**
 * Линк към едно видео на страницата с отзивите. Носи личния ключ `?k=` като
 * демото — гледането влиза в картона („👀 Гледа отзивите“).
 */
export function otziviLink(ctx?: BuildCtx, anchor?: string): string {
  const k = (ctx?.contactId ?? "").split("-")[0];
  const q = k ? `?k=${k}` : "";
  const sec = isPrograma(ctx) ? (q ? "&" : "?") + "za=programa" : "";
  return `${OTZIVI_URL}${q}${sec}${anchor ? `#${anchor}` : ""}`;
}

/** Едно видео доказателство за писмо: кадър с ▶, който води към страницата с видеото. */
export interface VideoProof {
  /** котвата на страницата /otzivi и името на картинката `/otzivi/email/<id>.jpg` */
  id: string;
  /** кой е — точно както клиентът е одобрил („Клиент от строителството“, „Иво · кредитен консултант“) */
  who: string;
  /** един ред: резултатът или цитатът, дословно и с източник („по неговите думи“) */
  line: string;
  /** alt текстът на картинката */
  alt: string;
}

/** Миниатюрата 16:9 с ▶ и „📍 Реален клиент“ (генерирана от истинския кадър). */
export function videoThumb(id: string): string {
  return `${SITE}/otzivi/email/${id}.jpg`;
}

/** Видео карта за HTML писмото: картинка с ▶ + един ред под нея. Една на писмо (Хормози: 1 картинка). */
export function videoCard(v: VideoProof, ctx?: BuildCtx): string {
  const href = otziviLink(ctx, v.id);
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:20px 0;border-collapse:collapse;max-width:520px;width:100%">
<tr><td><a href="${href}" style="display:block;text-decoration:none"><img src="${videoThumb(v.id)}" width="520" alt="${v.alt.replace(/"/g, "&quot;")}" style="display:block;width:100%;max-width:520px;height:auto;border:0;border-radius:10px"></a></td></tr>
<tr><td style="padding:9px 2px 0;font-size:14px;line-height:1.55;color:#31413a"><a href="${href}" style="color:#0b6b4a;font-weight:600;text-decoration:none">▶ ${v.who}</a> · ${v.line}</td></tr>
</table>`;
}

/** Същото за текстовата версия. */
export function videoCardText(v: VideoProof, ctx?: BuildCtx): string {
  return `▶ ${v.who} · ${v.line}\n${otziviLink(ctx, v.id)}`;
}

/**
 * Правният ред най-долу (ЗЕТ чл. 4–5, ЗЕС чл. 261, GDPR чл. 21): кой праща,
 * защо човекът получава писмото, отказ с един клик. Без него писмото не тръгва.
 */
export function legalLine(ctx?: BuildCtx): string {
  const zashto = isPrograma(ctx)
    ? "Получаваш това писмо, защото остави заявка за разговор или обучение при Ивайло Петев."
    : "Получаваш това писмо, защото остави заявка за AI автоматизации на promarketing.pw или във форма на Pro Marketing във Facebook/Instagram.";
  return `${zashto} Про Маркетинг ЕООД · ЕИК 207223552 · Пловдив · ${PHONE}`;
}

/**
 * Личен линк към демото (или към браншово демо, ако е подаден `slug`).
 *
 * Демото е публична страница и стои в менюто на сайта — ключът не го крие,
 * а прави линка НЕГОВ: от 20.10.2026 маякът в `app/demo/layout.tsx` вписва
 * всяко влизане по него в картона („👀 Отвори демото“, `lib/crm/demo-views.ts`),
 * така че следващият разговор започва от конкретното, а не отначало. Затова
 * и в текста не се обещава, че никой друг няма достъп.
 */
export function demoLink(ctx?: BuildCtx, slug?: string): string {
  const k = (ctx?.contactId ?? "").split("-")[0];
  const base = slug ? `${SITE}/demo/${slug}` : `${SITE}/demo`;
  return k ? `${base}?k=${k}` : base;
}

/**
 * Подписът под всеки имейл.
 *
 * Носи ВСИЧКИ начини да се стигне до Ивайло, защото най-скъпият момент е онзи,
 * в който човекът иска да се обади, а трябва да търси телефона някъде назад.
 * Отговорът на самия имейл е сложен най-отгоре — той е най-лесното нещо.
 */
export function signature(ctx?: BuildCtx): string {
  if (isPrograma(ctx)) return signaturePrograma(ctx);
  return `<div style="margin:26px 0 0;padding-top:18px;border-top:1px solid #e3e8e5">
<p style="margin:0 0 10px"><strong style="color:#1d2320">Ивайло Петев</strong> · Pro Marketing LTD</p>
<p style="margin:0 0 6px;color:#31413a">Искаш да се чуем веднага? <strong>Просто отговори на този имейл</strong> — идва право при мен и чета всичко лично.</p>
<p style="margin:0 0 6px;color:#31413a">Или ми звънни: <a href="tel:+359877399963" style="color:#0b6b4a;font-weight:600">${PHONE}</a></p>
<p style="margin:0 0 6px;color:#31413a">Или <a href="${VOICE_URL}" style="color:#0b6b4a;font-weight:600">говори с гласовия ни агент</a> — вдига веднага, по всяко време, и ти записва час в календара ми, докато сте на линията.</p>
<p style="margin:10px 0 0;color:#4a5651;font-size:14px">
<a href="${SITE}" style="color:#0b6b4a">promarketing.pw</a> ·
<a href="${PETEVAI_URL}" style="color:#0b6b4a">petevai.com</a> ·
<a href="${demoLink(ctx)}" style="color:#0b6b4a">живото демо</a> ·
<a href="${SITE}/booking" style="color:#0b6b4a">запази 45 минути</a> ·
<a href="${SITE}/automation-audit" style="color:#0b6b4a">безплатен AI одит</a> ·
<a href="${YT}" style="color:#0b6b4a">YouTube</a> ·
<a href="${VIBER_URL}" style="color:#0b6b4a">Viber канал</a>
</p>
${footerHtml(ctx)}</div>`;
}

/** Същият подпис, но за текстовата версия. */
export function signatureText(ctx?: BuildCtx): string {
  if (isPrograma(ctx)) return signatureProgramaText(ctx);
  return `—
Ивайло Петев · Pro Marketing LTD

Искаш да се чуем веднага? Просто отговори на този имейл — идва право при мен и чета всичко лично.
Или ми звънни: ${PHONE}
Или говори с гласовия ни агент — вдига веднага и ти записва час в календара ми: ${VOICE_URL}

Сайт: ${SITE}
Petev.ai — сайт + CRM в едно: ${PETEVAI_URL}
Живо демо: ${demoLink(ctx)}
Запази 45 минути: ${SITE}/booking
Безплатен AI одит: ${SITE}/automation-audit
YouTube: ${YT}${footerText(ctx)}`;
}


/**
 * Долната част на всяко писмо (и 🏢, и 🎓): съгласието за седмичните писма (само
 * ако има линк), отказ с един клик и правният ред. Сиво и малко — но винаги там.
 */
function footerHtml(ctx?: BuildCtx): string {
  const parts: string[] = [];
  if (ctx?.consentUrl) {
    parts.push(`Искаш ли по едно полезно писмо седмично от мен? <a href="${ctx.consentUrl}" style="color:#0b6b4a;text-decoration:underline">Да, пращай ми</a>.`);
  }
  if (ctx?.unsubscribeUrl) {
    parts.push(`Не искаш повече писма от мен? <a href="${ctx.unsubscribeUrl}" style="color:#8d9691;text-decoration:underline">спри ги с един клик</a>, нищо не се променя между нас.`);
  }
  parts.push(legalLine(ctx));
  return `<p style="margin:14px 0 0;color:#8d9691;font-size:12px;line-height:1.6">${parts.join("<br>")}</p>`;
}

function footerText(ctx?: BuildCtx): string {
  const parts: string[] = [];
  if (ctx?.consentUrl) parts.push(`Искаш ли по едно полезно писмо седмично от мен? Натисни тук: ${ctx.consentUrl}`);
  if (ctx?.unsubscribeUrl) parts.push(`Не искаш повече писма? Спри ги оттук: ${ctx.unsubscribeUrl}`);
  parts.push(legalLine(ctx));
  return `\n\n${parts.join("\n")}`;
}

/**
 * 🎓 Подписът за програмата. Човекът е видял Ивайло, не Pro Marketing — затова
 * без демотата за фирми и без гласовия агент за бизнеса; линкът е разговорът.
 */
function signaturePrograma(ctx?: BuildCtx): string {
  return `<div style="margin:26px 0 0;padding-top:18px;border-top:1px solid #e3e8e5">
<p style="margin:0 0 10px"><strong style="color:#1d2320">Ивайло Петев</strong> · AI за продажби и маркетинг</p>
<p style="margin:0 0 6px;color:#31413a">Имаш въпрос? <strong>Просто отговори на този имейл</strong>, чета всичко лично.</p>
<p style="margin:0 0 6px;color:#31413a">Или <a href="${bookingLink(ctx)}" style="color:#0b6b4a;font-weight:600">си избери час за разговор</a> (безплатен е, 45 минути).</p>
<p style="margin:10px 0 0;color:#4a5651;font-size:14px">
<a href="${PETEVAI_URL}" style="color:#0b6b4a">petevai.com</a> ·
<a href="${SITE}" style="color:#0b6b4a">promarketing.pw</a> ·
<a href="${YT}" style="color:#0b6b4a">YouTube</a> ·
<a href="${VIBER_URL}" style="color:#0b6b4a">Viber канал</a>
</p>
${footerHtml(ctx)}</div>`;
}

function signatureProgramaText(ctx?: BuildCtx): string {
  return `—
Ивайло Петев · AI за продажби и маркетинг

Имаш въпрос? Просто отговори на този имейл, чета всичко лично.
Или си избери час за разговор (безплатен е, 45 минути): ${bookingLink(ctx)}

🌐 petevai.com · promarketing.pw
YouTube: ${YT}
Viber канал: ${VIBER_URL}${footerText(ctx)}`;
}

/** Обратна съвместимост за старата поредица, която ползва константа. */
export const SIGNATURE_TEXT = signatureText();

export function shell(bodyHtml: string, ctx?: BuildCtx): string {
  return `<div style="font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.7;color:#1d2320;max-width:580px">
${bodyHtml}
${signature(ctx)}
</div>`;
}

/** Зелен бутон — единственото действие на писмото. */
export function cta(href: string, label: string): string {
  return `<p style="margin:24px 0"><a href="${href}" style="display:inline-block;background:#0b6b4a;color:#fff;padding:14px 28px;border-radius:7px;text-decoration:none;font-weight:600;font-size:16px">${label}</a></p>`;
}

/** Открояване на едно изречение — сметка, въпрос, находка. */
export function callout(html: string): string {
  return `<p style="margin:18px 0;padding:15px 19px;background:#f2f7f4;border-left:3px solid #0b6b4a;border-radius:0 6px 6px 0">${html}</p>`;
}

export interface SequenceStep {
  /** Стабилен ключ — по него се пази идемпотентността. */
  key: string;
  /**
   * Друг текст в СЪЩИЯ слот на поредицата (същият `key`). Пише се в
   * `metadata.seq_variant`, за да се вижда в картона кое писмо е тръгнало,
   * а ключът остава общ — иначе кронът праща и обикновеното писмо на същото място.
   */
  variant?: string;
  /** Дни след началната точка на поредицата. 0 = веднага. */
  afterDays: number;
  subject: string;
  build: (name: string | null, ctx?: BuildCtx) => { html: string; text: string };
  /** Различна тема за човек с оферта на масата. */
  subjectFor?: (stage: string | undefined) => string;
  /**
   * Минимум дни след последното НАШЕ писмо, преди това да тръгне.
   * Без стойност важи общата седмица. Писмата след оферта вървят по-начесто —
   * там мълчанието от седмица струва сделка.
   */
  gapDays?: number;
  /** Каква валута носи писмото — за прегледа и за отчета, не за логиката. */
  kind?: "СТОЙНОСТ" | "КЛИЕНТ" | "ДЕМО" | "ИЗХОД" | "СЛЕД РАЗГОВОРА" | "СЛЕД ПРЕЗЕНТАЦИЯТА" | "СЛЕД ОФЕРТАТА" | "ПЪРВО";
  /**
   * Писмото се прескача за този човек — без да се брои за изпратено.
   * Човек с оферта на масата няма нужда да му предлагаме демо: той вече го е видял.
   */
  skipFor?: (ctx: BuildCtx) => boolean;
}
