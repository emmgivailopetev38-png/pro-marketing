import { ogKartina } from "@/components/demo-kit/og";

export const alt = "Сайтът, приложението и системата на магазина на един екран";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return ogKartina({
    tema: "zelena",
    nad: "Супермаркет „Престиж“ · демо",
    zaglavie: "Целият магазин на един екран",
    podred: "Сайт, приложение и система, вързани в едно",
    karta: "Отчетът в 8:00 · примерно",
    redove: [{ t: "Заявките са одобрени" }, { t: "Разликите са хванати" }, { t: "Промоцията е пусната" }],
    gotovo: "Готово за деня ✓",
    podpis: "petevai.com · promarketing.pw",
  });
}
