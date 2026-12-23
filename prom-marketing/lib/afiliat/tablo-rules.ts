/**
 * „🤝 Афилиейти“ на таблото /admin (23.12.2026): чистото смятане, по ред на човек и общо.
 *
 * Парите и статусите не се смятат наново: идват готови от zarediPregled (lib/afiliat/pregled.ts),
 * същото, което показва /admin/afiliati. Тук само се броят редовете:
 *  - записани    → afiliat_klienti на човека (всички, и чакащите преглед);
 *  - за преглед  → дубликатите, които чакат решение от Ивайло;
 *  - затворени   → статус „zatvoren“;
 *  - кликове     → сборът от линковете му (броячът няма дати, затова е само общо).
 * Пробните профили (test) не влизат никъде.
 */
import type { Sastoyanie, Smetka } from "./rules";

export interface TabloPregled {
  klienti: ReadonlyArray<{ created_at: string; sastoyanie: Sastoyanie; status: string }>;
  smetka: Pick<Smetka, "zaIzplashtane">;
  vPregovori: number;
}

export interface TabloAfiliatVhod {
  profili: ReadonlyArray<{ id: string; full_name: string; city: string | null; enabled: boolean; test: boolean; last_seen_at: string | null; created_at: string }>;
  linkove: ReadonlyArray<{ afiliat_id: string; clicks: number | null }>;
  /** по id на афилиейта; който няма записи и движения, липсва */
  pregled: ReadonlyMap<string, TabloPregled>;
}

export interface TabloAfiliatRed {
  id: string;
  ime: string;
  grad: string | null;
  spryan: boolean;
  klikove: number;
  zapisani7: number;
  zapisani: number;
  zaPregled: number;
  vPregovori: number;
  zatvoreni: number;
  zaIzplashtane: number;
  posledno: string | null;
}

export interface TabloAfiliatObshto {
  profili: number;
  novi7: number;
  klikove: number;
  zapisani7: number;
  zapisani: number;
  zaPregled: number;
  zatvoreni: number;
  zaIzplashtane: number;
}

const SEDMICA_MS = 7 * 24 * 60 * 60 * 1000;

export function tabloAfiliati(v: TabloAfiliatVhod, now: Date = new Date()): { redove: TabloAfiliatRed[]; obshto: TabloAfiliatObshto } {
  const ot = now.getTime() - SEDMICA_MS;
  const vSedmica = (iso: string) => Date.parse(iso) >= ot;

  const profili = v.profili
    .filter((p) => !p.test)
    .sort((a, b) => (v.pregled.get(b.id)?.klienti.length ?? 0) - (v.pregled.get(a.id)?.klienti.length ?? 0) || Date.parse(b.created_at) - Date.parse(a.created_at));

  const redove = profili.map((p): TabloAfiliatRed => {
    const pr = v.pregled.get(p.id);
    const klienti = pr?.klienti ?? [];
    return {
      id: p.id,
      ime: p.full_name,
      grad: p.city,
      spryan: !p.enabled,
      klikove: v.linkove.filter((l) => l.afiliat_id === p.id).reduce((s, l) => s + (l.clicks ?? 0), 0),
      zapisani7: klienti.filter((k) => vSedmica(k.created_at)).length,
      zapisani: klienti.length,
      zaPregled: klienti.filter((k) => k.sastoyanie === "dublikat").length,
      vPregovori: pr?.vPregovori ?? 0,
      zatvoreni: klienti.filter((k) => k.status === "zatvoren").length,
      zaIzplashtane: pr?.smetka.zaIzplashtane ?? 0,
      posledno: p.last_seen_at,
    };
  });

  const sbor = (f: (r: TabloAfiliatRed) => number) => redove.reduce((s, r) => s + f(r), 0);
  return {
    redove,
    obshto: {
      profili: redove.length,
      novi7: profili.filter((p) => vSedmica(p.created_at)).length,
      klikove: sbor((r) => r.klikove),
      zapisani7: sbor((r) => r.zapisani7),
      zapisani: sbor((r) => r.zapisani),
      zaPregled: sbor((r) => r.zaPregled),
      zatvoreni: sbor((r) => r.zatvoreni),
      zaIzplashtane: Math.round(sbor((r) => r.zaIzplashtane) * 100) / 100,
    },
  };
}
