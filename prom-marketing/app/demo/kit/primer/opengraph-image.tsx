import { ogKartina } from "@/components/demo-kit/og";

export const alt = "Обажданията за деня, подредени в графика на два екипа";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return ogKartina({
    tema: "hladna",
    nad: "Сервиз за климатици · демо",
    zaglavie: "Обажданията пълнят графика сами",
    podred: "Екипите карат, при теб идва само спешното",
    karta: "Графикът за днес · примерно",
    redove: [
      { t: "Теч, Център", d: "10:00" },
      { t: "Профилактика ×2", d: "11:30" },
      { t: "Датчик, код Е4", d: "13:00" },
    ],
    gotovo: "Готово за деня ✓",
    podpis: "petevai.com · promarketing.pw",
  });
}
