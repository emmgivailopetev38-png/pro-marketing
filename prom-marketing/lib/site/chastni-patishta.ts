/* Частните страници (15.12.2026): порталът на партньора /partnyor/<token> (таен ключ)
   и страниците му за клиенти /t/<slug> (витрина и демота: изолация от екипа), и профилите на афилиейтите /afiliat (клиенти и пари). На тях не тръгва нито един тракер (Meta
   Pixel, Google tag, PostHog, Vercel Analytics) — иначе ключът и всичко на
   екрана отиват в чужди табла, които вижда и екипът. От 22.12.2026 и „Пулс“
   (/puls, заедно с демото) — приложението на собственика. От 24.12.2026 и
   /dogovor/<token> — договорът на клиента (таен линк, данни на страните). От 26.12.2026 и порталът
   на клиента /klient/<token> и страницата за одобрение /pregled/<ключ>. От 02.01.2027 и
   /kampania/vgradi — календарът, вграден в чужда страница: там тракерите и банерът за бисквитки
   са работа на страницата, в която стои; записът стига до Meta от сървъра. */

export const CHASTNI_PREFIKSI = ["/partnyor", "/t", "/afiliat", "/puls", "/dogovor", "/klient", "/pregled", "/kampania/vgradi"] as const;

export function eChastenPat(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return CHASTNI_PREFIKSI.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/** Ботове и предварителни прегледи на линкове (Viber, WhatsApp, Messenger…) — не са гледане от човек. */
const BOT_RE = /bot|crawl|spider|preview|facebookexternalhit|facebot|whatsapp|telegrambot|slack|discord|skype|linkedin|embedly|vkshare|pinterest|google-?(inspection|read-aloud)|headless|curl|wget|python-requests|node-fetch|axios/i;

export function eBot(userAgent: string | null | undefined): boolean {
  if (!userAgent) return true;
  return BOT_RE.test(userAgent);
}
