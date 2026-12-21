/**
 * Студената поредица — чистите правила на крона (без база), за да се тестват.
 * Двигателят е в lead-sequence.ts, текстовете — в lead-steps.ts (🏢 старите),
 * steps-firmi-v2.ts и steps-programa.ts (v2), изборът по аудитория — в nurture-rules.ts.
 */
import { coldPlan, dueColdStep } from "./nurture-rules";
import { optOutIdsFrom } from "./opt-out";
import type { SequenceStep } from "./sequence-layout";

/**
 * Писмото, което е дошло на ред за този лийд.
 *
 * От 11.12.2026 — ПЪРВОТО непратено писмо, чийто срок е настъпил (дотогава беше
 * последното дължимо: ако кронът пропуснеше ден, междинното писмо се губеше
 * тихо — бъг 6 от одита), и поне 20 ч след предишното ни автоматично писмо.
 *
 * Първото писмо на лийд от Meta форма идва по формата (`firstStepForForm`):
 * лийд магнитът получава материала си, другите — демотата (при v2 —
 * доказателствата). Нормално то тръгва още в webhook-а; кронът го праща само
 * ако там не е тръгнало. Ключът е общ (`s1_lichno`), затова не тръгва два пъти.
 */
export function dueSequenceStep(args: {
  source: string | null | undefined;
  ageDays: number;
  formId?: string | null;
  /** вече пратените стъпки (metadata.seq_step) */
  sentKeys?: ReadonlySet<string>;
  /** часове от последното ни писмо (null/липсва = никога) */
  hoursSinceLastEmail?: number | null;
  /** 🏢 / 🎓 от produktZaKontakti — без него се съди по източника */
  produkt?: string | null;
  /** NURTURE_V2=on */
  v2?: boolean;
}): SequenceStep | null {
  const plan = coldPlan({ source: args.source, produkt: args.produkt, formId: args.formId, v2: !!args.v2 });
  if ("skip" in plan) return null;
  return dueColdStep({
    steps: plan.steps,
    ageDays: args.ageDays,
    sentKeys: args.sentKeys,
    hoursSinceLastEmail: args.hoursSinceLastEmail,
  });
}

/**
 * Кой е натиснал „Спри писмата“ (бележка с `metadata.email_opt_out`) или се е
 * отписал от уебинара (`uebinar_otpisvane`) — едно правило за всички потоци (opt-out.ts).
 */
export function optedOutIds(rows: Array<{ contact_id: string; activity_type?: string | null; metadata?: Record<string, unknown> | null }>): Set<string> {
  return optOutIdsFrom(rows);
}
