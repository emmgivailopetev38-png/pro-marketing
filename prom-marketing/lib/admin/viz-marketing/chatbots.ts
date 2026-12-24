/** Разговорите на ботовете → поток разговор → контакт → среща и кога пишат (ден × час, по София). */
import type { LentaEtap } from "@/components/admin/viz/RekaLenta";
import { broi, chasSofia, chislo, denSofia, dyal, procent } from "@/lib/viz/format";

export type Razgovor = {
  status: string;
  started_at: string | null;
  contact_id: string | null;
  visitor_email: string | null;
  visitor_phone: string | null;
};

export type Sreshta = {
  attendee_email: string | null;
  attendee_phone: string | null;
  created_at: string | null;
  status: string | null;
};

export type ChatPotok = { zaglavie: string; pod: string; prazno: string | null; etapi: LentaEtap[]; redove: (string | number)[][] };

const imeil = (v: string | null) => (v ?? "").trim().toLowerCase();
/* 0888 000 000 и +359888000000 са един и същ номер: сравняват се последните 9 цифри */
const tel = (v: string | null) => {
  const c = (v ?? "").replace(/\D/g, "");
  return c.length >= 9 ? c.slice(-9) : "";
};
const imaKontakt = (r: Razgovor) => Boolean(r.contact_id || imeil(r.visitor_email) || tel(r.visitor_phone));

/** Колко разговора имат среща (неотказана), записана след началото им, по същия имейл или телефон. */
export function sSreshta(razgovori: Razgovor[], sreshti: Sreshta[]): number {
  const posledna = new Map<string, number>();
  for (const s of sreshti) {
    if (s.status === "cancelled") continue;
    const koga = Date.parse(s.created_at ?? "");
    for (const k of [imeil(s.attendee_email), tel(s.attendee_phone)]) {
      if (k) posledna.set(k, Math.max(posledna.get(k) ?? -Infinity, Number.isNaN(koga) ? -Infinity : koga));
    }
  }
  return razgovori.filter((r) => {
    const nachalo = Date.parse(r.started_at ?? "");
    return [imeil(r.visitor_email), tel(r.visitor_phone)].some((k) => {
      const s = k ? posledna.get(k) : undefined;
      return s !== undefined && (Number.isNaN(nachalo) || s >= nachalo);
    });
  }).length;
}

/** `sreshti === null`: срещите не са прочетени; стъпката липсва, вместо да показва лъжлива нула. */
export function chatPotok(razgovori: Razgovor[], sreshti: Sreshta[] | null, limit = 200): ChatPotok {
  const n = razgovori.length;
  const kontakt = razgovori.filter(imaKontakt).length;
  const sreshta = sreshti ? sSreshta(razgovori, sreshti) : null;
  const vCrm = razgovori.filter((r) => r.contact_id).length;
  const klienti = razgovori.filter((r) => r.status === "converted").length;

  let zaglavie: string;
  if (!n) zaglavie = "Още няма разговори";
  else if (!kontakt) zaglavie = `Никой от ${broi(n, "разговор", "разговора")} не е оставил контакт`;
  else {
    zaglavie = `${chislo(kontakt)} от ${broi(n, "разговор", "разговора")} ${kontakt === 1 ? "остави" : "оставиха"} контакт`;
    if (sreshta !== null) zaglavie += sreshta ? `, след ${chislo(sreshta)} от тях има записана среща` : ", без записана среща след тях";
  }

  const etapi: LentaEtap[] = [
    { kluch: "razgovori", ime: n === 1 ? "разговор" : "разговора", broi: n, href: "/admin/chatbots", cvyat: "var(--viz-voda)" },
    { kluch: "kontakt", ime: "с контакт", broi: kontakt, pod: procent(dyal(kontakt, n), 0), cvyat: "var(--viz-voda)" },
  ];
  if (sreshta !== null) etapi.push({ kluch: "sreshta", ime: "със среща", broi: sreshta, pod: procent(dyal(sreshta, n), 0), href: "/admin/bookings", cvyat: "var(--viz-voda)" });

  return {
    zaglavie,
    prazno: n ? null : "Още няма разговори. Щом ботът получи първия, ще видиш докъде стига.",
    pod: !n ? "" : [
      n >= limit ? `Последните ${chislo(limit)} разговора` : "Всички разговори",
      `в CRM са ${chislo(vCrm)}, клиенти ${chislo(klienti)}`,
      sreshta !== null ? "срещата се разпознава по имейл или телефон" : "срещите не можаха да се прочетат",
    ].join(" · "),
    etapi,
    redove: etapi.map((e) => [e.kluch === "razgovori" ? "Разговори" : e.kluch === "kontakt" ? "С имейл, телефон или картон" : "Със записана среща", e.broi, e.pod ?? ""]),
  };
}

export const DNI_OT_SEDMICATA = ["пон", "вто", "сря", "чет", "пет", "съб", "нед"];
export const DNI_PALNI = ["понеделник", "вторник", "сряда", "четвъртък", "петък", "събота", "неделя"];

export type ChatChasove = {
  zaglavie: string;
  pod: string;
  prazno: string | null;
  redove: string[];
  kolony: string[];
  kolonyPalni: string[];
  stoinosti: number[][];
  tablica: (string | number)[][];
};

/** Ден от седмицата × двучасие, по началото на разговора в София. */
export function chatPoChasove(razgovori: Pick<Razgovor, "started_at">[]): ChatChasove {
  const stoinosti = DNI_OT_SEDMICATA.map(() => Array<number>(12).fill(0));
  let n = 0;
  for (const r of razgovori) {
    if (!r.started_at) continue;
    const den = denSofia(r.started_at);
    const chas = Number(chasSofia(r.started_at).slice(0, 2));
    if (!den || !Number.isFinite(chas)) continue;
    const d = (new Date(`${den}T12:00:00Z`).getUTCDay() + 6) % 7;
    stoinosti[d][Math.floor(chas / 2)]++;
    n++;
  }
  const kolony = Array.from({ length: 12 }, (_, i) => String(i * 2));
  const kolonyPalni = Array.from({ length: 12 }, (_, i) => `${i * 2}–${i * 2 + 2} ч`);
  const poChas = kolony.map((_, i) => stoinosti.reduce((s, red) => s + red[i], 0));
  const vrah = poChas.indexOf(Math.max(...poChas));
  const poDen = stoinosti.map((red) => red.reduce((s, x) => s + x, 0));
  const den = poDen.indexOf(Math.max(...poDen));

  const zaglavie = !n
    ? "Още няма разговори с отбелязан час"
    : n < 5
      ? `Само ${broi(n, "разговор", "разговора")}, рано е за ясен час`
      : `Най-много разговори започват между ${vrah * 2} и ${vrah * 2 + 2} ч: ${chislo(poChas[vrah])} от ${chislo(n)}`;

  return {
    zaglavie,
    prazno: n ? null : "Още няма разговори.",
    pod: n >= 5 ? `По часа на първото съобщение в София. Най-силен ден: ${DNI_PALNI[den]}.` : "По часа на първото съобщение в София.",
    redove: DNI_OT_SEDMICATA,
    kolony,
    kolonyPalni,
    stoinosti,
    tablica: kolonyPalni.map((k, i) => [k, ...stoinosti.map((red) => red[i])]).filter((red) => red.slice(1).some((v) => v !== 0)),
  };
}
