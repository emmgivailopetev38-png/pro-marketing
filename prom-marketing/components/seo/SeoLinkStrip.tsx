import Link from "next/link";
import { ORG } from "@/lib/seo/site";

/* Лента с връзки към останалите услуги, най-отдолу на /partneri. От 22.12.2026
   страницата има общото меню и футър, а лентата е в зелената гама. */

const DEFAULT_LINKS = [
  { href: "/ai-avtomatizacia", label: "AI автоматизация" },
  { href: "/ai-agenti", label: "AI агенти" },
  { href: "/ai-chatbot", label: "AI чатбот" },
  { href: "/ai-crm", label: "AI CRM" },
  { href: "/glasov-ai-agent", label: "Гласов AI агент" },
  { href: "/ai-marketing", label: "AI маркетинг" },
  { href: "/kibersigurnost", label: "Киберсигурност" },
  { href: "/rakovodstva", label: "Ръководства" },
  { href: "/demo", label: "Живо демо" },
  { href: "/automation-audit", label: "Безплатен AI одит" },
  { href: "/mentor", label: "Менторство" },
];

export function SeoLinkStrip({
  links = DEFAULT_LINKS,
  title = "Останалото от системата",
}: {
  links?: { href: string; label: string }[];
  title?: string;
}) {
  return (
    <section aria-label={title} className="border-b border-[var(--pm-line)] bg-[var(--pm-soft)] py-12">
      <div className="v2-wrap">
        <p className="vc-etiket">{title}</p>
        <nav aria-label={title} className="flex flex-wrap gap-x-7 gap-y-1">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="pm-link">
              {l.label}
            </Link>
          ))}
        </nav>
        <p className="vc-malki mt-5">
          {ORG.legalName} · {ORG.city}, България · <a className="whitespace-nowrap" href={`tel:${ORG.phone}`}>{ORG.phoneDisplay}</a>
        </p>
      </div>
    </section>
  );
}
