/** „Тренировка“ → колко от картите са овладени и как вървят последните сесии. */
import type { TrainingDashboard } from "@/lib/trening/types";
import { broi, chislo, dataKratka, procent } from "@/lib/viz/format";
import type { Grafika } from "./obshto";

export function ovladyano(topics: Array<{ total: number; mastery: number }>) {
  const obshto = topics.reduce((s, t) => s + t.total, 0);
  // mastery е закръглен процент по тема → обратно към брой карти.
  const tochni = topics.reduce((s, t) => s + Math.round((t.mastery / 100) * t.total), 0);
  const dyal = obshto ? Math.round((tochni / obshto) * 100) : 0;
  const zaglavie = obshto ? `Овладял си ${procent(dyal, 0)} от картите` : "Още няма карти за учене";
  return {
    zaglavie,
    pod: `${chislo(tochni)} от ${broi(obshto, "карта", "карти")} с точен последен отговор`,
    prazno: obshto ? null : "Щом се заредят темите, тук ще се вижда колко си овладял.",
    obshto,
    tochni,
    dyal,
    celiTemi: topics.filter((t) => t.total > 0 && t.mastery === 100).length,
    temi: topics.filter((t) => t.total > 0).length,
  };
}

/** Последните сесии с поне един отговор (страницата зарежда до 10). */
export function sesii(history: Array<Pick<TrainingDashboard["history"][number], "created_at" | "answers" | "correct" | "percent">>) {
  const s = history.filter((h) => h.answers > 0).slice(0, 10).reverse();
  const otgovori = s.reduce((a, h) => a + h.answers, 0);
  const tochni = s.reduce((a, h) => a + h.correct, 0);
  const zaglavie = s.length
    ? `${s.length === 1 ? "Последната тренировка" : `Последните ${s.length} тренировки`}: ${procent(Math.round((tochni / otgovori) * 100), 0)} точни отговори`
    : "Още няма отговорена тренировка";
  const stalbove = s.map((h) => ({ ime: dataKratka(h.created_at), kratko: dataKratka(h.created_at), stoinosti: [h.percent], href: "#training-history" }));
  const out: Grafika & { stalbove: typeof stalbove } = {
    zaglavie,
    izvod: `${zaglavie}.`,
    stalbove,
    tablica: { kolony: ["Ден", "Отговори", "Точни", "Процент"], redove: s.map((h) => [dataKratka(h.created_at), h.answers, h.correct, procent(h.percent, 0)]) },
    prazno: s.length ? null : "Първата тренировка с отговори ще се появи тук.",
  };
  return out;
}
