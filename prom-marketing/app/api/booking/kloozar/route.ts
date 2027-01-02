import { NextResponse } from "next/server";
import { z } from "zod";
import { fbcOtAdres } from "@/lib/team/kampania-rules";
import { bookWithCloser, publicCloserSlots } from "@/lib/team/public-booking";
import { vOtZapisa } from "@/lib/team/public-booking-rules";
import { notifyOfferApplication } from "@/lib/uebinar/notifier-offer";

export const dynamic = "force-dynamic";

/**
 * GET  /api/booking/kloozar — свободните часове на клоузърите извън Cal.com (по графика им в CRM-а).
 * POST /api/booking/kloozar — човекът си записва час при тях от /booking.
 *
 * Публичен като самия Cal.com: часовете са това, което вижда всеки посетител.
 * Без имена на клиенти, без фамилии — само първото име на консултанта и часовете.
 */
export async function GET() {
  try {
    const closers = await publicCloserSlots();
    return NextResponse.json({ ok: true, closers }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[booking/kloozar] slots:", e instanceof Error ? e.message : e);
    return NextResponse.json({ ok: false, closers: [] }, { status: 200 });
  }
}

const schema = z.object({
  closer_id: z.string().uuid(),
  slot: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:00$/),
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  phone: z
    .string()
    .trim()
    .min(6)
    .max(40)
    .refine((v) => v.replace(/\D/g, "").length >= 8, "phone"),
  business: z.string().trim().max(200).optional().nullable(),
  note: z.string().trim().max(1000).optional().nullable(),
  /** капан за ботове — човек не го вижда и не го попълва */
  website: z.string().max(0).optional().nullable(),
  // Рекламният адрес е дълъг: utm на кирилица (6 знака на буква) + fbclid лесно минават 500 знака,
  // а отказ тук значи, че човекът не може да се запише (/kampania, 01.01.2027).
  source_url: z.string().max(4000).optional().nullable(),
  /** ключът на писмото (`?v=`); ако липсва, се взима от source_url */
  v: z.string().max(200).optional().nullable(),
});

function otRazgovor(sourceUrl: string | null | undefined): boolean {
  try {
    return new URL(sourceUrl ?? "").pathname.replace(/\/+$/, "").endsWith("/razgovor");
  } catch {
    return false;
  }
}

function cookie(header: string | null, name: string): string | null {
  const m = (header ?? "").match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  return m ? decodeURIComponent(m[1]) : null;
}

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    const msg =
      field === "email"
        ? "Провери имейла."
        : field === "phone"
          ? "Провери телефона. Трябват поне 8 цифри."
          : field === "name"
            ? "Напиши името си."
            : "Провери полетата.";
    return NextResponse.json({ ok: false, error: msg }, { status: 400 });
  }
  const d = parsed.data;
  const ck = request.headers.get("cookie");
  try {
    const r = await bookWithCloser({
      closerId: d.closer_id,
      slot: d.slot,
      name: d.name,
      email: d.email,
      phone: d.phone,
      business: d.business ?? null,
      note: d.note ?? null,
      sourceUrl: d.source_url ?? null,
      v: vOtZapisa(d.v, d.source_url),
      fbp: cookie(ck, "_fbp"),
      // Вграденият календар е в чужда страница: бисквитката липсва, кликът идва като fbclid в адреса.
      fbc: cookie(ck, "_fbc") ?? fbcOtAdres(d.source_url, Date.now()),
      ip: (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || null,
      userAgent: request.headers.get("user-agent"),
    });
    if (!r.ok) return NextResponse.json(r, { status: r.code === "taken" ? 409 : r.code === "invalid" ? 400 : 500 });
    // Записан разговор от уебинара (/na-zhivo/razgovor) → кандидатура за офертата в Notifier.
    // /booking (бизнес календарът) минава през същия route, но не се брои.
    if (otRazgovor(d.source_url)) await notifyOfferApplication({ name: d.name, phone: d.phone, email: d.email });
    return NextResponse.json(r);
  } catch (e) {
    console.error("[booking/kloozar] book:", e instanceof Error ? e.message : e);
    return NextResponse.json({ ok: false, error: "Записът не мина. Опитай пак или звънни." }, { status: 500 });
  }
}
