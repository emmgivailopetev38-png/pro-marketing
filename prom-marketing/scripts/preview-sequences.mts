/**
 * Преглед на всички автоматични писма, преди първото да е тръгнало.
 *
 *   npx tsx scripts/preview-sequences.mts [изходен-файл.html]
 *
 * Сглобява писмата едно под друго — точно както ги вижда получателят — и ги
 * записва в един HTML файл, подредени по аудитория → поток (11.12.2026, имейл
 * маркетинг v2): 🏢 фирми (студената, пътеките, общият кръг, 9-те думи, залезът)
 * и 🎓 програмата (студената, пътеките, седмичните със съгласие, 9-те думи, залезът).
 * Никакъв достъп до база, никакво изпращане.
 */

import { writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { NARACHNIK_FORM_IDS, KURS_FORM_IDS, VOICE_LEAD_SEQUENCE, firstStepForForm } from "../lib/email/lead-steps";
import { TRACK_LABEL, subjectFor, type WarmTrack } from "../lib/email/warm-steps";
import type { BuildCtx, SequenceStep } from "../lib/email/sequence-layout";
import {
  AUDIENCE_LABEL,
  NINE_WORDS,
  SUNSET_STEP,
  TRACKS_FIRMI,
  TRACKS_PROGRAMA,
  WARM_GENERAL_FIRMI_V2,
  coldStepsFirmi,
  isNineWordStep,
  type Audience,
} from "../lib/email/nurture-rules";
import { PROGRAMA_COLD, PROGRAMA_WARM } from "../lib/email/steps-programa";
import { temaSIme } from "../lib/email/steps-firmi-v2";

const NAME = "Иван";
const FAKE_ID = "a1b2c3d4-0000-0000-0000-000000000000";
const CTX: BuildCtx = {
  contactId: FAKE_ID,
  stage: "contacted",
  unsubscribeUrl: `https://www.promarketing.pw/api/email/unsubscribe?c=${FAKE_ID}&t=пример`,
};
const CONSENT = `https://www.promarketing.pw/api/email/saglasie?c=${FAKE_ID}&t=пример`;
const SENDER: Record<Audience, string> = {
  ai_avtomatizacii: "Ивайло Петев <ivailo@promarketing.pw> (EMAIL_FROM)",
  programa: "Ивайло Петев <ivailo@ivailopetev.com> (podatel())",
};

const out = process.argv[2] ?? "scripts/out/sequences-preview.html";

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

interface Group {
  audience: Audience;
  title: string;
  note: string;
  ctx: BuildCtx;
  steps: SequenceStep[];
  when: (s: SequenceStep, i: number) => string;
}

const den = (s: SequenceStep) => `ден ${s.afterDays}`;
const gap = (s: SequenceStep, i: number) => (i === 0 ? "веднага" : `≥ ${s.gapDays ?? 7} дни след предното`);
const F: Audience = "ai_avtomatizacii";
const P: Audience = "programa";
const firmi = (stage = "contacted"): BuildCtx => ({ ...CTX, stage, produkt: F });
const programa = (consent: boolean): BuildCtx => ({ ...CTX, stage: "lead", produkt: P, ...(consent ? {} : { consentUrl: CONSENT }) });

const TRACK_NOTE: Partial<Record<WarmTrack, string>> = {
  neyavil: "Записал си е час и не е дошъл (и няма нов). Първото тръгва и в събота/неделя.",
  govorili: "След ИСТИНСКИ разговор (вдигнал е). Невдигнатото обаждане не е разговор.",
  ne_vdigna: "Звъняхме, не вдигна, никога не е говорил. Загубен по невдигане получава само тази пътека и 9-те думи.",
  prezentacia: "Етап presentation_sent или статус sent_presentation.",
  oferta: "Етап offer_sent / negotiating или статус sent_offer / sent_proforma / ready_to_close.",
};

const groups: Group[] = [
  // ═══════════ 🏢 ФИРМИ ═══════════
  {
    audience: F,
    title: "Студена · Meta форма или формата на сайта (NURTURE_V2=on)",
    note: "A0 доказателствата веднага (уебхукът), A1 историята, s2 d3, s3 d7, s4 d11. Спира при истински разговор, записан час или отговор. Без флага: старото s1 (демотата) и без историята.",
    ctx: { ...firmi("lead"), source: "meta_lead" },
    steps: coldStepsFirmi("meta_lead", null, true),
    when: den,
  },
  {
    audience: F,
    title: "Студена · първото писмо при лийд магнит и гласовия агент (запазват своето)",
    note: "Наръчникът, курсът и /glas пазят своето първо писмо; после пътят е като горния.",
    ctx: { ...firmi("lead"), source: "meta_lead" },
    steps: [firstStepForForm([...NARACHNIK_FORM_IDS][0]), firstStepForForm([...KURS_FORM_IDS][0]), VOICE_LEAD_SEQUENCE[0]],
    when: den,
  },
  ...(["neyavil", "govorili", "ne_vdigna", "prezentacia", "oferta"] as WarmTrack[]).map<Group>((t) => ({
    audience: F,
    title: `Пътека „${TRACK_LABEL[t]}“`,
    note: `${TRACK_NOTE[t] ?? ""} После — общият кръг.`,
    ctx: firmi(t === "oferta" ? "offer_sent" : t === "prezentacia" ? "presentation_sent" : "contacted"),
    steps: TRACKS_FIRMI[t],
    when: gap,
  })),
  {
    audience: F,
    title: "Общ кръг (v2: + видео доказателство след w2 и w4)",
    note: "Едно на седмица, делнични дни. Пауза 14 дни след отговор; нищо при записан час напред.",
    ctx: firmi(),
    steps: WARM_GENERAL_FIRMI_V2,
    when: (s, i) => `седмица ${i + 1}${s.skipFor ? " · прескача се при оферта/презентация" : ""}`,
  },
  {
    audience: F,
    title: "9 думи (D) · реактивация",
    note: "45–180 дни без допир и без проведена среща. Веднъж, до 15 на ден. После — нищо, освен ако отговори.",
    ctx: firmi(),
    steps: [NINE_WORDS[F]],
    when: () => "45–180 дни тишина",
  },
  {
    audience: F,
    title: "Залез",
    note: "120 дни в кръга без никаква реакция (отговор, гледане, час). Последно писмо, после край.",
    ctx: firmi(),
    steps: [SUNSET_STEP[F]],
    when: () => "120 дни без реакция",
  },
  // ═══════════ 🎓 ПРОГРАМАТА ═══════════
  {
    audience: P,
    title: "Студена · /konsultacia, /programa, Meta формата за програмата",
    note: "g1 веднага (api/lead и уебхукът), после по реда. Отдолу „Да, пращай ми“ (съгласие за седмичните). Уебинарите — никога оттук.",
    ctx: programa(false),
    steps: PROGRAMA_COLD,
    when: den,
  },
  ...(["neyavil", "govorili", "ne_vdigna"] as WarmTrack[]).map<Group>((t) => ({
    audience: P,
    title: `Пътека „${TRACK_LABEL[t]}“`,
    note: `${TRACK_NOTE[t] ?? ""} Без съгласие: само пътеката (до 30 дни от заявката), после 9-те думи веднъж.`,
    ctx: programa(false),
    steps: TRACKS_PROGRAMA[t] ?? [],
    when: gap,
  })),
  {
    audience: P,
    title: "Седмичните · само с „Да, пращай ми“",
    note: "Бележка marketing_consent=true в картона. Оферта/презентация при 🎓 — без автоматични писма (води ги Георги).",
    ctx: programa(true),
    steps: PROGRAMA_WARM,
    when: den,
  },
  {
    audience: P,
    title: "9 думи (D) · реактивация",
    note: "Както при фирмите. Ако g5 (9-те думи от студената) вече е тръгнало — не се праща второ. Без линкове.",
    ctx: programa(true),
    steps: [NINE_WORDS[P]],
    when: () => "45–180 дни тишина",
  },
  {
    audience: P,
    title: "Залез",
    note: "120 дни без реакция.",
    ctx: programa(true),
    steps: [SUNSET_STEP[P]],
    when: () => "120 дни без реакция",
  },
];

const cards: string[] = [];
const toc: string[] = [];
let n = 0;
let lastAudience: Audience | null = null;
for (const g of groups) {
  if (g.audience !== lastAudience) {
    lastAudience = g.audience;
    cards.push(`<h1 id="${g.audience}" style="margin:72px 0 4px;font:700 30px/1.2 -apple-system,Segoe UI,Roboto,sans-serif">${esc(AUDIENCE_LABEL[g.audience])}</h1>
<p style="margin:0 0 8px;color:#5b6660;font:14px/1.5 ui-monospace,Menlo,monospace">От: ${esc(SENDER[g.audience])} · List-Unsubscribe + One-Click</p>`);
    toc.push(`<li style="margin-top:8px"><b>${esc(AUDIENCE_LABEL[g.audience])}</b></li>`);
  }
  const gid = `g${toc.length}`;
  toc.push(`<li><a href="#${gid}">${esc(g.title)}</a> · ${g.steps.length}</li>`);
  cards.push(`<h2 id="${gid}" style="margin:48px 0 6px;font:600 22px/1.3 -apple-system,Segoe UI,Roboto,sans-serif">${esc(g.title)}</h2>
<p style="margin:0 0 22px;color:#5b6660;font:15px/1.5 -apple-system,Segoe UI,Roboto,sans-serif;max-width:640px">${esc(g.note)}</p>`);
  g.steps.forEach((step, i) => {
    n++;
    // 9-те думи — без линкове, и без „Да, пращай ми“ (както в двигателя).
    const ctx: BuildCtx = { ...g.ctx, src: step.key, ...(isNineWordStep(step) ? { consentUrl: undefined } : {}) };
    const { html } = step.build(NAME, ctx);
    const subject = temaSIme({ ...step, subject: subjectFor(step, ctx) }, NAME);
    cards.push(`<section style="background:#fff;border:1px solid #e3e8e5;border-radius:10px;padding:22px 26px;margin:0 0 18px;max-width:680px">
<div style="font:12px/1 ui-monospace,Menlo,monospace;letter-spacing:.08em;text-transform:uppercase;color:#6b7772;margin-bottom:8px">
${n} · ${esc(step.kind ?? "")} · ${esc(g.when(step, i))} · <span style="color:#a0a8a4">${esc(step.key)}</span></div>
<div style="font:600 18px/1.3 -apple-system,Segoe UI,Roboto,sans-serif;margin-bottom:16px">Тема: ${esc(subject)}</div>
${html}
</section>`);
  });
}

const page = `<!doctype html>
<html lang="bg"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Всички автоматични писма · ${n}</title></head>
<body style="margin:0;padding:32px 20px 80px;background:#f3f5f4;color:#1d2320">
<h1 style="margin:0 0 6px;font:700 28px/1.2 -apple-system,Segoe UI,Roboto,sans-serif">Всички автоматични писма — ${n}</h1>
<p style="margin:0;color:#5b6660;font:15px/1.5 -apple-system,Segoe UI,Roboto,sans-serif">Така ги вижда получателят. Името е примерно („${NAME}“), картонът е измислен, линковете са истински.</p>
<ul style="font:14px/1.7 -apple-system,Segoe UI,Roboto,sans-serif;color:#31413a;padding-left:18px">${toc.join("")}</ul>
${cards.join("\n")}
</body></html>`;

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, page, "utf8");
console.log(`✓ ${n} писма → ${out}`);
