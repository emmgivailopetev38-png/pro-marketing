/** Събитията „записана“ и „преместена“ среща — един вид отвсякъде (Cal, синхрон, глас, екип). */
import { fmtSofia } from "@/lib/team/time";
import { klyuchSreshta, klyuchoveSreshta } from "./rules";
import type { NovoSabitie, PulsVazhnost } from "./types";

interface Koi {
  ime: string;
  email?: string | null;
  phone?: string | null;
  iso: string;
  url?: string | null;
  izvor?: string;
  vazhnost?: PulsVazhnost;
}

const tel = (p?: string | null) => (p?.trim() ? `📞 ${p.trim()}` : null);

export function sreshtaZapisana(a: Koi & { biznes?: string | null; otkade: string }): NovoSabitie {
  return {
    tema: "sreshta",
    vazhnost: a.vazhnost ?? "vazhno",
    zaglavie: `📅 Записана среща: ${a.ime.slice(0, 80)} · ${fmtSofia(a.iso)}`,
    tekst: [a.otkade, tel(a.phone), a.biznes?.trim() ? `🧭 ${a.biznes.trim().slice(0, 600)}` : null].filter(Boolean).join("\n"),
    url: a.url ?? "/ekip/kalendar",
    izvor: a.izvor ?? "crm",
    dedupe_key: klyuchSreshta("zapisana", { email: a.email, phone: a.phone, name: a.ime, iso: a.iso }),
    danni: { klyuchove: klyuchoveSreshta("zapisana", { email: a.email, phone: a.phone, name: a.ime, iso: a.iso }) },
  };
}

export function sreshtaPremestena(a: Koi & { otIso?: string | null; koy: string }): NovoSabitie {
  return {
    tema: "sreshta",
    vazhnost: a.vazhnost ?? "normalno",
    zaglavie: `🕐 Преместена среща: ${a.ime.slice(0, 80)} · ${fmtSofia(a.iso)}`,
    tekst: [a.otIso ? `Беше ${fmtSofia(a.otIso)}` : null, a.koy, tel(a.phone)].filter(Boolean).join("\n"),
    url: a.url ?? "/ekip/kalendar",
    izvor: a.izvor ?? "crm",
    dedupe_key: klyuchSreshta("premestena", { email: a.email, phone: a.phone, name: a.ime, iso: a.iso }),
    danni: { klyuchove: klyuchoveSreshta("premestena", { email: a.email, phone: a.phone, name: a.ime, iso: a.iso }) },
  };
}
