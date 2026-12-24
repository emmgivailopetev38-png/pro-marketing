import { broi, chislo, denNomer, evro } from "@/lib/viz/format";
import { suma } from "./obshto";
import type { OfertaRed, ProektRed } from "./tipove";

/** Доставката: отворените и приетите оферти и проектите около днешния ден. */
export function smetniDostavka(oferti: OfertaRed[], proekti: ProektRed[], sega: Date) {
  const otvoreni = oferti.filter((o) => o.status === "sent" || o.status === "viewed");
  const aktivni = proekti.filter((p) => ["planned", "in_progress", "waiting_client"].includes(p.status));
  const srok = (p: ProektRed) => denNomer(p.due_date) ?? Infinity;
  return {
    oferti: otvoreni.length,
    ofertiSuma: otvoreni.reduce((s, o) => s + suma(o.amount_gross), 0),
    prieti: oferti.filter((o) => o.status === "accepted").length,
    aktivni: aktivni.length,
    aktivniSuma: aktivni.reduce((s, p) => s + suma(p.amount_gross), 0),
    /** както досега: брои и проекта със срок днес, след като денят е започнал */
    zakasneli: aktivni.filter((p) => p.due_date && new Date(p.due_date) < sega).length,
    /** активните без записан срок: за тях не може да се каже, че са навреме */
    bezSrok: aktivni.filter((p) => denNomer(p.due_date) === null).length,
    lenti: [...aktivni].sort((a, b) => srok(a) - srok(b)).map((p) => {
      const s = suma(p.amount_gross);
      const ime = p.title?.trim();
      return {
        ime: ime || (s > 0 ? `Проект за ${evro(s)}` : "Проект без сума"),
        pod: [ime && s > 0 ? evro(s) : null, SASTOYANIE[p.status]].filter(Boolean).join(", ") || undefined,
        nachalo: p.started_at ?? null, srok: p.due_date, href: "/admin/projects",
      };
    }),
  };
}
const SASTOYANIE: Record<string, string> = { planned: "планиран", in_progress: "в работа", waiting_client: "чака клиента" };
export type Dostavka = ReturnType<typeof smetniDostavka>;

/** Заглавието, когато на някои проекти липсва срок и никой не закъснява; иначе null (важи общото „всички в срок“ или „2 закъсняват“). */
export function izvodBezSrok(d: Pick<Dostavka, "aktivni" | "bezSrok" | "zakasneli">): string | null {
  if (!d.bezSrok || d.zakasneli) return null;
  const n = broi(d.aktivni, "проект", "проекта");
  return d.bezSrok < d.aktivni ? `${n}, ${chislo(d.bezSrok)} без срок` : d.aktivni === 1 ? `${n}, няма срок` : `${n}, нито един няма срок`;
}
/** Под „Срок до днес“: „всичко е навреме“ само когато всеки проект има срок. */
export function podSrok(d: Pick<Dostavka, "aktivni" | "bezSrok" | "zakasneli">): string {
  if (d.zakasneli) return "минал или днес";
  if (!d.aktivni) return "няма активни проекти";
  if (!d.bezSrok) return "всичко е навреме";
  return d.bezSrok === d.aktivni ? "нито един няма срок" : `${chislo(d.bezSrok)} ${d.bezSrok === 1 ? "е" : "са"} без срок`;
}
