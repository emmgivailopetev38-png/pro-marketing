// Близкият план: какво пише на малкия етикет, когато докоснеш мебел в
// разходката. Материалът (и марката, ако идва от каталога) е от проекта;
// нищо не се измисля: няма ли марка, пише се само материалът.

import type { MatKlyuch, MaterialInfo, Mebel, MebelVid } from "./tipove";
import { PO_RENDERITE, ROLI, STILOVE, type StilId } from "./stil3d";

export type BlizakEtiket = { zaglavie: string; redove: { rolya: string; ime: string; marka?: string }[] };

const IME: Record<MebelVid, string> = {
  leglo: "Легло",
  detskoLeglo: "Легло",
  noshtnoShkafche: "Нощно шкафче",
  garderob: "Гардероб",
  divan: "Диван",
  holnaMasa: "Холна маса",
  tvShkaf: "ТВ стена",
  trapezMasa: "Трапезна маса",
  stol: "Стол",
  biuro: "Бюро",
  kuhnyaDolen: "Кухня · долен ред",
  kuhnyaGoren: "Кухня · горен ред",
  kolona: "Кухня · колона",
  ostrov: "Кухненски остров",
  toaletna: "Стенна тоалетна",
  mivkaBanya: "Шкаф с мивка",
  ogledalo: "Огледало с LED",
  dush: "Душ зона",
  peralnya: "Пералня",
  boiler: "Бойлер",
  kilim: "Килим",
  lampaVisyashta: "Лампа",
  lampaPodova: "Лампион",
  rastenie: "Растение",
  kupichki: "Купичките на кучето",
  shkafKoridor: "Шкаф в коридора",
  zakachalka: "Закачалка",
  polica: "Рафтове",
  kamina: "Камина",
};

// Материали, с които предметът е нарисуван, но които са данни на ДРУГ продукт
// (смесителят е на мивката: не е бутонът на тоалетната, нито душ системата).
const CHUZHDI: Partial<Record<MebelVid, MatKlyuch[]>> = {
  toaletna: ["metalSmesitel"],
  dush: ["metalSmesitel"],
};

const OREH = new Set<MebelVid>(["trapezMasa", "holnaMasa", "noshtnoShkafche", "stol"]);

// Кои материали се виждат по мебела (освен mat и mat2).
const OSHTE: Partial<Record<MebelVid, MatKlyuch[]>> = {
  kuhnyaDolen: ["plot", "metalMebeli"],
  kuhnyaGoren: ["metalMebeli"],
  kolona: ["metalMebeli"],
  ostrov: ["plot", "metalMebeli"],
  garderob: ["metalMebeli"],
  leglo: ["zavivka"],
  dush: ["plochkiStena", "metalSmesitel"],
  mivkaBanya: ["metalSmesitel"],
};

export function etiketZaMebel(m: Mebel, mat: Partial<Record<MatKlyuch, MaterialInfo>>, stilId: StilId): BlizakEtiket | null {
  // без свои данни няма етикет (бойлерът е нарисуван в „керамика“, но не е санитария)
  if (m.vid === "rastenie" || m.vid === "kupichki" || m.vid === "lampaVisyashta" || m.vid === "boiler") return null;
  const st = STILOVE[stilId];
  const redove: BlizakEtiket["redove"] = [];
  const vidyani = new Set<string>();
  const dobavi = (k: MatKlyuch | undefined) => {
    const info = k ? mat[k] : undefined;
    if (!k || !info || vidyani.has(info.ime) || CHUZHDI[m.vid]?.includes(k)) return;
    vidyani.add(info.ime);
    let ime = info.ime;
    let rolya = ROLI[k] ?? "Материал";
    if (k === "metalMebeli") {
      rolya = "Дръжка";
      ime = `${st.drazhkaIme.split(",")[0]} · ${info.ime}`;
    } else if ((k === "frontDolen" || k === "frontGoren") && m.vid !== "garderob") ime = `${st.frontIme} · ${info.ime}`;
    // марката на тоалетната не се пише на мивката
    redove.push({ rolya, ime, marka: k === "keramika" && m.vid !== "toaletna" ? undefined : info.marka });
  };
  // в „Топла класика“ масите, шкафчетата и столовете са нарисувани в тъмен орех (по рендерите)
  const oreh = stilId === "klasika" && OREH.has(m.vid);
  if (m.vid === "kamina") redove.push({ rolya: "Облицовка", ime: "Естествен камък, редена зидария (примерно)" });
  else if (oreh) redove.push({ rolya: "Дърво", ime: "Тъмен орех" + PO_RENDERITE });
  else dobavi(m.mat);
  if (!oreh) dobavi(m.mat2);
  for (const k of OSHTE[m.vid] ?? []) dobavi(k);
  if (!redove.length) return null;
  return { zaglavie: IME[m.vid], redove: redove.slice(0, 4) };
}

// Повърхност от сградата (плочки, стена, врата): само материалът ѝ.
export function etiketZaPovarhnost(k: string, mat: Partial<Record<MatKlyuch, MaterialInfo>>): BlizakEtiket | null {
  if (k === "fasada") return { zaglavie: "Фасада", redove: [{ rolya: "Материал", ime: "Дървена обшивка, хоризонтална дъска 14 см (примерно)" }] };
  const info = mat[k as MatKlyuch];
  const rolya = ROLI[k];
  if (!info || !rolya) return null;
  return { zaglavie: rolya, redove: [{ rolya: "Материал", ime: info.ime, marka: info.marka }] };
}
