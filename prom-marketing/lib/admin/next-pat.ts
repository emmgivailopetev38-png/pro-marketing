/**
 * Къде да отиде собственикът след вход (?next=). Само път в нашия сайт —
 * чужд адрес („//зло.com“, „/\зло.com“, „https://…“) пада до /admin.
 */
export function nextPat(next: unknown, inache = "/admin"): string {
  if (typeof next !== "string" || next.length > 500) return inache;
  if (!next.startsWith("/") || next.startsWith("//")) return inache;
  // Обратната черта и контролните знаци (табулация, нов ред) браузърът ги чете като „/“ или ги маха.
  if (/[\\\u0000-\u001f\u007f]/.test(next)) return inache;
  if (next.startsWith("/admin/login")) return inache;
  return next;
}
