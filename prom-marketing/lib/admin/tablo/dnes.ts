import { broiNetarseniMeta } from "@/lib/leads/netarseni";
import { broi, chasSofia, dataKratka, denNomer, denSofia, evro, preDni } from "@/lib/viz/format";
import { doshalSam, imeNaEtap } from "./izvori";
import { DAY_MS, duma, imeNa, predi } from "./obshto";
import type { KontaktRed, SreshtaRed } from "./tipove";

export type RedDnes = { id: string; ime: string; pod: string; kogato: string; href: string; vraga?: string | null };

/** „днес 14:00“, „утре 10:30“, „преди 9 дни“, „28 дек 11:00“ по часа в София. */
export function kogaSofia(iso: string, sega: Date): string {
  const d = predi(iso, sega);
  if (d === null) return "";
  if (d > 1) return preDni(d);
  const chas = chasSofia(iso);
  if (d >= -1) return `${preDni(d)} ${chas}`;
  return `${dataKratka(iso)} ${chas}`;
}

const nizhe = (s: string | null | undefined) => (s ?? "").trim().toLowerCase();

/** Днешният ден: срещите, кого чакаме да чуем и просрочените. */
export function smetniDnes({ sega, kontakti, sreshti }: { sega: Date; kontakti: KontaktRed[]; sreshti: SreshtaRed[] }) {
  const nowMs = sega.getTime();
  const nowIso = sega.toISOString();
  const active = kontakti.filter((c) => c.stage !== "lost");
  const heardSinceDue = (c: KontaktRed) => !!c.last_heard_from_at && !!c.next_followup_at && c.last_heard_from_at >= c.next_followup_at;

  // Границите „днес“ и „утре“ на старите броячи: полунощ по часа на сървъра. Не се пипат.
  const today = new Date(sega);
  today.setHours(0, 0, 0, 0);
  const startTomorrow = new Date(today.getTime() + DAY_MS);
  const tomorrowEnd = new Date(today.getTime() + 2 * DAY_MS);

  const prosrocheni = active
    .filter((c) => !!c.next_followup_at && c.next_followup_at < new Date(nowMs - DAY_MS).toISOString() && !heardSinceDue(c))
    .sort((a, b) => (a.next_followup_at! > b.next_followup_at! ? 1 : -1));
  const zaChuvane = active.filter((c) => c.next_followup_at && new Date(c.next_followup_at) < startTomorrow && !heardSinceDue(c));

  const sreshtiDnesUtre = sreshti
    .filter((b) => b.status !== "cancelled" && b.scheduled_at >= nowIso && new Date(b.scheduled_at) < tomorrowEnd)
    .sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at));
  const obazhdaniyaDnesUtre = active
    .filter((c) => {
      if (!c.next_followup_at) return false;
      const t = new Date(c.next_followup_at).getTime();
      return t >= today.getTime() && t < tomorrowEnd.getTime();
    })
    .sort((a, b) => (a.next_followup_at! > b.next_followup_at! ? 1 : -1));

  const poImeil = new Map(kontakti.filter((c) => c.email).map((c) => [nizhe(c.email), c.id]));
  const kartonNa = (b: SreshtaRed) => {
    const id = poImeil.get(nizhe(b.attendee_email));
    return id ? `/admin/clients/${id}` : "/admin/bookings";
  };

  // Денят на оста: всички неотменени срещи за днес по София, и вече минали.
  const den = denSofia(sega);
  const nyama = new Set(["cancelled", "rejected"]);
  const dnes = sreshti
    .filter((b) => !nyama.has(b.status) && denSofia(b.scheduled_at) === den)
    .sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at))
    .map((b) => ({
      id: b.id, chas: chasSofia(b.scheduled_at), ime: b.attendee_name?.trim() || b.attendee_email, neDoshal: b.status === "no_show",
      firma: b.status === "no_show" ? "не се яви" : b.business?.trim() || undefined,
      minuti: 60, href: kartonNa(b), vraga: b.meeting_url, minutiDo: Math.round((Date.parse(b.scheduled_at) - nowMs) / 60_000),
    }));

  const redKontakt = (c: KontaktRed): RedDnes => ({
    id: c.id, ime: imeNa(c), pod: c.company?.trim() || imeNaEtap(c.stage), kogato: kogaSofia(c.next_followup_at!, sega), href: `/admin/clients/${c.id}`,
  });
  return {
    sega: chasSofia(sega),
    dnes,
    zaChuvane: zaChuvane.length,
    /** преди колко дни е бил уговореният ден на всеки чакащ (0 = днес) */
    zaChuvaneDni: zaChuvane.map((c) => Math.max(0, predi(c.next_followup_at, sega) ?? 0)).sort((a, b) => b - a),
    prosrocheni: prosrocheni.length,
    prosrocheniSpisak: prosrocheni.slice(0, 5).map((c) => ({ ...redKontakt(c), pod: [imeNaEtap(c.stage), c.company?.trim()].filter(Boolean).join(", ") })),
    angazhimenti: sreshtiDnesUtre.length + obazhdaniyaDnesUtre.length,
    sreshtiSpisak: sreshtiDnesUtre.map((b): RedDnes => ({
      id: b.id, ime: b.attendee_name, pod: b.business ?? b.attendee_email, kogato: kogaSofia(b.scheduled_at, sega), href: kartonNa(b), vraga: b.meeting_url,
    })),
    obazhdaniyaSpisak: obazhdaniyaDnesUtre.slice(0, 40).map(redKontakt),
    obazhdaniyaBroi: obazhdaniyaDnesUtre.length,
    netarseniMeta: broiNetarseniMeta(kontakti, sega),
  };
}
export type Dnes = ReturnType<typeof smetniDnes>;

