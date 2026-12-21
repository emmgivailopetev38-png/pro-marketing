/**
 * „Откъде идва числото“ (/ekip/spisak, 15.12.2026) — правилата. Чисти функции, без база.
 *
 * Ивайло: „всяко кътче на CRM системата да е проследимо: откъде, какво, защо“. Всяко число в
 * „Табло“, „Отчет EOD“, „Маркетинг“ и „Напредък“ води тук и тук се виждат ТОЧНО редовете зад
 * него. Затова редовете се вадят от dashKontekst — същите функции, с които buildDashboard
 * смята числата. Втора логика няма: бройката в списъка е бройката в плочката по построение
 * (spisak-rules.test.ts го доказва за всяка метрика).
 *
 * Метриките са в spisak-metriki.ts (имената и „Как се смята“), адресите — в spisak-href.ts.
 */
import { actedAt, callStats, ratePct, type NapredakActivity } from "./napredak-rules";
import { dashKontekst, klasa, vRabota, zatvaryane, type DashKontekst, type DashSreshtaVhod, type DashVhod, type Klasa } from "./dashboard-rules";
import type { DashChovek, DashPeriod, DashProizhod } from "./dashboard-types";
import { SPISAK_METRIKA, type SpisakFiltri, type SpisakMetrika } from "./spisak-metriki";

export type SpisakVid = "liid" | "obazhdane" | "sreshta" | "sdelka" | "oferta";

/** Един ред зад числото. */
export interface SpisakRed {
  /** уникален ключ в списъка */
  key: string;
  vid: SpisakVid;
  /** моментът, по който редът влиза в периода (ISO) */
  at: string;
  /** contacts.id — линкът към картона /ekip/liid/<id>; null = няма картон */
  kontaktId: string | null;
  /** името на човека (лийда); попълва се от зареждането, ако го няма */
  ime: string | null;
  /** кой: звънял / записал / води / чия е сделката */
  chovek: string | null;
  /** за срещите: кой я води */
  vodi?: string | null;
  /** за срещите: часът ѝ (ISO), ако „at“ е моментът на записването */
  chas?: string | null;
  izhod: string;
  proizhod: DashProizhod | null;
  /** сделката в €; null = гледащият не вижда парите или няма сума */
  suma?: number | null;
}

export interface SpisakGrupa {
  key: string;
  label: string;
  redove: SpisakRed[];
}

export interface Spisak {
  metrika: SpisakMetrika;
  label: string;
  kakSeSmyata: string;
  vid: "broi" | "procent";
  /** числото, както е в плочката: брой или процент 0–100 */
  value: number | null;
  /** за процентите: числителят и знаменателят */
  chislitel: number | null;
  znamenatel: number | null;
  grupi: SpisakGrupa[];
}

// ── Изходите с думи ─────────────────────────────────────────────────────────

const OBAZHDANE_IZHOD: Record<string, string> = {
  talked: "Говорихме",
  callback: "Ще звънне / звъни пак",
  will_call: "Ще звънне",
  meeting: "Записа среща",
  handoff: "Предаден на клоузър",
  sent_to_webinar: "Пратен на уебинара",
  confirmed_webinar: "Потвърди уебинара",
  declined_webinar: "Няма да дойде на уебинара",
  no_answer: "Не вдигна",
  voicemail: "Гласова поща",
  give_up: "Спираме да звъним",
  not_interested: "Не се интересува",
  wrong_number: "Грешен номер",
  dq: "DQ · не е за нас",
};

export function obazhdaneIzhod(a: NapredakActivity): string {
  if (a.activity_type === "meeting") return "Записах среща";
  if (a.metadata?.kind === "dnevnik") return "От дневника";
  const o = typeof a.metadata?.outcome === "string" ? a.metadata.outcome : "";
  if (!o) return "Без изход";
  if (a.metadata?.dq === true) return OBAZHDANE_IZHOD.dq;
  return OBAZHDANE_IZHOD[o] ?? (o.startsWith("answered") ? "Говорихме" : o.startsWith("callback") ? "Ще звънне / звъни пак" : o);
}

const SRESHTA_IZHOD: Record<Klasa, string> = {
  provedeni: "Дошъл",
  neDoshli: "Не дойде",
  otmeneni: "Отменена",
  bezIzhod: "Без изход · часът мина",
  predstoyat: "Предстои",
};

