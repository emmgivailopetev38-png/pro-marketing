import { NextResponse } from "next/server";
import { nadLimit, nulirai, varni } from "@/lib/afiliat/limiti";

/*
 * Лимит на грешните опити за вход (/admin, /ekip, споделените линкове) — същият
 * брояч като при входа на афилиейтите.
 *
 * Броячът е в паметта на инстанцията: спира цикъла, но на Vercel всяка инстанция
 * брои отделно. Трайният брояч в базата е подготвен в
 * supabase/migrations/20261222190000_vhod_opiti.sql и чака одобрение.
 *
 * Акаунтът се брои заедно с IP-то нарочно: лимит само по акаунт би позволил на
 * всеки непознат да заключи собственика с осем грешни пароли.
 */
export const VHOD_MAX = 8;
/** От един адрес, през всички акаунти: офисът е зад едно IP, затова е по-широк. */
export const VHOD_MAX_IP = 30;
export const VHOD_MIN = 15;
export const VHOD_MNOGO = `Твърде много опити. Пробвай пак след ${VHOD_MIN} минути.`;

type Vhod = "admin" | "ekip" | "razgovorat";
const PROZOREC = VHOD_MIN * 60_000;
const poAkaunt = (v: Vhod, akaunt: string, ip: string) => `vhod-${v}:${akaunt}:${ip}`;
const poIp = (v: Vhod, ip: string) => `vhod-${v}-ip:${ip}`;

/** Извиква се ПРЕДИ проверката на паролата (паралелните опити също се броят). true = стоп. */
export function vhodSpryan(v: Vhod, akaunt: string, ip: string): boolean {
  return nadLimit(poAkaunt(v, akaunt, ip), VHOD_MAX, PROZOREC) || nadLimit(poIp(v, ip), VHOD_MAX_IP, PROZOREC);
}

/** Верният вход нулира брояча на акаунта и не се брои за адреса. */
export function vhodUspeshen(v: Vhod, akaunt: string, ip: string): void {
  nulirai(poAkaunt(v, akaunt, ip));
  varni(poIp(v, ip));
}

export function otgovorMnogoOpiti(): NextResponse {
  return NextResponse.json({ error: VHOD_MNOGO }, { status: 429, headers: { "Retry-After": String(VHOD_MIN * 60) } });
}
