import { NextResponse } from "next/server";
import { bookTombola } from "@/lib/team/tombola-konsultacia";

export const dynamic = "force-dynamic";

/** Записване на безплатната консултация от томболата (29.11.2026). */
export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "Невалидна заявка.", code: "invalid" }, { status: 400 });
  }
  // Спам-капан: ботовете пълнят скритото поле; на тях им казваме „готово“ и не пишем нищо.
  if (String(body.website ?? "").trim()) return NextResponse.json({ ok: true, when: "" });
  const r = await bookTombola({
    slot: String(body.slot ?? ""),
    name: String(body.name ?? ""),
    email: String(body.email ?? ""),
    phone: String(body.phone ?? ""),
  });
  return NextResponse.json(r, { status: r.ok ? 200 : 400 });
}
