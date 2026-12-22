const SERVICES = [
  {
    icon: "💬",
    title: "AI чат ботове",
    body: "24/7 отговори на Instagram DM, Messenger, Viber, WhatsApp и сайт. Booking inquiries за хотели · qualified leads за имотни.",
  },
  {
    icon: "✍️",
    title: "AI генератор на съдържание",
    body: "Социални постове в брандовия глас на клиента. 30+ публикации/месец с одобрение преди публикуване.",
  },
  {
    icon: "🔗",
    title: "Lead capture + CRM",
    body: "Свързваме форми, чат ботове и реклами с CRM-а на клиента — Salesforce, HubSpot, Pipedrive или custom.",
  },
  {
    icon: "🌍",
    title: "Мулти-езикова комуникация",
    body: "BG, EN, DE, RU — един и същ агент работи на всички езици според кой пише.",
  },
  {
    icon: "⭐",
    title: "Автоматизирани отговори на ревюта",
    body: "TripAdvisor, Booking.com, Google Maps. AI чете тона и предлага персонализиран отговор за одобрение.",
  },
  {
    icon: "💼",
    title: "Финансова автоматизация",
    body: "Фактуриране, разпознаване на разходи, седмични отчети за cash flow. Свързано със счетоводната система.",
  },
];

export function PartneriServices() {
  return (
    <section className="v2-section">
      <div className="v2-wrap">
        <Glava3D vid="softuer">
          <div className="v2-head">
            <span className="v2-eyebrow">02 · Какво изпълняваме за теб</span>
            <h2 className="v2-title-plain">
              Шест направления —<br />
              <span className="v2-grad">един партньор</span>.
            </h2>
            <p className="v2-sub">
              Всяка услуга може да върви самостоятелно или като пакет. Обхватът и цената
              обсъждаме в discovery call-а — според това какво иска твоят клиент.
            </p>
          </div>
        </Glava3D>

        <div className="vc-r2 lg:!grid-cols-3">
          {SERVICES.map((s) => (
            <div key={s.title} className="v2-card vc-karta">
              <span className="vc-ikona" aria-hidden>{s.icon}</span>
              <h3>{s.title}</h3>
              <p>{s.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
import { Glava3D } from "@/components/scena3d/Glava3D";