/** Срещите без тези, на които човекът не е дошъл: те стоят на оста, но не текат и не следват. */
export const zhiviteDnes = (d: Pick<Dnes, "dnes">): Dnes["dnes"] => d.dnes.filter((s) => !s.neDoshal);
export const nikoyNeDoyde = (n: number): string => duma(n, "Човекът не дойде на срещата за днес", "Никой не дойде на срещите за днес");

/** Едно изречение за деня: какво следва и колко чакат. */
export function izvodZaDenya(d: Dnes): string {
  const dnes = zhiviteDnes(d);
  const sledva = dnes.find((s) => s.minutiDo >= 0);
  const vTechenie = dnes.find((s) => s.minutiDo < 0 && s.minutiDo > -s.minuti);
  if (vTechenie) return `Сега си в среща: ${vTechenie.ime}`;
  if (!sledva) return dnes.length ? "Срещите за днес минаха" : d.dnes.length ? nikoyNeDoyde(d.dnes.length) : "Днес няма срещи";
  const m = sledva.minutiDo;
  if (m < 60) return m < 1 ? `Срещата с ${sledva.ime} започва` : `Следва ${sledva.ime} след ${broi(m, "минута", "минути")}`;
  return `Следва ${sledva.ime} в ${sledva.chas}`;
}

export type PurvoRed = {
  kluch: string; broi: number; ime: string; pod: string; href: string; buton: string;
  losho?: boolean; /** дните на точките под реда */ dni?: number[];
};

/**
 * „Първо направи“: най-спешното отгоре, само където има какво. До 7 реда.
 * Числата са готови от другите части; липсва ли част, редът ѝ просто го няма.
 */
