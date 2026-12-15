/**
 * Едно по едно за един и същ ключ (15.12.2026).
 *
 * Поканите за срещата (до клоузъра, до човека, до Ивайло) пишат всяка своя ключ в
 * `bookings.raw_payload` с „чети целия обект → добави своето → запиши целия обект“.
 * /booking ги праща успоредно (Promise.all) и трите четения стават преди първия запис →
 * последният записал трие другите два ключа. Така на срещата от 05.12 (Петър Петров)
 * остана само `owner_invite`: без `closer_invite` отмяна или нов час не стигат до
 * календара на клоузъра, без `lead_invite` — до човека.
 *
 * `poRed(ключ, fn)` пуска fn след като е свършило всичко, пуснато преди него със същия
 * ключ (в този процес). Грешка в едното не спира следващите.
 */
const opashki = new Map<string, Promise<void>>();

export function poRed<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const predi = opashki.get(key) ?? Promise.resolve();
  const tozi = predi.then(fn);
  const krai = tozi.then(
    () => undefined,
    () => undefined
  );
  opashki.set(key, krai);
  void krai.then(() => {
    if (opashki.get(key) === krai) opashki.delete(key);
  });
  return tozi;
}

/** Колко ключа чакат в момента — само за тестовете. */
export function chakashtiKlyuchove(): number {
  return opashki.size;
}
