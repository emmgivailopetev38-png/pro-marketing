import type { Metadata } from "next";
import { DemoViewTracker } from "@/components/tracking/DemoViewTracker";
import { DemoShell } from "./demo-shell";

export const metadata: Metadata = {
  alternates: { canonical: "/demo" },
  title: "Живо демо — AI операционна система за бизнес",
  description:
    "Интерактивно демо — пуснете и спрете AI агенти, генерирайте видеа и публикации, гледайте живия CRM поток. Командният център от бъдещето.",
  // Досега тази страница беше noindex и същевременно стоеше в картата
  // на сайта — противоречив сигнал, който Search Console отчита като
  // грешка. Страницата е публична, обемна и линкната от менюто, значи
  // мястото ѝ е в индекса.
  robots: { index: true, follow: true },
};

export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return (
    <DemoShell>
      {/* Личният линк от писмата (?k=…) → „👀 Отвори демото“ в картона. */}
      <DemoViewTracker />
      {children}
    </DemoShell>
  );
}