export function narediPurvo(v: {
  dnes: Dnes | null; moiNovi: number | null; rachnaProverka: number | null;
  neplateni: { broi: number; suma: number } | null;
  proekti: { zakasneli: number; aktivni: number } | null;
  /** предстоящите до 7 дни; миналите са отделно */
  padezhi: { broi: number; suma: number; parvi: { ime: string; data: string } | null; minali: { broi: number; suma: number } } | null;
  chakatOtgovor: { oferti: number; prezentacii: number } | null;
}): PurvoRed[] {
  const r: (PurvoRed | null)[] = [];
  if (v.dnes) {
    const nai = v.dnes.zaChuvaneDni[0] ?? 0;
    r.push({
      kluch: "chuvane", broi: v.dnes.zaChuvane, ime: duma(v.dnes.zaChuvane, "човек чака обаждане", "души чакат обаждане"),
      pod: nai > 1 ? `най-старото е от ${broi(nai, "ден", "дни")}` : nai === 1 ? "най-старото е от вчера" : "всички са за днес",
      href: "/admin/follow-up", buton: "Обади се", losho: nai > 0, dni: v.dnes.zaChuvaneDni,
    });
    r.push({ kluch: "meta", broi: v.dnes.netarseniMeta, ime: duma(v.dnes.netarseniMeta, "нетърсен лийд от Meta", "нетърсени лийда от Meta"), pod: "без обаждане, за 30 дни", href: "/admin/leads", buton: "Виж", losho: true });
  }
  if (v.moiNovi !== null) r.push({ kluch: "novi", broi: v.moiNovi, ime: duma(v.moiNovi, "нов лийд за теб", "нови лийда за теб"), pod: "твоята половина, за 7 дни", href: "/admin/moi-novi", buton: "Отвори" });
  if (v.neplateni) r.push({ kluch: "fakturi", broi: v.neplateni.broi, ime: duma(v.neplateni.broi, "неплатена фактура", "неплатени фактури"), pod: `остава да влязат ${evro(v.neplateni.suma)}`, href: "/admin/invoices", buton: "Виж" });
  if (v.proekti) r.push({ kluch: "proekti", broi: v.proekti.zakasneli, ime: duma(v.proekti.zakasneli, "проект със срок до днес", "проекта със срок до днес"), pod: `от ${broi(v.proekti.aktivni, "активен", "активни")}`, href: "/admin/projects", buton: "Отвори", losho: true });
  if (v.padezhi) {
    const m = v.padezhi.minali;
    r.push({ kluch: "minali-padezhi", broi: m.broi, ime: duma(m.broi, "плащане с минал падеж", "плащания с минал падеж"), pod: `${evro(m.suma)}, провери ${duma(m.broi, "дали е платено", "дали са платени")}`, href: "/admin/pari", buton: "Провери", losho: true });
    r.push({ kluch: "padezhi", broi: v.padezhi.broi, ime: duma(v.padezhi.broi, "плащане до 7 дни", "плащания до 7 дни"), pod: [evro(v.padezhi.suma), v.padezhi.parvi ? `първо ${v.padezhi.parvi.ime} на ${dataKratka(v.padezhi.parvi.data)}` : null].filter(Boolean).join(", "), href: "/admin/pari", buton: "Виж" });
  }
  if (v.rachnaProverka !== null) r.push({ kluch: "proverka", broi: v.rachnaProverka, ime: duma(v.rachnaProverka, "запис за ръчна проверка", "записа за ръчна проверка"), pod: "за твое решение", href: "/admin/manual-review", buton: "Провери" });
  if (v.chakatOtgovor) {
    r.push({ kluch: "oferti", broi: v.chakatOtgovor.oferti, ime: duma(v.chakatOtgovor.oferti, "човек с изпратена оферта", "души с изпратена оферта"), pod: "още без решение", href: "/admin/follow-up", buton: "Виж" });
    r.push({ kluch: "prezentacii", broi: v.chakatOtgovor.prezentacii, ime: duma(v.chakatOtgovor.prezentacii, "човек с презентация", "души с презентация"), pod: "още без отговор", href: "/admin/follow-up", buton: "Виж" });
  }
  return r.filter((x): x is PurvoRed => !!x && x.broi > 0).slice(0, 7);
}

/** Преди колко дни е дошъл последният лийд (София), без личните контакти; няма ли лийдове → null. */
export function posledenLiid(kontakti: KontaktRed[], sega: Date): number | null {
  const dnes = denNomer(sega)!;
  let nai = -Infinity;
  for (const c of kontakti) if (doshalSam(c.source)) nai = Math.max(nai, denNomer(c.created_at) ?? -Infinity);
  return Number.isFinite(nai) ? Math.max(0, dnes - nai) : null;
}
