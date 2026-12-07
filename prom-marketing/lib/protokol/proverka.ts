import "server-only";
import { createHash } from "node:crypto";
import { nameriFirma, type Firma } from "./firmi";
import { kanonichenTekst, type ProtokolZapis } from "./logika";
import { protokolShema } from "./shema";

/**
 * Общата проверка на подписания протокол — за PDF маршрута и за имейла.
 * Тялото е ограничено (Vercel приема до 4,5 MB), данните минават през zod,
 * фирмата и техникът са от конфига, а SHA-256 на съдържанието трябва да е
 * същият като подписания. Нищо не се пази и не се логва.
 */

export const MAX_BAYTA = 4_200_000;

export type Greshka = { ok: false; status: number; greshka: string };
export type ProverenProtokol = { ok: true; zapis: ProtokolZapis; firma: Firma };

const GOLYAM = "Протоколът е твърде голям. Пробвайте с по-малка снимка.";

export async function chetiJson(request: Request): Promise<{ ok: true; json: unknown } | Greshka> {
  if (Number(request.headers.get("content-length") ?? "0") > MAX_BAYTA) return { ok: false, status: 413, greshka: GOLYAM };
  const tyalo = await request.text().catch(() => "");
  if (!tyalo || tyalo.length > MAX_BAYTA) return { ok: false, status: 413, greshka: GOLYAM };
  try {
    return { ok: true, json: JSON.parse(tyalo) };
  } catch {
    return { ok: false, status: 400, greshka: "Невалидни данни." };
  }
}

export function proveriProtokol(json: unknown): ProverenProtokol | Greshka {
  const parsed = protokolShema.safeParse(json);
  if (!parsed.success) return { ok: false, status: 400, greshka: "Невалидни данни в протокола." };
  const zapis: ProtokolZapis = parsed.data;
  const firma = nameriFirma(zapis.sadarzhanie.firma);
  if (!firma) return { ok: false, status: 404, greshka: "Непозната фирма." };
  const tehnik = firma.tehnitsi.find((t) => t.id === zapis.sadarzhanie.tehnik.id);
  if (!tehnik || tehnik.ime !== zapis.sadarzhanie.tehnik.ime.trim()) return { ok: false, status: 400, greshka: "Непознат техник." };
  const hash = createHash("sha256").update(kanonichenTekst(zapis.sadarzhanie), "utf8").digest("hex");
  if (hash !== zapis.odit.hash) return { ok: false, status: 409, greshka: "Протоколът е променян след подписа. Подпишете го отново." };
  return { ok: true, zapis, firma };
}

export function otgovorGreshka(g: Greshka): Response {
  return Response.json({ ok: false, greshka: g.greshka }, { status: g.status, headers: { "Cache-Control": "no-store" } });
}
