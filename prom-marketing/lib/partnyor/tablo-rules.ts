/**
 * „🤝 Партньори · други канали“ на таблото /admin (20.12.2026, Ивайло: „Виждам ли на моето
 * табло резултата на всички работници? … други хора продават по други канали“).
 *
 * Чистото смятане: по ред на партньор, числата за последните 7 дни и общо. Броим само
 * това, което таблиците реално пазят:
 *  - фирми          → partner_leads (по created_at); „сама“ = вписани от партньора, не от AI задачата;
 *  - обаждания      → partner_activities kind call / no_answer (бутоните след обаждане);
 *  - срещи и демо   → partner_activities kind meeting_request / demo_request;
 *  - поръчки демо   → partner_demo_zayavki (по created_at) и колко от тях са готови;
 *  - проформа/Stripe→ partner_activities kind payment_request (outcome proforma | stripe);
 *  - спечелени      → partner_leads status won (само общо: датата на спечелването не се пази);
 *  - клиентски гледания → partner_activities note с outcome showcase_view;
 *  - страничката    → partners.vitrina_views (само общо, броячът няма дати).
 * Непрочетените са съобщенията от партньора към Ивайло без read_at.
 *
 * ⛔ Изолация: ползва се само от сървърния компонент в app/admin/(protected)/partnyori/.
 * Нищо оттук не отива към /ekip, към екипа или към клиентски компонент.
 */
import { GLEDANE_OUTCOME } from "./rules";

export interface TabloPartnyorVhod {
  partnyori: Array<{ id: string; full_name: string; city: string | null; enabled: boolean; vitrina_views: number | null; last_seen_at: string | null }>;
  firmi: Array<{ partner_id: string; source: string | null; status: string; created_at: string }>;
  aktivnosti: Array<{ partner_id: string; kind: string; outcome: string | null; created_at: string }>;
  demo: Array<{ partner_id: string; status: string; created_at: string }>;
  neprocheteni: Array<{ partner_id: string }>;
}

export interface TabloPartnyorChisla {
  firmi: number;
  firmiSama: number;
  obazhdania: number;
  interes: number;
  sreshti: number;
  demoPoruchki: number;
  plashtania: number;
  gledania: number;
}

export interface TabloPartnyorRed {
  id: string;
  ime: string;
  grad: string | null;
  sedmica: TabloPartnyorChisla;
  obshto: TabloPartnyorChisla;
  demoGotovi: number;
  specheleni: number;
  neprocheteni: number;
  stranichka: number;
  posledenVhod: string | null;
}

/** Начало на прозореца „последните 7 дни“ = now − 7 × 24 ч (като `sevenAgo` на /admin). Таблицата на екипа идва от
 * loadDashboard("7d"), която реже по календарни дни (София) — двете могат да се разминат с няколко часа. */
export function sedemDniNazad(now: Date): number {
  return now.getTime() - 7 * 24 * 60 * 60 * 1000;
}

function chisla(
  firmi: TabloPartnyorVhod["firmi"],
  akt: TabloPartnyorVhod["aktivnosti"],
  demo: TabloPartnyorVhod["demo"],
): TabloPartnyorChisla {
  return {
    firmi: firmi.length,
    firmiSama: firmi.filter((f) => f.source !== "ai").length,
    obazhdania: akt.filter((a) => a.kind === "call" || a.kind === "no_answer").length,
    interes: akt.filter((a) => a.outcome === "interested").length,
    sreshti: akt.filter((a) => a.kind === "meeting_request" || a.kind === "demo_request").length,
    demoPoruchki: demo.length,
    plashtania: akt.filter((a) => a.kind === "payment_request").length,
    gledania: akt.filter((a) => a.kind === "note" && a.outcome === GLEDANE_OUTCOME).length,
  };
}

/** Редовете на секцията: само включените партньори, по реда, в който идват (най-старият пръв). */
export function tabloPartnyori(v: TabloPartnyorVhod, now: Date = new Date()): TabloPartnyorRed[] {
  const ot = sedemDniNazad(now);
  const doMs = now.getTime();
  const vSedmica = (iso: string) => {
    const t = Date.parse(iso);
    return Number.isFinite(t) && t >= ot && t <= doMs;
  };
  return v.partnyori
    .filter((p) => p.enabled)
    .map((p) => {
      const firmi = v.firmi.filter((f) => f.partner_id === p.id);
      const akt = v.aktivnosti.filter((a) => a.partner_id === p.id);
      const demo = v.demo.filter((d) => d.partner_id === p.id);
      return {
        id: p.id,
        ime: p.full_name,
        grad: p.city,
        sedmica: chisla(firmi.filter((f) => vSedmica(f.created_at)), akt.filter((a) => vSedmica(a.created_at)), demo.filter((d) => vSedmica(d.created_at))),
        obshto: chisla(firmi, akt, demo),
        demoGotovi: demo.filter((d) => d.status === "gotovo").length,
        specheleni: firmi.filter((f) => f.status === "won").length,
        neprocheteni: v.neprocheteni.filter((m) => m.partner_id === p.id).length,
        stranichka: p.vitrina_views ?? 0,
        posledenVhod: p.last_seen_at,
      };
    });
}
