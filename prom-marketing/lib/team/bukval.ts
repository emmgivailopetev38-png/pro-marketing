import "server-only";
import { allRows } from "@/lib/supabase/all-rows";
import type { createServiceClient } from "@/lib/supabase/service";
import { bukvalNaLiidove, kluchoveNaChovek, type BukvalInfo } from "./bukval-rules";
import { bukerNaSreshta, type Buker, type ChlenZaBuker } from "./sreshti-filtar-rules";

/**
 * Четенето за „👤 Букна“ на ниво лийд (18.12.2026, Сезер — правилата са в bukval-rules.ts).
 * Чете ВСИЧКИ срещи от началото (и отменените, и преместените — историята), но само
 * полетата, които казват кой е записал срещата (booked_by и подписа в бележката) —
 * за да се знае коя е първата среща на човека и кой я е записал.
 */

type Sb = ReturnType<typeof createServiceClient>;

export interface BukvalIndex {
  /** букналият лийда и коя поред е срещата; null — срещата не е прочетена */
  zaSreshta(bookingId: string): BukvalInfo | null;
  /** букналият лийда по човека (картона) — по имейл или телефон */
  zaChovek(email: string | null | undefined, phone: string | null | undefined): Buker | null;
}

type Red = {
  id: string;
  attendee_email: string | null;
  attendee_phone: string | null;
  scheduled_at: string;
  cal_booking_id: string | null;
  booked_by: unknown;
  notes: string | null;
  source: string | null;
  moved_to: unknown;
};

export const PRAZEN_BUKVAL: BukvalIndex = { zaSreshta: () => null, zaChovek: () => null };

export async function loadBukval(sb: Sb, members: readonly ChlenZaBuker[]): Promise<BukvalIndex> {
  const { rows, error } = await allRows<Red>((from, to) =>
    sb
      .from("bookings")
      .select("id, attendee_email, attendee_phone, scheduled_at, cal_booking_id, booked_by:raw_payload->booked_by, notes:raw_payload->>notes, source:raw_payload->>source, moved_to:raw_payload->moved_to")
      .order("scheduled_at", { ascending: true })
      .order("id", { ascending: true })
      .range(from, to)
  );
  if (error) {
    console.error("[bukval] срещите:", error);
    return PRAZEN_BUKVAL;
  }
  const sreshti = rows.map((r) => ({
    id: r.id,
    at: r.scheduled_at,
    email: r.attendee_email,
    phone: r.attendee_phone,
    buker: bukerNaSreshta({ booked_by: r.booked_by ?? undefined, notes: r.notes ?? undefined, source: r.source ?? undefined }, r.cal_booking_id, members),
    moved: !!r.moved_to,
  }));
  const info = bukvalNaLiidove(sreshti);
  const poKluch = new Map<string, Buker | null>();
  for (const s of sreshti) {
    const liid = info.get(s.id)?.liid ?? null;
    for (const k of kluchoveNaChovek(s.email, s.phone)) if (!poKluch.has(k) || (liid && !poKluch.get(k))) poKluch.set(k, liid);
  }
  return {
    zaSreshta: (id) => info.get(id) ?? null,
    zaChovek(email, phone) {
      for (const k of kluchoveNaChovek(email, phone)) {
        const b = poKluch.get(k);
        if (b) return b;
      }
      return null;
    },
  };
}
