/* Въпросите, за които чатът на сайта няма сигурен готов отговор (/admin/chatbots). */

import type { SupabaseClient } from "@supabase/supabase-js";
import { KLUCH_NERAZBRAN } from "@/lib/chatbot/gotovi";
import type { Pat } from "@/lib/chatbot/gotovi/tipove";
import { patOt } from "./chat-dumi";

/** Пътища, по които чатът е отговорил с търсене, предположение или уточняване. */
export const PAT_BEZ_OTGOVOR = ["nerazbran", "tarsene", "blizki", "utochni", "popravka"] as const satisfies readonly Pat[];

export const NAI_MNOGO_VAPROSI = 30;
const NAI_MNOGO_PREDISHNI = 1000;
const POLETA = "id, content, created_at, conversation_id, metadata";

export interface RedVapros {
  id: string;
  content: string;
  created_at: string;
  conversation_id: string;
  metadata: Record<string, unknown> | null;
}

export interface NerazbranVapros {
  id: string;
  content: string;
  created_at: string;
  conversation_id: string;
  /** null при старите редове, записани без път. */
  pat: Pat | null;
  /** При поправка `content` е предишният въпрос, а тук е написаното след него. */
  popravka?: string;
}

const chas = (r: { created_at: string }): number => new Date(r.created_at).getTime();
const novoPrediStaro = (a: RedVapros, b: RedVapros): number => chas(b) - chas(a);

/** Двете заявки в един списък: без повторения, новото отпред, до 30. */
export function sleiRedove(...spisatsi: RedVapros[][]): RedVapros[] {
  const poId = new Map(spisatsi.flat().map((r) => [r.id, r]));
  return [...poId.values()].sort(novoPrediStaro).slice(0, NAI_MNOGO_VAPROSI);
}

/** „Не това питах“: грешно отговореният въпрос е предишният в същия разговор. Няма ли го, остава самата поправка. */
export function podgotviVaprosi(redove: RedVapros[], predishni: RedVapros[]): NerazbranVapros[] {
  const podred = [...predishni].sort(novoPrediStaro);
  return redove.map(({ id, content, created_at, conversation_id, metadata }) => {
    const pat = patOt(metadata?.pat);
    const v: NerazbranVapros = { id, content, created_at, conversation_id, pat };
    if (pat !== "popravka") return v;
    const predi = podred.find(
      (p) =>
        p.conversation_id === conversation_id &&
        chas(p) < chas({ created_at }) &&
        !p.metadata?.sabitie &&
        p.metadata?.pat !== "popravka",
    );
    return predi ? { ...v, content: predi.content, popravka: content } : v;
  });
}

/**
 * Две заявки, а не .or(): филтър по `metadata->>…` вътре в .or() никъде в проекта не е ползван на живо,
 * а .eq() и .in() по такова поле са.
 */
export async function zarediNerazbrani(sb: SupabaseClient, ot: Date): Promise<{ vaprosi: NerazbranVapros[]; greshka: boolean }> {
  const zayavka = () => sb.from("chatbot_messages").select(POLETA).eq("role", "user").gte("created_at", ot.toISOString());
  const kraj = { ascending: false } as const;
  const [poNamerenie, poPat] = await Promise.all([
    zayavka().eq("metadata->>namerenie", KLUCH_NERAZBRAN).order("created_at", kraj).limit(NAI_MNOGO_VAPROSI),
    zayavka().in("metadata->>pat", [...PAT_BEZ_OTGOVOR]).order("created_at", kraj).limit(NAI_MNOGO_VAPROSI),
  ]);
  if (poNamerenie.error || poPat.error) return { vaprosi: [], greshka: true };
  const redove = sleiRedove((poNamerenie.data ?? []) as RedVapros[], (poPat.data ?? []) as RedVapros[]);

  const popraveni = [...new Set(redove.filter((r) => r.metadata?.pat === "popravka").map((r) => r.conversation_id))];
  if (popraveni.length === 0) return { vaprosi: podgotviVaprosi(redove, []), greshka: false };
  // Не се ли заредят предишните, списъкът пак излиза: вижда се самата поправка.
  const { data } = await zayavka().in("conversation_id", popraveni).order("created_at", kraj).limit(NAI_MNOGO_PREDISHNI);
  return { vaprosi: podgotviVaprosi(redove, (data ?? []) as RedVapros[]), greshka: false };
}
