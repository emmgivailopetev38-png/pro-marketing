/**
 * Таблото /admin: суровите редове, точно както идват от заявките в zaredi.ts, и помощното
 * за предпазените блокове. Чисти типове, без база: моделът и тестовете се хранят от тях.
 */
import type { ContactRow } from "@/lib/contacts/types";
import type { PariOverview } from "@/lib/crm/pari-data";
import type { Dashboard } from "@/lib/team/dashboard-types";

export type KontaktRed = Pick<
  ContactRow,
  | "id" | "full_name" | "email" | "company" | "stage" | "source" | "deal_value_eur"
  | "next_followup_at" | "followup_status" | "last_heard_from_at" | "created_at" | "updated_at"
>;
export type AktivnostRed = { activity_type: string; occurred_at: string; contact_id: string };
export type SreshtaRed = {
  id: string;
  status: string;
  scheduled_at: string;
  attendee_name: string;
  attendee_email: string;
  business: string | null;
  meeting_url: string | null;
};
export type FakturaRed = {
  id: string;
  status: string;
  amount_gross: number | null;
  due_date: string | null;
  issue_date: string | null;
  contact_id: string | null;
  invoice_type: string;
  service_type: string | null;
  currency: string;
};
export type PlashtaneRed = { invoice_id: string | null; amount: number | null; paid_at: string | null; created_at: string; match_status: string };
export type RazhodRed = { amount_gross: number | null; status: string; expense_date: string | null; created_at: string | null };
export type MetaRed = { report_date: string; spend: number | null; leads: number | null; cpl: number | null; currency: string; raw?: Record<string, unknown> | null };
export type GpsRed = { status: string; monthly_fee: number | null; currency: string };
export type AbonamentRed = { active: boolean | null; amount: number | null; currency: string; billing_period: string | null };
export type OfertaRed = { status: string; amount_gross: number | null; valid_until: string | null };
/** Без име лентата се казва по сумата си, а без начало тръгва от днес. */
export type ProektRed = {
  status: string;
  due_date: string | null;
  amount_gross: number | null;
  title?: string | null;
  started_at?: string | null;
};

export interface VhodTablo {
  /** моментът на зареждането: всички граници се смятат от него */
  sega: Date;
  kontakti: KontaktRed[];
  aktivnosti: AktivnostRed[];
  sreshti: SreshtaRed[];
  fakturi: FakturaRed[];
  rachnaProverka: { id: string }[];
  plashtaniya: PlashtaneRed[];
  razhodi: RazhodRed[];
  meta: MetaRed[];
  gps: GpsRed[];
  abonamenti: AbonamentRed[];
  oferti: OfertaRed[];
  proekti: ProektRed[];
  /** null = „Пари“ не се зареди */
  pari: PariOverview | null;
  /** „Моите нови“ за 7 дни; null = не се заредиха */
  moiNovi: number | null;
  /** null = таблото на екипа не се зареди */
  ekip: Dashboard | null;
  /** имената на провалените заявки (от logGreshki); разчитащите на тях части не показват нули */
  greshki: string[];
}
