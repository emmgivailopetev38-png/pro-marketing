"use client";

import { useSyncExternalStore } from "react";
import {
  KUHNI,
  type MarkaId,
  type StaiaBtn,
  type VariantId,
  type Vid,
} from "./danni";
import { chislo } from "./format";
import type {
  Proekt,
  Scena3DApi,
  Scena3DProps,
  Scena3DRezhim,
  Smetka,
  Vhod,
} from "./tipove";

// U+FE0E: ▶ остава текстов знак (иначе iPhone го рисува като синьо квадратче).
export const PLAY = "▶︎";

// Входът за клиента (страница Б) и брифът в него.
export const KLIENT_URL = "/demo/interior/kk-homes/klient";
export const KLIENT_BRIF_URL = `${KLIENT_URL}?brif=1`;

export type EkranId =
  | "3d"
  | "mashtab"
  | "vaprosnik"
  | "smetka"
  | "zaKlienta"
  | "marki";
// „Как се направи“ не е в менюто: отваря се от водача (стъпка 6).
export type Pogled = EkranId | "agent";

export const EKRANI: { id: EkranId; ime: string; zaKogo: string }[] = [
  { id: "3d", ime: "3D разходка", zaKogo: "ти и клиентът ти" },
  { id: "mashtab", ime: "Мащаб", zaKogo: "ти, преди да покажеш" },
  { id: "vaprosnik", ime: "Въпросник", zaKogo: "клиентът, от телефона си" },
  { id: "smetka", ime: "Сметка", zaKogo: "ти и клиентът" },
  { id: "zaKlienta", ime: "За клиента", zaKogo: "листът, който му пращаш" },
  { id: "marki", ime: "Марки", zaKogo: "ти, веднъж" },
];

export const AGENT_EKRAN = {
  ime: "Как се направи",
  zaKogo: "ти, ако ти е интересно",
};

// Едно изречение под името на всеки екран.
export const UVOD: Record<Pogled, string> = {
  "3d": "Агентът построи апартамента от размерите, в метри. Влез вътре и смени варианта. Кадрите, които снимаш, отиват при клиента.",
  mashtab:
    "Всеки предмет е с истинския си размер. Агентът проверява отстоянията, преди да ти покаже банята.",
  vaprosnik:
    "Тук са 3 от около 50-те въпроса. Смени отговор и виж какво прави агентът. Клиентът ги попълва сам от телефона си.",
  smetka:
    "Количествата са сметнати от размерите на апартамента. Цените са примерни, в системата влизат твоите.",
  zaKlienta:
    "Един лист за клиента на KK Homes: как ще изглежда апартаментът му и какъв е бюджетът от–до до ключ.",
  marki: "Отметките казват на агента от кои марки може да избира.",
  agent: "Как агентът стигна от размерите до трите варианта и сметката.",
};

export type Stapka = { ekran: Pogled; ime: string; tekst: string };

// Правата пътека на водача: 7 стъпки.
export const STAPKI: Stapka[] = [
  {
    ekran: "3d",
    ime: "Влез в апартамента",
    tekst:
      "Натисни „Влез в апартамента“. Агентът го строи от размерите, в метри, и влизаш вътре.",
  },
  {
    ekran: "3d",
    ime: "Смени варианта",
    tekst:
      "Натисни друг вариант под разходката. Подът, кухнята и банята се сменят на място, сметката също.",
  },
  {
    ekran: "mashtab",
    ime: "Виж банята в мащаб",
    tekst:
      "Банята е {banya} м. Смени размера и виж как агентът я преподрежда и проверява.",
  },
  {
    ekran: "vaprosnik",
    ime: "Смени отговор във въпросника",
    tekst: `Натисни „Всеки ден“ на „Готвите ли вкъщи?“. Кухнята става ${chislo(KUHNI.vseki_den.dalzhina)} м с остров.`,
  },
  {
    ekran: "smetka",
    ime: "Виж сметката",
    tekst:
      "Всеки материал е с количество и мерна единица. Отвори „Как е сметнато“ до всеки ред.",
  },
  {
    ekran: "agent",
    ime: "Как се направи",
    tekst:
      "По желание. Пусни агента отначало и виж как стига до трите варианта и сметката.",
  },
  {
    ekran: "zaKlienta",
    ime: "Листът за клиента",
    tekst:
      "Как ще изглежда апартаментът и бюджет от–до до ключ, на един лист. Натисни „Изпрати на клиента“.",
  },
];

export type Status3D = "chaka" | "zarezhda" | "gotovo" | "greshka";
export type Video = Scena3DProps["video"];
export type Snimka = { id: number; src: string; variant: VariantId };

// Всичко, което екраните четат и викат. Състоянието живее в InteriorDemo.
export type Demo = {
  vhod: Vhod;
  proekt: Proekt;
  smetka: Smetka;
  namaleno: boolean;
  promeni: (p: Partial<Vhod>) => void;
  smeniMarka: (m: MarkaId, vkluchena: boolean) => void;
  idi: (p: Pogled, skroli?: boolean) => void;
  // 3D
  status: Status3D;
  setStatus: (s: Status3D) => void;
  zapochni3d: () => void;
  rezhim: Scena3DRezhim;
  setRezhim: (r: Scena3DRezhim) => void;
  cel: Scena3DProps["cel"];
  letiDo: (s: StaiaBtn) => void;
  razmeri: boolean;
  setRazmeri: (r: boolean) => void;
  video: Video;
  setVideo: (v: Video) => void;
  api: Scena3DApi | null;
  setApi: (a: Scena3DApi | null) => void;
  snimki: Snimka[];
  snimai: () => boolean;
  // краят
  klientGotovo: boolean;
  setKlientGotovo: (g: boolean) => void;
  katalog: boolean;
  setKatalog: (k: boolean) => void;
};

const MQ = "(prefers-reduced-motion: reduce)";

export function useNamalenoDvizhenie(): boolean {
  return useSyncExternalStore(
    (izvestie) => {
      const m = window.matchMedia(MQ);
      m.addEventListener("change", izvestie);
      return () => m.removeEventListener("change", izvestie);
    },
    () => window.matchMedia(MQ).matches,
    () => false,
  );
}

export function skroliDo(
  id: string,
  plavno: boolean,
  block: ScrollLogicalPosition = "start",
) {
  window.requestAnimationFrame(() => {
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: plavno ? "smooth" : "auto", block });
  });
}

// Цветът, с който продуктът се рисува в плана и в мострите.
export function cvyatOtVid(vid: Vid | undefined, rezerva = "#e9e6df"): string {
  if (!vid) return rezerva;
  switch (vid.tip) {
    case "boya":
    case "plosko":
    case "plochka":
    case "metal":
    case "keramika":
      return vid.cvyat;
    case "parket":
    case "dekor":
    case "kamak":
    case "lamperia":
      return vid.osnova;
  }
}

// 1 продукт · 24 продукта
export function broiDuma(n: number, edno: string, mnogo: string): string {
  return `${n} ${n === 1 ? edno : mnogo}`;
}

// „от 24 680 до 31 240 €“
export function otDoDumi(ot: number, do_: number): string {
  return `от ${chislo(ot, 0)} до ${chislo(do_, 0)} €`;
}

// 24,64 кв. м · 18 бр.: цяло число без запетая, иначе два знака.
export function kolichestvo(n: number): string {
  return chislo(n, Number.isInteger(n) ? 0 : 2);
}

export function Otmetka({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 20 20"
      width="18"
      height="18"
      aria-hidden="true"
    >
      <path
        d="M4.5 10.5l3.5 3.5 7.5-8"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
