import { Glava3D } from "@/components/scena3d/Glava3D";
import { PM_KLAS } from "@/app/v2/pm";
import type { Metadata } from "next";
import Link from "next/link";
import { NavbarV2 } from "@/components/landing/v2/NavbarV2";
import { FooterV2 } from "@/components/landing/v2/FooterV2";
import { Scena3D } from "@/components/scena3d/Scena3D";
import { JsonLd } from "@/components/seo/JsonLd";
import { faqSchema, graph, serviceSchema, webPageSchema } from "@/lib/seo/schema";
import { KW, ORG, SITE_URL, abs } from "@/lib/seo/site";
import { IVAILO_KONTAKT } from "@/lib/site/kontakt";
import { withSocial } from "@/lib/seo/social";

/* =====================================================================
   Английската страница.

   Тя е ЧЕСТНИЯТ вариант на идеята „да сложим скрити английски думи".
   Скрит текст — бял на бяло, нулев шрифт, скрит div — е нарушение на
   правилата на Google за скрито съдържание и води до понижаване или
   изваждане от индекса. Дребна печалба, много голям риск за домейн,
   който тепърва трупа авторитет.

   Работещият начин е този: истинска страница на английски, свързана с
   българската през hreflang. Google я показва на англоговорящите, а
   българската — на българските търсения. Катя има клиент от Шотландия
   точно по този път.

   Страницата е нарочно кратка. Основният фокус е България; тук стои
   толкова, колкото един чуждестранен клиент трябва да прочете, за да
   вземе решение дали да пише.
   ===================================================================== */

const PATH = "/en";

const TITLE = "AI Automation Agency in Bulgaria — AI Agents, Chatbots & CRM";
const DESCRIPTION =
  "AI agents, Bulgarian-speaking chatbots, voice agents and custom CRM systems for " +
  "businesses in Bulgaria and the EU. Based in Plovdiv. Free first consultation.";

export const metadata: Metadata = withSocial({
  // absolute: без него шаблонът лепи марката отгоре и заглавието
  // излиза над 60 знака, тоест Google го реже в ключовата дума.
  title: { absolute: TITLE },
  description: DESCRIPTION,
  keywords: [...KW.en],
  alternates: {
    canonical: abs(PATH),
    languages: { "bg-BG": SITE_URL, en: abs(PATH), "x-default": SITE_URL },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    alternateLocale: ["bg_BG"],
    url: abs(PATH),
    title: TITLE,
    description: DESCRIPTION,
  },
});

const FAQ = [
  {
    q: "What does ProMarketing actually build?",
    a: "AI systems that take over repetitive work: agents that qualify inbound enquiries and draft quotes, chatbots that answer in Bulgarian or English around the clock, voice agents that pick up the phone, and a CRM that runs on your own domain and fills itself in.",
  },
  {
    q: "Do you work with clients outside Bulgaria?",
    a: "Yes. We are based in Plovdiv, Bulgaria and work remotely across the EU and beyond. Everything we build is bilingual by default: the same agent can handle Bulgarian and English customers.",
  },
  {
    q: "Why hire a Bulgarian team for AI automation?",
    a: "We are a small senior team, so you talk to the person who writes the system rather than to an account manager. And for Bulgarian-language work (voice, chat, sales calls), nobody offshore comes close.",
  },
  {
    q: "How long does a first project take?",
    a: "Two to four weeks for a single well-defined process. A connected system with CRM, chat, phone and reporting takes six to ten weeks. We always start with one process that pays for itself before moving to the next.",
  },
  {
    q: "Who owns the system and the data?",
    a: "You do. The CRM and dashboards live on your domain and in your database. If you ever move on, you export everything and keep working.",
  },
];

const SERVICES = [
  { title: "AI agents", text: "Software colleagues that qualify enquiries, draft quotes, update the CRM and chase silent leads.", href: "/ai-agenti" },
  { title: "AI chatbots", text: "Website, Messenger, Instagram and Viber. Natural Bulgarian and English, 24/7, with a clean handover to a human.", href: "/ai-chatbot" },
  { title: "Voice AI agents", text: "Answer the phone in natural Bulgarian, take bookings, confirm appointments and follow up after quotes.", href: "/glasov-ai-agent" },
  { title: "Custom AI CRM", text: "Your own CRM on your own domain, no per-seat pricing, filled in automatically from every channel.", href: "/ai-crm" },
  { title: "Process automation", text: "Invoices, documents, reporting and hand-offs between tools, wired into one system that runs itself.", href: "/ai-avtomatizacia" },
  { title: "Paid ads & video", text: "Meta and Google campaigns plus AI-produced video creative, feeding the automation behind it.", href: "/demo" },
];