const IZHOD_TOCHNO: Record<string, string> = {
  zatvorena: "💰 Затворена",
  oferta: "📄 Оферта",
  pregovori: "🤝 В преговори",
  dq: "🚫 DQ на срещата",
  provedena: "✅ Проведена",
};

export function sreshtaIzhod(s: DashSreshtaVhod, nowMs: number): string {
  if (s.moved) return "Преместена (новият час е отделен ред)";
  return (s.izhod && IZHOD_TOCHNO[s.izhod]) || SRESHTA_IZHOD[klasa(s, nowMs)];
}

// ── Филтрите върху срещите и лийдовете ──────────────────────────────────────

/** ?zapisal= може да е и списък („sezer,ivailo“) — редът „Общо“ на сетърите е сборът само на техните. */
function zapisaliOt(v: string | null | undefined): Set<string> | null {
  const list = (v ?? "").split(",").map((x) => x.trim()).filter(Boolean);
  return list.length ? new Set(list) : null;
}

function sreshtaMinava(s: DashSreshtaVhod, f: SpisakFiltri, ctx: DashKontekst): boolean {
  const zapisali = zapisaliOt(f.zapisal);
  if (zapisali && !zapisali.has(s.buker.param)) return false;
  if (f.vodi && ctx.closerNa(s) !== f.vodi) return false;
  if (f.proizhod && s.proizhod !== f.proizhod) return false;
  if (f.produkt && (s.produkt ?? "drugo") !== f.produkt) return false;
  return true;
}

// ── Сглобяването ────────────────────────────────────────────────────────────

export interface SpisakOpcii {
  period: DashPeriod;
  now: Date;
  vizhdaPari: (c: DashChovek) => boolean;
}

/**
 * Редовете зад едно число. `f.kto` е „човекът“ от таблото (?kto=): обажданията — неговите,
 * срещите по час — записани или водени от него, сделките/офертите — неговите.
 * `zapisal` / `vodi` са редовете от EOD сетъри / клоузъри и „Идват ли“ по записал.
 */
