/* ---------------------------------------------------------------------------
   Чатът на сайта: готови отговори, без модел и без външни услуги (24.12.2026).

   Човекът вече е видял отговора: двигателят върви в браузъра. Тук същият двигател
   смята същия отговор за дневника (/admin/chatbots) и за кеширан стар прозорец,
   който още чака отговора от сървъра. Базата се пипа чак след отговора, в after().

   Прозорецът с обвивката „umen“ праща `v: 2`. Тогава има два резултата: на ядрото
   (`rezultat`), по който се решава всичко за отказа, контакта и известията, и показаният
   (`pokazano`), който влиза само в дневника. Без `v` всичко върви по стария двигател.
--------------------------------------------------------------------------- */

import { after, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";
import { chatReplySchema, type ChatReply } from "@/lib/chatbot/types";
import { chat, NACHALO, type Buton, type Deistvie, type Rezultat, type Sastoyanie, type Vhod } from "@/lib/chatbot/gotovi";
import { umen } from "@/lib/chatbot/gotovi/umen";
import { segaVSofia } from "@/lib/chatbot/gotovi/umen/chas";
import { otVodachKluch } from "@/lib/chatbot/gotovi/umen/kluchove";
import { zaYadroto } from "@/lib/chatbot/gotovi/umen/sastoyanie";
import { chatZapisSchema, MODEL_GOTOVI, type ChatZapis } from "@/lib/chatbot/gotovi/zapis";
import { qualifyTurn } from "@/lib/chatbot/qualifier";
import { CHAT_NA_DEN, CHAT_PROZOREC_MIN, chatSpryan, otkazSpryan } from "@/lib/chatbot/limit";
import { isOwnOrigin } from "@/lib/security/form-guard";
import { clientIp } from "@/lib/voice/quota";
import { SAIT_TEL_DISPLAY } from "@/lib/site/kontakt";
import { izvesti } from "./izvestiya";
import { kartonOtStariya, zakachiKamKartona } from "./karton";
import { chetiRazgovor, eOtkaz, KLUCH_OTKAZ, nameriIliSazdai, oshteOtkaz, proveri, SCOPE, sledOtkaz, zaZapis, type Posetitel, type Razgovor } from "./razgovor";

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
  const ip = clientIp(request);
  const nadTavana = chatSpryan(ip);
  const rawBody: unknown = await request.json().catch(() => null);
  const parsed = chatZapisSchema.safeParse(rawBody);
  if (!parsed.success) {
    if (nadTavana) return tvardeMnogo();
    return NextResponse.json({ error: "Invalid payload", issues: parsed.error.issues }, { status: 400 });
  }
  const zapis = parsed.data;
  // Само старият прозорец (кеш в браузъра) праща scope.
  const starUidzhet = typeof rawBody === "object" && rawBody !== null && "scope" in rawBody;

  const rezultat = zapis.sabitie ? null : (zapis.v === 2 ? umen.yadroZa : chat.otgovori)(vhodOt(zapis), zapis.sastoyanie ?? NACHALO);

  const zaOtkaza = sPomnenOtkaz(zapis);
  // „Спрете да ми звъните“ минава и над тавана: загубен отказ значи, че екипът продължава да звъни.
  if (nadTavana && (!eOtkaz(zaOtkaza, rezultat, null) || otkazSpryan(ip))) return tvardeMnogo();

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

  const posetitel = zaZapis(zaOtkaza, rezultat, null);
  const body: ChatReply = {
    reply: tekst,
    // „Спрете да ме търсите“ не е лийд, дори с имейл вътре.
    qualified:
      !eOtkaz(zaOtkaza, rezultat, null) &&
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

const tvardeMnogo = () =>
  NextResponse.json({ error: "too_many" }, { status: 429, headers: { "Retry-After": String(CHAT_PROZOREC_MIN * 60) } });

const vhodOt = (z: ChatZapis): Vhod => (z.kam ? { kam: z.kam } : { tekst: z.message });

/**
 * Новият прозорец сам казва, че човекът вече е отказал (`tiho`). Така отказът важи и когато дневникът
 * е пълен или предишната заявка още не е записана. Само за въпросите за отказа: отговорът се смята
 * по истинското състояние.
 */
function sPomnenOtkaz(z: ChatZapis): ChatZapis {
  return z.v === 2 && z.tiho ? { ...z, sastoyanie: { ...(z.sastoyanie ?? NACHALO), posledno: KLUCH_OTKAZ } } : z;
}

/** Какво е видял човекът в прозореца с обвивката. Само за дневника. */
function pokazanoZa(z: ChatZapis, r: Rezultat, razgovor: Razgovor, polucheno: Date): Rezultat {
  const s = z.sastoyanie ?? NACHALO;
  const zaOtkaza = sPomnenOtkaz(z);
  // Гол номер след „спрете“: прозорецът повтаря отговора на отказа (chat-kazhi.ts), а не „Ще ти звъннем“.
  if (z.tiho && !z.kam && !r.spri && eOtkaz(zaOtkaza, r, razgovor)) {
    return { ...chat.otgovori({ kam: KLUCH_OTKAZ }, zaYadroto(s)), pat: "tiho" };
  }
  return umen.reshi(vhodOt(z), s, { sega: segaVSofia(polucheno), tiho: sledOtkaz(zaOtkaza, razgovor) }).pokazano;
}

/** Откъде дойде отговорът: пътят, първите кандидати и ключът на ядрото, ако е друг. Само ключове и числа. */
function patVDnevnika(p: Rezultat, r: Rezultat): Record<string, unknown> {
  return {
    ...(p.pat ? { pat: p.pat } : {}),
    ...(p.kand ? { kand: p.kand.map((k) => `${k.kluch}:${Math.round(k.tochki * 100) / 100}`) } : {}),
    ...(p.namerenie !== r.namerenie ? { yadro: r.namerenie } : {}),
  };
}

/** Темата и крайният избор във водача за картона на разговора (така пише и в политиката, раздел 2в). Изборът остава и след други въпроси; отказът маха и двете. */
function temaIVodach(s: Sastoyanie, otkaz: boolean): Record<string, unknown> {
  if (otkaz) return { tema: null, vodach: null };
  const vodach = s.posledno && otVodachKluch(s.posledno)?.obem ? s.posledno : undefined;
  return { tema: s.tema ?? null, ...(vodach ? { vodach } : {}) };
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

async function zapishi(zapis: ChatZapis, r: Rezultat | null, tekst: string, polucheno: Date, starUidzhet: boolean): Promise<void> {
  const sb = createServiceClient();
  const z = sPomnenOtkaz(zapis);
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
  // Слоените ключове не бива да стигнат до въпросите за отказа: там отива само `r`.
  const pokazano = zapis.v === 2 && r ? pokazanoZa(zapis, r, razgovor, polucheno) : null;
  const vDnevnika = pokazano ?? r;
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
        namerenie: vDnevnika?.namerenie ?? null,
        tochki: vDnevnika?.tochki ?? 0,
        ...(pokazano && r ? patVDnevnika(pokazano, r) : {}),
        ...(z.kam ? { kam: z.kam } : {}),
        ...(z.sabitie ? { sabitie: z.sabitie } : {}),
      } as Record<string, unknown>,
      created_at: sega,
    },
  ];
  if (vDnevnika) {
    redove.push({
      conversation_id: razgovor.id,
      role: "assistant",
      // каквото човекът е видял: за стария прозорец текстът може да е друг
      content: pokazano?.tekst ?? tekst,
      model: MODEL_GOTOVI,
      latency_ms: 0,
      metadata: { namerenie: vDnevnika.namerenie },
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

  const sast = vDnevnika?.sastoyanie ?? zapis.sastoyanie;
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
        ...(sast
          ? {
              meta: {
                ...(razgovor.meta ?? {}),
                bransh: sast.bransh,
                posledno: otkaz ? KLUCH_OTKAZ : sast.posledno,
                ...(zapis.v === 2 ? temaIVodach(sast, otkaz) : {}),
              },
            }
          : {}),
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