export default function Page() {
  return (
    <>
      <JsonLd
        json={graph(
          webPageSchema({
            path: PATH,
            name: TITLE,
            description: DESCRIPTION,
            breadcrumbs: [{ name: "English", path: PATH }],
          }),
          serviceSchema({
            path: PATH,
            name: "AI automation for business",
            serviceType: "AI automation consultancy",
            description: DESCRIPTION,
          }),
          faqSchema(PATH, FAQ),
        )}
      />

      <div data-v2 className={PM_KLAS}>
        <NavbarV2 tel={IVAILO_KONTAKT} light lang="en" />

        <main data-v2 id="top" lang="en" className="pmA">
          <section className="v2-section pmA-geroy pmA-meko">
            <div className="v2-wrap">
              <div className="pmA-dva is-geroy">
                <div>
                  <nav aria-label="Breadcrumb" className="pmA-trohi">
                    <Link href="/" hrefLang="bg">
                      Home (in Bulgarian)
                    </Link>
                    <span aria-hidden>/</span>
                    <span>English</span>
                  </nav>

                  <span className="v2-eyebrow">AI AUTOMATION · BULGARIA</span>

                  <h1 className="pm-hero-h1">
                    AI automation agency in <span className="v2-grad">Bulgaria</span>
                  </h1>

                  <div className="pmA-nakratko">
                    <p className="pmA-etiket">In short</p>
                    <p>
                      ProMarketing builds AI agents, chatbots, voice agents and custom CRM systems for
                      small and mid-sized businesses. We are based in {ORG.cityEn}, Bulgaria, we work in
                      Bulgarian and English, and we start with one process that pays for itself before
                      building the next one.
                    </p>
                  </div>

                  <div className="pmA-butoni">
                    <Link href="/booking" className="pm-btn">
                      Book a free consultation
                    </Link>
                    <a href={`mailto:${ORG.email}`} className="pm-btn-sec">
                      {ORG.email}
                    </a>
                  </div>
                </div>
                <Scena3D vid="lichnost" razmer="golyama" className="pmA-panel" />
              </div>
              <p className="pmA-tekst mt-10">
                Most companies do not lose customers because they are bad at what they do. They lose
                them because the enquiry arrived at 21:40, the quote went out three days later, and by
                then the customer had already spoken to somebody else. That gap is what we close.
              </p>
            </div>
          </section>

          <section className="v2-section">
            <div className="v2-wrap">
              <Glava3D vid="spisak">
                <span className="v2-eyebrow">WHAT WE BUILD</span>
                <h2 className="v2-title-plain">Six things, done properly</h2>
              </Glava3D>
              <div className="pmA-mreja k3">
                {SERVICES.map((s) => (
                  <Link key={s.title} href={s.href} hrefLang="bg" className="v2-card pmA-karta">
                    <h3>{s.title}</h3>
                    <p>{s.text}</p>
                    <span className="pmA-vizh">Details in Bulgarian →</span>
                  </Link>
                ))}
              </div>
            </div>
          </section>

          <section className="v2-section pmA-meko">
            <div className="v2-wrap pmA-dva is-vaprosi">
              <Glava3D vid="vapros" className="is-kolona">
                <div>
                  <span className="v2-eyebrow">FAQ</span>
                  <h2 className="v2-title-plain">What people ask first</h2>
                </div>
              </Glava3D>
              <div className="pmA-vaprosi">
                {FAQ.map((item) => (
                  <details key={item.q} className="v2-card pmA-vapros">
                    <summary>{item.q}</summary>
                    <p>{item.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </section>

          <section className="v2-section">
            <div className="v2-wrap text-center">
              <Glava3D vid="sreshta" className="is-krai">
                <h2 className="v2-title-plain">Tell us what keeps repeating</h2>
                <p className="pmA-tekst mx-auto">
                  One hour is enough to map which processes eat the most hours and what each one is
                  worth automating. You keep the list either way.
                </p>
                <div className="pmA-butoni is-sreda">
                  <Link href="/booking" className="pm-btn">
                    Book a free consultation
                  </Link>
                  <Link href="/demo" className="pm-btn-sec" hrefLang="bg">
                    See the live demo
                  </Link>
                </div>
                <p className="pmA-malko">
                  {ORG.cityEn}, Bulgaria · {ORG.phoneDisplay} · VAT {ORG.vatId}
                </p>
              </Glava3D>
            </div>
          </section>
        </main>

        <FooterV2 tel={IVAILO_KONTAKT} light lang="en" />
      </div>
    </>
  );
}