export function spisakRedove(vhod: DashVhod, f: SpisakFiltri, o: SpisakOpcii): Spisak {
  const ctx = dashKontekst(vhod, { period: o.period, now: o.now, kto: f.kto ?? null });
  const { sega, nowMs, ktoKey } = ctx;
  const meta = SPISAK_METRIKA[f.m];
  const ime = (key: string | null | undefined): string | null => (key ? ctx.byKey.get(key)?.name ?? key : null);

  // Кой е звънял: обратната карта на splitByPerson.
  const chiyeObazhdane = new Map<NapredakActivity, string>();
  for (const [key, list] of ctx.split) for (const a of list) chiyeObazhdane.set(a, key);

  // ── Обажданията ── (човекът при сетърския ред е същият като ?kto=)
  const zapisali = zapisaliOt(f.zapisal);
  const chovekObazh = ktoKey ?? (zapisali?.size === 1 ? [...zapisali][0] : null);
  const obazhdania = (): NapredakActivity[] => ctx.aktZa(chovekObazh).filter((a) => vRabota(actedAt(a), sega));
  const redObazh = (a: NapredakActivity, i: number): SpisakRed => ({
    key: `o${i}:${a.contact_id}:${a.occurred_at}`,
    vid: "obazhdane",
    at: actedAt(a),
    kontaktId: a.contact_id.startsWith("prospect:") ? null : a.contact_id,
    ime: a.contact_id.startsWith("prospect:") ? "Студен контакт (без картон)" : null,
    chovek: ime(chiyeObazhdane.get(a)),
    izhod: obazhdaneIzhod(a),
    proizhod: null,
  });
  const obazhGrupa = (key: string, label: string, pred: (s: ReturnType<typeof callStats>, a: NapredakActivity) => boolean): SpisakGrupa => {
    const redove = obazhdania()
      .filter((a) => pred(callStats([a]), a))
      .map(redObazh);
    return { key, label, redove };
  };

  // ── Срещите ──
  const redSreshta = (s: DashSreshtaVhod, poZapisvane: boolean): SpisakRed => ({
    key: `s:${s.id}`,
    vid: "sreshta",
    at: poZapisvane ? s.createdAt : s.scheduledAt,
    chas: s.scheduledAt,
    kontaktId: s.kontaktId ?? null,
    ime: s.ime ?? null,
    chovek: s.buker.vid !== "chovek" && ctx.byKey.has(s.buker.param) ? ime(s.buker.param) : s.buker.ime,
    vodi: ime(ctx.closerNa(s)),
    izhod: sreshtaIzhod(s, nowMs),
    proizhod: s.proizhod,
  });
  /** По час в периода — като горния ред (kto → негова по час) и филтрите от таблиците. */
  const poChas = (list?: readonly DashSreshtaVhod[]): DashSreshtaVhod[] =>
    ctx.poChasZa(ktoKey, sega, list).filter((s) => sreshtaMinava(s, f, ctx));
  const poKlasa = (k: Klasa) => poChas().filter((s) => klasa(s, nowMs) === k);
  const sreshtiGrupa = (key: string, label: string, list: DashSreshtaVhod[], poZapisvane = false): SpisakGrupa => ({
    key,
    label,
    redove: list.map((s) => redSreshta(s, poZapisvane)),
  });

  // ── Сделки и оферти (чии: ?kto= или редът на клоузъра) ──
  const chovekPari = ktoKey ?? f.vodi ?? null;
  const sdelkiGrupa = (key = "sdelki", label = "Сделки"): SpisakGrupa => ({
    key,
    label,
    redove: ctx.sdelkiZa(chovekPari, sega).map((d, i) => {
      const c = ctx.byKey.get(d.personKey);
      return {
        key: `d${i}:${d.contactId}`,
        vid: "sdelka" as const,
        at: d.at,
        kontaktId: d.contactId,
        ime: null,
        chovek: ime(d.personKey),
        izhod: "💰 Спечелен",
        proizhod: null,
        suma: c && o.vizhdaPari(c) ? d.amount : null,
      };
    }),
  });
  const ofertiGrupa = (): SpisakGrupa => ({
    key: "oferti",
    label: "Оферти",
    redove: ctx.ofertiZa(chovekPari, sega).map((d, i) => ({
      key: `f${i}:${d.contactId}`,
      vid: "oferta" as const,
      at: d.at,
      kontaktId: d.contactId,
      ime: null,
      chovek: ime(d.personKey),
      izhod: "📄 Пратена оферта",
      proizhod: null,
    })),
  });

  const broi = (g: SpisakGrupa): Spisak => ({ metrika: f.m, label: meta.label, kakSeSmyata: meta.kak, vid: "broi", value: g.redove.length, chislitel: null, znamenatel: null, grupi: [g] });
  /** Процент: числителят е първата група; знаменателят = числителят + останалите групи. */
  const procent = (chisl: SpisakGrupa, ostanali: SpisakGrupa[], value?: (a: number, b: number) => number | null, otdelenZnam?: number): Spisak => {
    const a = chisl.redove.length;
    const b = otdelenZnam ?? a + ostanali.reduce((s, g) => s + g.redove.length, 0);
    return { metrika: f.m, label: meta.label, kakSeSmyata: meta.kak, vid: "procent", value: (value ?? ratePct)(a, b), chislitel: a, znamenatel: b, grupi: [chisl, ...ostanali] };
  };

  switch (f.m) {
    case "liidove": {
      const redove = ctx
        .liidoveV(sega)
        .filter((l) => (!f.proizhod || l.proizhod === f.proizhod) && (!f.produkt || (l.produkt ?? "drugo") === f.produkt))
        .map(
          (l): SpisakRed => ({
            key: `l:${l.id}`,
            vid: "liid",
            at: l.createdAt,
            kontaktId: l.id,
            ime: l.ime ?? null,
            chovek: null,
            izhod: l.produkt === "ai_avtomatizacii" ? "🏢 AI автоматизации" : l.produkt === "programa" ? "🎓 Програма" : "Продуктът не личи",
            proizhod: l.proizhod,
          })
        );
      return broi({ key: "liidove", label: "Нови лийдове", redove });
    }
    case "nabirania":
      return broi(obazhGrupa("nabirania", "Набирания", (s) => s.calls > 0));
    case "razgovori":
      return broi(obazhGrupa("razgovori", "Разговори", (s) => s.talked > 0));
    case "vdignali": {
      const da = obazhGrupa("vdignali", "Вдигнали (числител)", (s) => s.reached > 0);
      const ne = obazhGrupa("nevdignali", "Не вдигнали · останалите от знаменателя", (s) => s.calls > 0 && s.unknown === 0 && s.reached === 0);
      const bez = obazhGrupa("bezizhod", "Без изход · не влизат в процента", (s) => s.unknown > 0);
      const r = procent(da, [ne]);
      return { ...r, grupi: [...r.grupi, bez] };
    }
    case "followup":
      return broi(obazhGrupa("followup", "Follow-up", (_s, a) => ctx.followUp.has(a)));
    case "dqobazhdane":
      return broi(obazhGrupa("dq", "DQ в разговор", (s) => s.dq > 0));
    case "uebinar":
      return broi(obazhGrupa("uebinar", "Пратени на уебинара", (_s, a) => a.metadata?.outcome === "sent_to_webinar"));
    case "zapisani": {
      const list = ctx.zapisaniZa(ktoKey, sega).filter((s) => sreshtaMinava(s, f, ctx));
      return broi(sreshtiGrupa("zapisani", "Записани срещи (по деня на записването)", list, true));
    }
    case "zapisvane": {
      // EOD сетъри: записани ÷ вдигнали — две различни неща, затова две групи.
      const z = sreshtiGrupa("zapisani", "Записани срещи (числител)", ctx.zapisaniZa(ktoKey, sega).filter((s) => sreshtaMinava(s, f, ctx)), true);
      const v = obazhGrupa("vdignali", "Вдигнали (знаменател)", (s) => s.reached > 0);
      return procent(z, [v], undefined, v.redove.length);
    }
    case "pografik":
      return broi(sreshtiGrupa("pografik", "Срещи по график (без отменените)", poChas().filter((s) => klasa(s, nowMs) !== "otmeneni")));
    case "minali":
      return broi(sreshtiGrupa("minali", "Срещи с минал час", poChas().filter((s) => ["provedeni", "neDoshli", "bezIzhod"].includes(klasa(s, nowMs)))));
    case "provedeni":
      return broi(sreshtiGrupa("provedeni", "Дошли (проведени)", poKlasa("provedeni")));
    case "nedoshli":
      return broi(sreshtiGrupa("nedoshli", "Не дошли", poKlasa("neDoshli")));
    case "otmeneni":
      return broi(sreshtiGrupa("otmeneni", "Отменени", poKlasa("otmeneni")));
    case "bezizhod":
      return broi(sreshtiGrupa("bezizhod", "Без изход · часът мина", poKlasa("bezIzhod")));
    case "predstoyat":
      return broi(sreshtiGrupa("predstoyat", "Предстоят", poKlasa("predstoyat")));
    case "premesteni":
      return broi(sreshtiGrupa("premesteni", "Преместени (старият час)", poChas(ctx.premesteni)));
    case "dq":
      return broi(sreshtiGrupa("dq", "DQ на срещата", poChas().filter((s) => s.izhod === "dq")));
    case "kachestveni":
      return broi(sreshtiGrupa("kachestveni", "Качествени (дошли без DQ)", poKlasa("provedeni").filter((s) => s.izhod !== "dq")));
    case "showup":
      return procent(sreshtiGrupa("provedeni", "Дошли (числител)", poKlasa("provedeni")), [sreshtiGrupa("nedoshli", "Не дошли · останалите от знаменателя", poKlasa("neDoshli"))]);
    case "showupotchet":
      return procent(sreshtiGrupa("provedeni", "Дошли (числител)", poKlasa("provedeni")), [
        sreshtiGrupa("nedoshli", "Не дошли", poKlasa("neDoshli")),
        sreshtiGrupa("bezizhod", "Без изход · часът мина", poKlasa("bezIzhod")),
      ]);
    case "sdelki":
      return broi(sdelkiGrupa());
    case "oferti":
      return broi(ofertiGrupa());
    case "closerate": {
      const d = sdelkiGrupa("sdelki", "Сделки (числител)");
      const p = sreshtiGrupa("provedeni", "Дошли (знаменател)", poKlasa("provedeni"));
      return procent(d, [p], zatvaryane, p.redove.length);
    }
    case "closerateotchet": {
      const d = sdelkiGrupa("sdelki", "Затворени (числител)");
      const k = sreshtiGrupa("kachestveni", "Качествени (знаменател)", poKlasa("provedeni").filter((s) => s.izhod !== "dq"));
      return procent(d, [k], ratePct, k.redove.length);
    }
  }
}

/** Помощно за тестовете и сверката: само бройката (или числителя) на метриката. */
export function spisakBroi(s: Spisak): number {
  return s.vid === "procent" ? s.chislitel ?? 0 : s.grupi[0]?.redove.length ?? 0;
}
