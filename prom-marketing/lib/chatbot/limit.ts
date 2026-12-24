import { nadLimit } from "@/lib/afiliat/limiti";

/*
 * Таваните на чата на сайта. Броячът по адрес е в паметта на инстанцията (спира
 * цикъла от един бот); дневният таван се брои в базата и е общ за всички.
 */
export const CHAT_NA_ADRES = 30;
export const CHAT_PROZOREC_MIN = 10;
export const CHAT_NA_DEN = 600;

/** Вика се веднъж на съобщение. true = този адрес пише твърде бързо. */
export function chatSpryan(ip: string | null): boolean {
  return nadLimit(`chat:${ip ?? "bez-adres"}`, CHAT_NA_ADRES, CHAT_PROZOREC_MIN * 60_000);
}
