/** Насрочените постове → 14 дни напред по ден (в София) и мрежа. */
import { broi, chasSofia, chislo, dataKratka, denNomer, denOtNomer, denSofia, dni } from "@/lib/viz/format";

export type NasrochenPost = { scheduled_at: string | null; social_accounts: string[] };

/** `vsichki === false`: прочетена е само част от насрочените, празен ден не може да се твърди. */
export type Nasrocheni = { postove: NasrochenPost[]; vsichki: boolean };

export type Akaunt = { id: string; platform: string };

export type Kalendar = {
  zaglavie: string;
  pod: string;
  prazno: string | null;
  redove: string[];
  kolony: string[];
  kolonyPalni: string[];
  stoinosti: number[][];
  tablica: { kolony: string[]; redove: (string | number)[][] };
};

export const DNI_NAPRED = 14;
const DNI_KRATKI = ["нд", "пн", "вт", "ср", "чт", "пт", "сб"];
const MREZHI: Record<string, string> = {
  facebook: "Facebook",
  instagram: "Instagram",
  tiktok: "TikTok",
  tiktok_business: "TikTok",
  youtube: "YouTube",
  linkedin: "LinkedIn",
  x: "X",
  threads: "Threads",
  pinterest: "Pinterest",
  bluesky: "Bluesky",
};

export const imeNaMrezha = (p: string) => MREZHI[p] ?? p;

export function kalendar(nasrocheni: Nasrocheni | null, akaunti: Akaunt[], sega: Date): Kalendar {
  const dnes = denNomer(denSofia(sega))!;
  const nomera = Array.from({ length: DNI_NAPRED }, (_, i) => dnes + i);
  const palni = nomera.map((n) => {
    const den = denOtNomer(n);
    return `${DNI_KRATKI[new Date(`${den}T12:00:00Z`).getUTCDay()]} ${dataKratka(den)}`;
  });
  const prazen: Kalendar = {
    zaglavie: "",
    pod: "",
    prazno: null,
    redove: [],
    kolony: nomera.map((n) => String(Number(denOtNomer(n).slice(8)))),
    kolonyPalni: palni,
    stoinosti: [],
    tablica: { kolony: ["Ден"], redove: [] },
  };
  if (!nasrocheni) {
    return { ...prazen, zaglavie: "Насрочените постове не се виждат сега", prazno: "Post for Me не отговори. Презареди страницата след малко." };
  }

  const mrezhaNa = new Map(akaunti.map((a) => [a.id, imeNaMrezha(a.platform)]));
  const redove = [...new Set(mrezhaNa.values())];
  const poMrezha = new Map(redove.map((m) => [m, Array<number>(DNI_NAPRED).fill(0)]));
  const obshto = Array<number>(DNI_NAPRED).fill(0);
  let minali = 0;

  for (const p of nasrocheni.postove) {
    const t = Date.parse(p.scheduled_at ?? "");
    if (Number.isNaN(t)) continue;
    if (t < sega.getTime()) {
      minali++;
      continue;
    }
    const i = denNomer(denSofia(t))! - dnes;
    if (i < 0 || i >= DNI_NAPRED) continue;
    obshto[i]++;
    for (const m of new Set(p.social_accounts.map((id) => mrezhaNa.get(id) ?? "Друга"))) {
      if (!poMrezha.has(m)) {
        poMrezha.set(m, Array<number>(DNI_NAPRED).fill(0));
        redove.push(m);
      }
      poMrezha.get(m)![i]++;
    }
  }

  const broyPostove = obshto.reduce((s, x) => s + x, 0);
  /* Днешният ден вече е тръгнал: пуснатото не е „насрочено“, затова не се брои за празен. */
  const prazni = obshto.map((x, i) => (x === 0 && i > 0 ? i : -1)).filter((i) => i >= 0);
  const stoinosti = redove.map((m) => poMrezha.get(m)!);

  let zaglavie: string;
  if (!nasrocheni.vsichki) zaglavie = `Видени са само част от насрочените: ${broi(broyPostove, "пост", "поста")} за ${dni(DNI_NAPRED)}`;
  else if (!broyPostove) zaglavie = `Няма нито един насрочен пост за следващите ${dni(DNI_NAPRED)}`;
  else if (prazni.length) zaglavie = `${chislo(prazni.length)} от следващите ${dni(DNI_NAPRED)} ${prazni.length === 1 ? "е" : "са"} без насрочен пост`;
  else zaglavie = `${broi(broyPostove, "насрочен пост", "насрочени поста")} и нито един празен ден до ${dataKratka(denOtNomer(dnes + DNI_NAPRED - 1))}`;

  const pod = [
    "Всички свързани канали заедно, по час в София",
    prazni.length && nasrocheni.vsichki && broyPostove ? `първият празен ден е ${palni[prazni[0]]}` : "",
    `за днес ${obshto[0] === 1 ? "остава" : "остават"} ${chislo(obshto[0])} (към ${chasSofia(sega)} ч)`,
    minali ? `${chislo(minali)} с минал час още ${minali === 1 ? "стои като насрочен" : "стоят като насрочени"}` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  return {
    ...prazen,
    zaglavie,
    pod,
    /* без нито един пост картата би била само празни клетки */
    prazno: broyPostove ? null : "Насрочи пост от формата отдолу и той ще се появи тук до 5 минути.",
    redove,
    stoinosti,
    tablica: {
      kolony: ["Ден", ...redove, "Постове"],
      redove: palni.map((d, i) => [d, ...stoinosti.map((red) => red[i]), obshto[i]]),
    },
  };
}
