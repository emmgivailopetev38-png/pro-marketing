import type { Metadata } from "next";
import { DemoViewTracker } from "@/components/tracking/DemoViewTracker";
import { DemoShell } from "./demo-shell";

export const metadata: Metadata = {
  alternates: { canonical: "/demo" },
  title: "Живо демо — AI операционна система за бизнес",
  description:
    "Интерактивно демо — пуснете и спрете AI агенти, генерирайте видеа и публикации, гледайте живия CRM поток. Командният център от бъдещето.",
  // Без `robots` нарочно: коренният казва index + max-image-preview:large,
  // а `robots` тук замества целия, заедно с googleBot (24.12.2026).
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
