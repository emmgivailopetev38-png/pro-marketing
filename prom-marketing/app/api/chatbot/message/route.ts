/* ---------------------------------------------------------------------------
   Чатът на сайта: готови отговори, без модел и без външни услуги (24.12.2026).

   Човекът вече е видял отговора: двигателят върви в браузъра. Тук същият двигател
   смята същия отговор за дневника (/admin/chatbots) и за кеширан стар прозорец,
   който още чака отговора от сървъра. Базата се пипа чак след отговора, в after().
--------------------------------------------------------------------------- */

import { after, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";
import { chatReplySchema, type ChatReply } from "@/lib/chatbot/types";
import { chat, NACHALO, type Buton, type Deistvie, type Rezultat } from "@/lib/chatbot/gotovi";
import { chatZapisSchema, MODEL_GOTOVI, type ChatZapis } from "@/lib/chatbot/gotovi/zapis";
import { qualifyTurn } from "@/lib/chatbot/qualifier";
import { CHAT_NA_DEN, CHAT_PROZOREC_MIN, chatSpryan } from "@/lib/chatbot/limit";
import { isOwnOrigin } from "@/lib/security/form-guard";
import { clientIp } from "@/lib/voice/quota";
import { SAIT_TEL_DISPLAY } from "@/lib/site/kontakt";
import { izvesti } from "./izvestiya";
import { kartonOtStariya, zakachiKamKartona } from "./karton";
import { chetiRazgovor, eOtkaz, KLUCH_OTKAZ, nameriIliSazdai, oshteOtkaz, proveri, SCOPE, zaZapis, type Posetitel } from "./razgovor";

export const dynamic = "force-dynamic";

/**
 * Формата на кеширания стар прозорец не праща нищо към сървъра. Вместо нея човекът получава
 * два пътя, които работят.
 */
const VMESTO_STARATA_FORMA = `Звънни ни на ${SAIT_TEL_DISPLAY} или си запиши безплатна консултация: https://promarketing.pw/booking`;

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

  const posetitel = zaZapis(zapis, rezultat, null);
  const body: ChatReply = {
    reply: tekst,
    // „Спрете да ме търсите“ не е лийд, дори с имейл вътре.
    qualified:
      !eOtkaz(zapis, rezultat, null) &&
      (zapis.sabitie === "liid" ||
        qualifyTurn({ scope: SCOPE, message: zapis.message, userTurns: 1, visitor: bezNull(posetitel) }).qualified),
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

function bezNull(p: Posetitel) {
  return { name: p.name ?? undefined, email: p.email ?? undefined, phone: p.phone ?? undefined };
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
    // Оставеният контакт и отказът пак стигат до Ивайло: известията имат свой таван.
    await izvesti(sb, z, r, await chetiRazgovor(sb, z.sessionId), polucheno);
    return;
  }

  // Копие: известието сравнява с прочетеното ПРЕДИ тази заявка да се запише.
  const razgovor = { ...(await nameriIliSazdai(sb, z, r, sega)) };
  const nov = zaZapis(z, r, razgovor);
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
  // „Спрете да ме търсите“ и любезностите след него („ок“, „Иван Петров“) не правят лийд.
  const otkaz = oshteOtkaz(z, r, razgovor);

  let kartonId = razgovor.contact_id;
  let sIzvestie = false;
  if (liid) {
    // При всяка форма: от същия браузър може да пише друг човек, с друг картон.
    kartonId = (await zakachiKamKartona(sb, razgovor, posetitel.phone, polucheno)) ?? kartonId;
  } else if (starUidzhet && !otkaz && !r?.sKontakt && ocenka.qualified && posetitel.email && !kartonId) {
    // Новият прозорец прави картон само през формата с телефон. Старият няма такава форма.
    // Отказ и „търся работа“ не са лийд: за тях има само известие.
    kartonId = await kartonOtStariya(z, razgovor.id, posetitel, ocenka.score, sega);
  } else {
    sIzvestie = true;
  }

  const sast = r?.sastoyanie ?? z.sastoyanie;
  const novaOcenka = liid ? 100 : ocenka.score;
  const predi = razgovor.qualification_score;
  try {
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
        ...(predi == null && !otkaz ? { qualification_score: novaOcenka } : {}),
        // Само нагоре: следващ въпрос не бива да върне оставил телефон в „отворен“.
        // „Спрете да ме търсите“ не прави лийд и не вдига оценката.
        ...(razgovor.status === "open" && !otkaz && (liid || ocenka.qualified) ? { status: "qualified" } : {}),
        ...(kartonId && kartonId !== razgovor.contact_id ? { contact_id: kartonId } : {}),
        ...(sast ? { meta: { ...(razgovor.meta ?? {}), bransh: sast.bransh, posledno: otkaz ? KLUCH_OTKAZ : sast.posledno } } : {}),
      })
      .eq("id", razgovor.id);
    proveri("разговорът", obnoviGreshka);
    // Оценката само расте, и то с условие в базата, а не според прочетеното в началото.
    if (predi != null && !otkaz && novaOcenka > predi) {
      const { error } = await sb
        .from("chatbot_conversations")
        .update({ qualification_score: novaOcenka })
        .eq("id", razgovor.id)
        .lt("qualification_score", novaOcenka);
      proveri("оценката", error);
    }
  } finally {
    // Чак след записа: известието чака телефоните на Ивайло, а „спрете“, написано междувременно,
    // трябва да намери номера в разговора. Тръгва и ако записът не е успял.
    if (sIzvestie) await izvesti(sb, z, r, razgovor, polucheno);
  }
}
