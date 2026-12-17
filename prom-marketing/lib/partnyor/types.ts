/** Редовете на партньорските таблици (без токена — той не пътува към браузъра). */

export interface PartnerRow {
  id: string;
  slug: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  city: string | null;
  enabled: boolean;
  notes: string | null;
  views: number;
  last_seen_at: string | null;
  vitrina_views: number;
  vitrina_last_viewed_at: string | null;
  created_at: string;
}

export interface PartnerLead {
  id: string;
  company: string;
  person: string | null;
  phone: string | null;
  email: string | null;
  city: string | null;
  industry: string | null;
  need: string | null;
  status: string;
  next_step_at: string | null;
  deal_value_eur: number | null;
  created_at: string;
  updated_at: string;
}

export interface PartnerActivity {
  id: string;
  lead_id: string | null;
  kind: string;
  outcome: string | null;
  body: string | null;
  meta: Record<string, unknown> | null;
  created_at: string;
}

export interface PartnerShowcase {
  id: string;
  lead_id: string | null;
  code: string;
  title: string;
  video_ids: string[];
  views: number;
  last_viewed_at: string | null;
  created_at: string;
}

export interface PartnerMessage {
  id: string;
  from_owner: boolean;
  body: string;
  created_at: string;
  read_at: string | null;
}

/** Само това от партньора отива в браузъра (без notes, id, email, броячи на входа). */
export type PartnerPublic = Pick<PartnerRow, "full_name" | "slug" | "vitrina_views" | "vitrina_last_viewed_at">;

/** Поръчка за демо, както я вижда партньорът в портала (17.12.2026). */
export interface PartnerDemo {
  id: string;
  lead_id: string;
  vid: "novo" | "popravka";
  status: "nova" | "v_rabota" | "gotovo" | "problem" | "otkazana";
  zadanie: string;
  belezhka: string | null;
  saobshtenie_klient: string | null;
  tema: string | null;
  vzeta_at: string | null;
  created_at: string;
  /** личният линк за клиента (с ?k= на витрината), когато е готово */
  url: string | null;
}

export interface PartnerPortalData {
  partner: PartnerPublic;
  leads: PartnerLead[];
  activities: PartnerActivity[];
  showcases: PartnerShowcase[];
  messages: PartnerMessage[];
  demo: PartnerDemo[];
}
