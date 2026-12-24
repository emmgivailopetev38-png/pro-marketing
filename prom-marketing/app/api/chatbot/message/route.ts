/* ---------------------------------------------------------------------------
   Чатът на сайта: готови отговори, без модел и без външни услуги (24.12.2026).

   Човекът вече е видял отговора: двигателят върви в браузъра. Тук същият двигател
   смята същия отговор за дневника (/admin/chatbots) и за кеширан стар прозорец,
   който още чака отговора от сървъра. Базата се пипа чак след отговора, в after().
--------------------------------------------------------------------------- */

import { after, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";
import { chatReplySchema, type ChatReply } from "@/lib/chatbot/types";
import { chat, NACHALO, type Deistvie, type Rezultat } from "@/lib/chatbot/gotovi";
import { chatZapisSchema, MODEL_GOTOVI, type ChatZapis } from "@/lib/chatbot/gotovi/zapis";
import { qualifyTurn, extractIdentity } from "@/lib/chatbot/qualifier";
import { CHAT_NA_DEN, CHAT_PROZOREC_MIN, chatSpryan } from "@/lib/chatbot/limit";
import { isOwnOrigin } from "@/lib/security/form-guard";
import { clientIp } from "@/lib/voice/quota";
import { zakachiOtLink } from "@/lib/afiliat/zakachi";
import { phoneVariants, upsertContactAndLog } from "@/lib/contacts/repository";

export const dynamic = "force-dynamic";

const SCOPE = "site_chatbot";
type Baza = ReturnType<typeof createServiceClient>;
type Posetitel = { name: string | null; email: string | null; phone: string | null };

interface Razgovor {
  id: string;
  status: string;
  qualification_score: number | null;
  visitor_name: string | null;
  visitor_email: string | null;
  visitor_phone: string | null;
  contact_id: string | null;
  meta: Record<string, unknown> | null;
}
const POLETA = "id, status, qualification_score, visitor_name, visitor_email, visitor_phone, contact_id, meta";

export async function POST(request: Request) {
  if (!isOwnOrigin(request)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  if (chatSpryan(clientIp(request))) {
    return NextResponse.json(
      { error: "too_many" },
      { status: 429, headers: { "Retry-After": String(CHAT_PROZOREC_MIN * 60) } }
    );
  }
  const rawBody: unknown = await request.json().catch(() => null);
  const parsed = chatZapisSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload", issues: parsed.error.issues }, { status: 400 });
  }
  const zapis = parsed.data;
  // Само старият прозорец (кеш в браузъра) праща scope.
  const starUidzhet = typeof rawBody === "object" && rawBody !== null && "scope" in rawBody;

  const rezultat = zapis.sabitie
    ? null
    : chat.otgovori(zapis.kam ? { kam: zapis.kam } : { tekst: zapis.message }, zapis.sastoyanie ?? NACHALO);

  const polucheno = new Date();
  after(async () => {
    try {
      await zapishi(zapis, rezultat, polucheno, starUidzhet);
    } catch (e) {
      // Само видът на грешката: в текста ѝ може да има данни на човека.
      console.error("[chatbot] дневникът не се записа:", e instanceof Error ? e.name : "грешка");
    }
  });

  const posetitel = posetitelOt(zapis);
  const body: ChatReply = {
    reply: rezultat?.tekst ?? "",
    qualified:
      zapis.sabitie === "liid" ||
      qualifyTurn({ scope: SCOPE, message: zapis.message, userTurns: 1, visitor: bezNull(posetitel) }).qualified,
    suggestions: (rezultat?.butoni ?? []).slice(0, 4).map((b) => b.tekst),
    collect: [],
    action: starDeistvie(rezultat?.deistvie),
    namerenie: rezultat?.namerenie ?? null,
  };
  return NextResponse.json(chatReplySchema.parse(body));
}

/** Действието с имената, които кешираният стар прозорец разбира. */
function starDeistvie(d: Deistvie | undefined): ChatReply["action"] {
  if (d?.vid === "zapisvane") return "open_booking";
  if (d?.vid === "forma") return "open_contact_form";
  return "none";
}

function posetitelOt(z: ChatZapis): Posetitel {
  const vTeksta = extractIdentity(z.message);
  // Човек често пише имейла си насред разговора: написаното сега е по-ново от запомненото.
  // При изпратена форма е обратно: там полето е потвърденото.
  const parvoPoleto = z.sabitie === "liid";
  const izberi = (pole?: string, tekst?: string) => (parvoPoleto ? pole || tekst : tekst || pole)?.trim() || null;
  return {
    name: z.visitor?.name?.trim() || null,
    email: izberi(z.visitor?.email, vTeksta.email)?.toLowerCase() ?? null,
    phone: izberi(z.visitor?.phone, vTeksta.phone),
  };
}

function bezNull(p: Posetitel) {
  return { name: p.name ?? undefined, email: p.email ?? undefined, phone: p.phone ?? undefined };
}

/** supabase-js връща грешката, вместо да я хвърли; тук спираме при първата. */
function proveri(kade: string, error: { code?: string } | null): void {
  if (error) throw Object.assign(new Error(kade), { name: `${kade} (${error.code ?? "?"})` });
}

async function zapishi(z: ChatZapis, r: Rezultat | null, polucheno: Date, starUidzhet: boolean): Promise<void> {
  const sb = createServiceClient();
  const sega = polucheno.toISOString();

  // Общ дневен таван за редовете. Нов sessionId не го заобикаля. При счупено броене пускаме.
  const { count: dnes } = await sb
    .from("chatbot_messages")
    .select("id", { count: "exact", head: true })
    .eq("role", "user")
    .gte("created_at", new Date(polucheno.getTime() - 24 * 3600_000).toISOString());
  if ((dnes ?? 0) >= CHAT_NA_DEN) return;

  const nov = posetitelOt(z);
  const razgovor = await nameriIliSazdai(sb, z, nov, sega);
  const posetitel: Posetitel = {
    name: nov.name ?? razgovor.visitor_name,
    email: nov.email ?? razgovor.visitor_email,
    phone: nov.phone ?? razgovor.visitor_phone,
  };

  // Един insert за двата реда би им дал еднакъв час и редът им щеше да е случаен.
  const redove = [
    {
      conversation_id: razgovor.id,
      role: "user",
      content: z.message,
      model: null as string | null,
      latency_ms: null as number | null,
      metadata: {
        namerenie: r?.namerenie ?? null,
        tochki: r?.tochki ?? 0,
        ...(z.kam ? { kam: z.kam } : {}),
        ...(z.sabitie ? { sabitie: z.sabitie } : {}),
      } as Record<string, unknown>,
      created_at: sega,
    },
  ];
  if (r) {
    redove.push({
      conversation_id: razgovor.id,
      role: "assistant",
      content: r.tekst,
      model: MODEL_GOTOVI,
      latency_ms: 0,
      metadata: { namerenie: r.namerenie },
      created_at: new Date(polucheno.getTime() + 1).toISOString(),
    });
  }
  const { error: redGreshka } = await sb.from("chatbot_messages").insert(redove);
  proveri("редовете", redGreshka);

  const { count: hodove } = await sb
    .from("chatbot_messages")
    .select("id", { count: "exact", head: true })
    .eq("conversation_id", razgovor.id)
    .eq("role", "user");
  const ocenka = qualifyTurn({ scope: SCOPE, message: z.message, userTurns: hodove ?? 1, visitor: bezNull(posetitel) });
  const liid = z.sabitie === "liid";

  let kartonId = razgovor.contact_id;
  if (liid && !kartonId) kartonId = await zakachiKamKartona(sb, razgovor.id, posetitel.phone, sega);
  // Новият прозорец прави картон само през формата с телефон. Старият няма такава форма.
  else if (starUidzhet && ocenka.qualified && posetitel.email && !kartonId) {
    kartonId = await kartonOtStariya(z, razgovor.id, posetitel, ocenka.score, sega);
  }

  const sast = r?.sastoyanie ?? z.sastoyanie;
  const { error: obnoviGreshka } = await sb
    .from("chatbot_conversations")
    .update({
      last_message_at: sega,
      visitor_name: posetitel.name,
      visitor_email: posetitel.email,
      visitor_phone: posetitel.phone,
      // Само нагоре: следващ въпрос не бива да върне оставил телефон в „отворен“.
      qualification_score: liid ? 100 : Math.max(ocenka.score, razgovor.qualification_score ?? 0),
      status: razgovor.status === "open" && (liid || ocenka.qualified) ? "qualified" : razgovor.status,
      contact_id: kartonId,
      ...(sast ? { meta: { ...(razgovor.meta ?? {}), bransh: sast.bransh, posledno: sast.posledno } } : {}),
    })
    .eq("id", razgovor.id);
  proveri("разговорът", obnoviGreshka);
}

/** Разговорът по session_id (уникален): две заявки в един миг правят един ред. */
async function nameriIliSazdai(sb: Baza, z: ChatZapis, p: Posetitel, sega: string): Promise<Razgovor> {
  const cheti = async () => {
    const { data, error } = await sb
      .from("chatbot_conversations")
      .select(POLETA)
      .eq("session_id", z.sessionId)
      .eq("channel", "website")
      .maybeSingle();
    proveri("четенето", error);
    return data as Razgovor | null;
  };
  const ima = await cheti();
  if (ima) return ima;
  const { data, error } = await sb
    .from("chatbot_conversations")
    .insert({
      scope: SCOPE,
      channel: "website",
      session_id: z.sessionId,
      visitor_name: p.name,
      visitor_email: p.email,
      visitor_phone: p.phone,
      source_url: z.sourceUrl ?? null,
      status: "open",
      started_at: sega,
      last_message_at: sega,
    })
    .select(POLETA)
    .single();
  if (!error && data) return data as Razgovor;
  // 23505 = другата заявка го е създала между четенето и записа.
  const veche = error?.code === "23505" ? await cheti() : null;
  if (!veche) proveri("създаването", error ?? {});
  return veche as Razgovor;
}

/**
 * Картонът вече е създаден от /api/leads/submit, с известието. Тук само добавяме въпросите
 * към него. upsertContactAndLog прави нов картон, ако не намери човека, затова първо
 * гледаме има ли го (същото търсене по телефон като в двата файла) и без него не я викаме.
 */
async function zakachiKamKartona(sb: Baza, razgovorId: string, telefon: string | null, sega: string): Promise<string | null> {
  if (!telefon) return null;
  const { data: karton, error } = await sb.from("contacts").select("id").in("phone", phoneVariants(telefon)).limit(1);
  if (error || !karton?.length) return null;

  const { data: redove } = await sb
    .from("chatbot_messages")
    .select("content, metadata")
    .eq("conversation_id", razgovorId)
    .eq("role", "user")
    .order("created_at", { ascending: false })
    .limit(20);
  const vaprosi = ((redove ?? []) as Array<{ content: string; metadata: { sabitie?: string } | null }>)
    .filter((v) => !v.metadata?.sabitie)
    .map((v) => `• ${v.content.slice(0, 300)}`)
    .reverse();

  const res = await upsertContactAndLog({
    phone: telefon,
    source: SCOPE,
    activity: {
      type: "chatbot",
      title: "Чат на сайта · разговор",
      body: vaprosi.length ? `Попита в чата:\n${vaprosi.join("\n")}` : "Остави телефон, без да пита нещо.",
      occurred_at: sega,
      metadata: { conversation_id: razgovorId },
      created_by: "website",
      dedupe_key: `chatbot:${razgovorId}`,
    },
  });
  return res.contact_id;
}

/** Правилото на стария прозорец: картон при имейл и оценка от 60 нагоре. Отпада с кеша. */
async function kartonOtStariya(z: ChatZapis, razgovorId: string, p: Posetitel, tochki: number, sega: string): Promise<string | null> {
  const res = await upsertContactAndLog({
    full_name: p.name,
    email: p.email,
    phone: p.phone,
    source: SCOPE,
    source_ref: razgovorId,
    initial_stage: "contacted",
    activity: {
      type: "chatbot",
      title: `Чатбот разговор · ${SCOPE}`,
      occurred_at: sega,
      body: `Съобщение: ${z.message.slice(0, 200)}`,
      metadata: { conversation_id: razgovorId, qualification_score: tochki, source_url: z.sourceUrl ?? null },
      dedupe_key: `chatbot:${razgovorId}`,
    },
  });
  // Дошъл ли е през линк на афилиейт (/r/<код>).
  await zakachiOtLink(res.contact_id);
  return res.contact_id;
}
