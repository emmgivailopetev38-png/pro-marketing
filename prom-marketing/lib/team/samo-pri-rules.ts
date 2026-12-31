/**
 * „До 4.01 всички срещи да отиват при Тео — само дотогава, после пак при двамата“
 * (Ивайло, 31.12.2026).
 *
 * Временно правило: докато важи, всяка НОВА среща — от сайта и от екипа — се
 * записва при един клоузър. Изтича само в края на последния си ден (българско време)
 * и системата се връща към обичайното делене между клоузърите; нищо не се маха на ръка.
 *
 * Важи там, където системата сама избира клоузър и срещата е наша: сайтът и „Записах среща“
 * в /ekip. Не пипа вече записаните срещи, нито срещите през Cal.com (Ели, синхронът на
 * календара, директен Cal.com линк, продиктувана от Ивайло): тяхното събитие и Meet линк са
 * на клоузъра по подразбиране, а тихо преместване би оставило другия без покана и с чужд линк.
 * Такава среща се мести на ръка с „🔁 При друг клоузър“ (lib/team/premesti-klouzar.ts) —
 * то оправя и линка, и поканите. Клоузър, който сам записва своя среща, я води той.
 *
 * Следващ път (отпуск, болест): нов ред в SAMO_PRI с неговия slug и последния ден.
 *
 * Чисти правила — без база, тестват се.
 */
import { isoToSofiaLocal } from "./time";

export interface SamoPri {
  /** team_members.slug на клоузъра, при когото отива всичко */
  slug: string;
  /** от кой ден важи, включително („2026-12-31“, София); без него — веднага */
  otDen?: string;
  /** последният ден, в който важи, включително („2027-01-04“, София) */
  doDen: string;
}

export const SAMO_PRI: readonly SamoPri[] = [{ slug: "teodor", otDen: "2026-12-31", doDen: "2027-01-04" }];

/** Правилото, което важи в този момент (по деня в София); null — няма такова. */
export function samoPriSega(now: Date = new Date(), pravila: readonly SamoPri[] = SAMO_PRI): SamoPri | null {
  const dnes = isoToSofiaLocal(now).slice(0, 10);
  return pravila.find((p) => (!p.otDen || p.otDen <= dnes) && dnes <= p.doDen) ?? null;
}

/**
 * Клоузърът, при когото отива всичко сега — само ако е сред подадените (активен е,
 * има график и т.н. — според списъка, който подава извикващият). Няма ли го там,
 * правилото не важи: по-добре обичайното делене, отколкото никой да не поеме срещата.
 */
export function samoPriOt<T extends { slug?: string | null }>(
  closers: readonly T[],
  now: Date = new Date(),
  pravila: readonly SamoPri[] = SAMO_PRI
): T | null {
  const p = samoPriSega(now, pravila);
  if (!p) return null;
  return closers.find((c) => (c.slug ?? "") === p.slug) ?? null;
}

/** Списъкът за записване: само той, докато правилото важи; иначе — всички, както са подадени. */
export function samoPriFiltar<T extends { slug?: string | null }>(
  closers: readonly T[],
  now: Date = new Date(),
  pravila: readonly SamoPri[] = SAMO_PRI
): T[] {
  const samo = samoPriOt(closers, now, pravila);
  return samo ? [samo] : [...closers];
}

/** „04.01“ от „2027-01-04“. */
export function denKratko(den: string): string {
  return `${den.slice(8, 10)}.${den.slice(5, 7)}`;
}

/** Редът за екипа над календара; null — правилото не важи. */
export function samoPriNadpis(
  closers: ReadonlyArray<{ slug?: string | null; full_name: string }>,
  now: Date = new Date(),
  pravila: readonly SamoPri[] = SAMO_PRI
): string | null {
  const p = samoPriSega(now, pravila);
  const samo = samoPriOt(closers, now, pravila);
  if (!p || !samo) return null;
  return `До ${denKratko(p.doDen)} включително всяка нова среща се записва при ${samo.full_name}. После пак се делят между клоузърите.`;
}
