/* ---------------------------------------------------------------------------
   Чатът на сайта: готови отговори, без модел и без външни услуги (24.12.2026).

   Човекът вече е видял отговора: двигателят върви в браузъра. Тук същият двигател
   смята същия отговор за дневника (/admin/chatbots) и за кеширан стар прозорец,
   който още чака отговора от сървъра. Базата се пипа чак след отговора, в after().
--------------------------------------------------------------------------- */

import { after, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";
import { chatReplySchema, type ChatReply } from "@/lib/chatbot/types";
import { chat, izvadiKontakt, NACHALO, NAI_DALAG_ZA_KONTAKT, type Buton, type Deistvie, type Rezultat } from "@/lib/chatbot/gotovi";
import { chatZapisSchema, MODEL_GOTOVI, type ChatZapis } from "@/lib/chatbot/gotovi/zapis";
import { qualifyTurn } from "@/lib/chatbot/qualifier";
import { CHAT_NA_DEN, CHAT_PROZOREC_MIN, chatSpryan } from "@/lib/chatbot/limit";
import { isOwnOrigin } from "@/lib/security/form-guard";
import { clientIp } from "@/lib/voice/quota";
import { zakachiOtLink } from "@/lib/afiliat/zakachi";
import { upsertContactAndLog } from "@/lib/contacts/repository";
import { CHAT_LIID } from "@/lib/leads/zvani-chovek";
import { zapishiPuls } from "@/lib/puls/zapis";
import { SAIT_TEL_DISPLAY } from "@/lib/site/kontakt";

export const dynamic = "force-dynamic";

const SCOPE = "site_chatbot";
/** Колко назад търсим изпратената форма: заявката за дневника тръгва веднага след нея. */
const FORMA_PREDI_MS = 15 * 60_000;
/** Таван на известията „написа контакт в чата“ за денонощие: чужд скрипт не бива да залее телефона на Ивайло. */
const IZVESTIYA_NA_DEN = 20;
/**
 * Формата на кеширания стар прозорец не праща нищо към сървъра. Вместо нея човекът получава
 * два пътя, които работят.
 */
const VMESTO_STARATA_FORMA = `Звънни ни на ${SAIT_TEL_DISPLAY} или си запиши безплатна консултация: https://promarketing.pw/booking`;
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

  const staraForma = starUidzhet && rezultat?.deistvie?.vid === "forma";
  const tekst = staraForma ? VMESTO_STARATA_FORMA : (rezultat?.tekst ?? "");

  const polucheno = new Date();
  after(async () => {
    try {
      await zapishi(zapis, rezultat, tekst, polucheno, starUidzhet);
    } catch (e) {
      // Само видът на грешката: в текста ѝ може да има данни на човека.
      console.error("[chatbot] дневникът не се записа:", e instanceof Error ? e.name : "грешка");
    }
  });

  const posetitel = posetitelOt(zapis);
  const body: ChatReply = {
    reply: tekst,
    qualified:
      zapis.sabitie === "liid" ||
      qualifyTurn({ scope: SCOPE, message: zapis.message, userTurns: 1, visitor: bezNull(posetitel) }).qualified,
    // Новият прозорец не чете отговора: бутоните му идват от двигателя в браузъра.
    suggestions: starUidzhet ? (rezultat?.butoni ?? []).filter(stavaKatoTekst).slice(0, 4).map((b) => b.tekst) : [],
    collect: [],
    action: staraForma ? "none" : starDeistvie(rezultat?.deistvie),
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

/**
 * Кешираният стар прозорец праща натиснатия бутон като текст. Получава само бутоните, които
 * и така водят където трябва: връзките и формата като текст дават „не разбрах“.
 */
function stavaKatoTekst(b: Buton): boolean {
  const r = chat.otgovori({ tekst: b.tekst });
  return b.kam ? r.namerenie === b.kam : b.deistvie?.vid === "zapisvane" && r.deistvie?.vid === "zapisvane";
}

/**
 * Телефонът и имейлът, написани в самото съобщение, със същия код, с който отговаря чатът:
 * преди дневникът пропускаше „0888.123.456“, а записваше ЕИК и дата като телефон.
 * Бутоните не се гледат: в текста им е НАШИЯТ телефон („Обади се: 0877 399 963“).
 */
function kontaktVTeksta(z: ChatZapis): { telefon?: string; imeil?: string } | null {
  return z.sabitie || z.kam ? null : izvadiKontakt(z.message.slice(0, NAI_DALAG_ZA_KONTAKT));
}

function posetitelOt(z: ChatZapis): Posetitel {
  const vTeksta = kontaktVTeksta(z);
  // Човек често пише имейла си насред разговора: написаното сега е по-ново от запомненото.
  // При изпратена форма е обратно: там полето е потвърденото.
  const parvoPoleto = z.sabitie === "liid";
  const izberi = (pole?: string, tekst?: string) => (parvoPoleto ? pole || tekst : tekst || pole)?.trim() || null;
  return {
    name: z.visitor?.name?.trim() || null,
    email: izberi(z.visitor?.email, vTeksta?.imeil)?.toLowerCase() ?? null,
    phone: izberi(z.visitor?.phone, vTeksta?.telefon),
  };
}

function bezNull(p: Posetitel) {
  return { name: p.name ?? undefined, email: p.email ?? undefined, phone: p.phone ?? undefined };
}

/** supabase-js връща грешката, вместо да я хвърли; тук спираме при първата. */
function proveri(kade: string, error: { code?: string } | null): void {
  if (error) throw Object.assign(new Error(kade), { name: `${kade} (${error.code ?? "?"})` });
}

async function zapishi(z: ChatZapis, r: Rezultat | null, tekst: string, polucheno: Date, starUidzhet: boolean): Promise<void> {
  const sb = createServiceClient();
  const sega = polucheno.toISOString();

  // Общ дневен таван за редовете. Нов sessionId не го заобикаля. При счупено броене пускаме.
  const { count: dnes } = await sb
    .from("chatbot_messages")
    .select("id", { count: "exact", head: true })
    .eq("role", "user")
    .gte("created_at", new Date(polucheno.getTime() - 24 * 3600_000).toISOString());
  if ((dnes ?? 0) >= CHAT_NA_DEN) {
    // Без този ред пълният дневник изглеждаше като ден без въпроси.
    console.error(`[chatbot] дневният таван (${CHAT_NA_DEN}) е стигнат, съобщението не е записано`);
    return;
  }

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
      // каквото човекът е видял: за стария прозорец текстът може да е друг
      content: tekst,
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
  const napisan = kontaktVTeksta(z);
  if (liid && !kartonId) kartonId = await zakachiKamKartona(sb, razgovor.id, posetitel.phone, polucheno);
  // Новият прозорец прави картон само през формата с телефон. Старият няма такава форма.
  else if (starUidzhet && ocenka.qualified && posetitel.email && !kartonId) {
    kartonId = await kartonOtStariya(z, razgovor.id, posetitel, ocenka.score, sega);
  } else if (!starUidzhet && napisan && !kartonId) {
    await izvestiZaKontakt(sb, razgovor.id, napisan, z.message, polucheno);
  }

  const sast = r?.sastoyanie ?? z.sastoyanie;
  const novaOcenka = liid ? 100 : ocenka.score;
  const predi = razgovor.qualification_score;
  // Записва се само това, което носи тази заявка. Две почти едновременни заявки четат един и същ
  // стар ред и втората не бива да изтрие телефона, картона или статуса, записани от първата.
  const { error: obnoviGreshka } = await sb
    .from("chatbot_conversations")
    .update({
      last_message_at: sega,
      ...(nov.name ? { visitor_name: nov.name } : {}),
      ...(nov.email ? { visitor_email: nov.email } : {}),
      ...(nov.phone ? { visitor_phone: nov.phone } : {}),
      // стар ред без оценка: няма какво да пазим
      ...(predi == null ? { qualification_score: novaOcenka } : {}),
      // Само нагоре: следващ въпрос не бива да върне оставил телефон в „отворен“.
      ...(razgovor.status === "open" && (liid || ocenka.qualified) ? { status: "qualified" } : {}),
      ...(kartonId && kartonId !== razgovor.contact_id ? { contact_id: kartonId } : {}),
      ...(sast ? { meta: { ...(razgovor.meta ?? {}), bransh: sast.bransh, posledno: sast.posledno } } : {}),
    })
    .eq("id", razgovor.id);
  proveri("разговорът", obnoviGreshka);
  // Оценката само расте, и то с условие в базата, а не според прочетеното в началото.
  if (predi != null && novaOcenka > predi) {
    const { error } = await sb
      .from("chatbot_conversations")
      .update({ qualification_score: novaOcenka })
      .eq("id", razgovor.id)
      .lt("qualification_score", novaOcenka);
    proveri("оценката", error);
  }
}

/**
 * Човек написа телефон или имейл в чата. Картон се прави чак с изпратената форма, затова дотогава
 * Ивайло получава известие в Пулс: оставеният контакт не остава само в дневника. Едно на разговор.
 */
async function izvestiZaKontakt(
  sb: Baza,
  razgovorId: string,
  k: { telefon?: string; imeil?: string },
  saobshtenie: string,
  polucheno: Date,
): Promise<void> {
  const { count } = await sb
    .from("puls_sabitia")
    .select("id", { count: "exact", head: true })
    .ilike("dedupe_key", "chat-kontakt:%")
    .gte("created_at", new Date(polucheno.getTime() - 24 * 3600_000).toISOString());
  if ((count ?? 0) >= IZVESTIYA_NA_DEN) return;
  await zapishiPuls({
    tema: "zapitvane",
    vazhnost: "normalno",
    zaglavie: `Чат на сайта: написа ${k.telefon ? "телефон" : "имейл"} в разговора`,
    tekst: [
      [k.telefon, k.imeil].filter(Boolean).join(" · "),
      `„${saobshtenie.replace(/\s+/g, " ").trim().slice(0, 300)}“`,
      "Картон има чак след изпратена форма.",
    ].join("\n"),
    url: `/admin/chatbots/${razgovorId}`,
    dedupe_key: `chat-kontakt:${razgovorId}`,
  });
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
      // изрично: оценката после само расте (виж zapishi), а „няма картон“ е null, не липсващо поле
      qualification_score: 0,
      contact_id: null,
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
 * към него. Търсим го по следата, която формата на чата току-що е оставила (website_form със
 * съобщение, което започва с CHAT_LIID), а не по телефон: иначе всеки, който знае нечий номер,
 * можеше да допише свой текст в чужд картон, а при имейл от друг картон въпросите отиваха другаде.
 */
async function zakachiKamKartona(sb: Baza, razgovorId: string, telefon: string | null, polucheno: Date): Promise<string | null> {
  if (!telefon) return null;
  const sega = polucheno.toISOString();
  const { data: zayavki, error } = await sb
    .from("contact_activities")
    .select("contact_id")
    .eq("activity_type", "website_form")
    .eq("metadata->>phone", telefon)
    .ilike("metadata->>message", `${CHAT_LIID}%`)
    .gte("created_at", new Date(polucheno.getTime() - FORMA_PREDI_MS).toISOString())
    .order("created_at", { ascending: false })
    .limit(1);
  const kartonId = (zayavki as Array<{ contact_id: string | null }> | null)?.[0]?.contact_id;
  if (error || !kartonId) return null;

  const dedupe = `chatbot:${razgovorId}`;
  const { data: veche } = await sb
    .from("contact_activities")
    .select("id")
    .eq("contact_id", kartonId)
    .eq("activity_type", "chatbot")
    .contains("metadata", { dedupe_key: dedupe })
    .limit(1);
  if (veche?.length) return kartonId;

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

  const { error: g } = await sb.from("contact_activities").insert({
    contact_id: kartonId,
    activity_type: "chatbot",
    title: "Чат на сайта · разговор",
    body: vaprosi.length ? `Попита в чата:\n${vaprosi.join("\n")}` : "Остави телефон, без да пита нещо.",
    occurred_at: sega,
    created_by: "website",
    metadata: { conversation_id: razgovorId, dedupe_key: dedupe },
  });
  if (g) {
    // Не хвърляме: лийдът вече е в картона, а телефонът и статусът на разговора трябва да се запишат.
    console.error("[chatbot] въпросите не се закачиха:", g.code ?? "?");
    return null;
  }
  return kartonId;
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
