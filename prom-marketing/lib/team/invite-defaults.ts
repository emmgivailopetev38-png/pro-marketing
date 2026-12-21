/**
 * Какво НЕ вижда по подразбиране човек на партньор (не наш служител).
 *
 * 24.11.2026 вечерта (Ивайло, след срещата с RevStream): „както Жорката има
 * пълен достъп“ — хората на партньора виждат всичко, което вижда нашият
 * клоузър: лийдовете, срещите, цените и вноските TBI, материалите, видеата и
 * отзивите, демото, съобщенията. Единственото изключение са „Комисионни“ —
 * там стоят нашите вътрешни правила и уговорката на Георги; парите на
 * партньора са в таблото на мениджъра, по договора му.
 */
import { KONSULTANT_MODULES, KONSULTANT_ORG, TEAM_MODULES, type TeamModule, type TeamRole } from "./types";

const PARTNER_OFF: TeamModule[] = ["komisioni"];

export function partnerModules(role: TeamRole, org: string | null | undefined): Partial<Record<TeamModule, boolean>> {
  if (!org || org === "promarketing" || role === "owner") return {};
  // Консултантът (30.11.2026): изрично само неговите модули — без цени, оферти, комисионни, бизнес, материали, съобщения, демо, проекти, звънене.
  if (org === KONSULTANT_ORG) {
    const out: Partial<Record<TeamModule, boolean>> = {};
    for (const m of TEAM_MODULES) out[m] = KONSULTANT_MODULES.includes(m);
    return out;
  }
  const out: Partial<Record<TeamModule, boolean>> = {};
  for (const m of PARTNER_OFF) out[m] = false;
  return out;
}
