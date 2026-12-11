import { SAOBSHTENIA } from "./danni";
import { chasTekst, majstorPo, salonNaMajstor, sloveSvobodni, type Plan, type Ton } from "./sastoyanie";

/* Отговорите на AI рецепциониста. Часовете и майсторите идват от плана,
   а той се смята от графика в danni. Първото изречение казва, че е AI. */

export type Otgovor = { chernova?: string; proverka?: string; tekst: string; predai?: boolean };

export const klientTekst = (plan: Plan) => SAOBSHTENIA.find((s) => s.id === plan.chip)?.tekst ?? "";

export function otgovor(plan: Plan, ton: Ton): Otgovor {
  const ti = ton === "ti";
  const zdr = ti ? "Здравей!" : "Здравейте!";
  const ai = `${zdr} Аз съм AI асистентът на GRIT 🤖.`;

  if (plan.chip === "nasko") {
    const sv = plan.svobodni ?? [];
    if (!plan.slot) {
      return { tekst: `${ai} Утре след 18:00 при Наско няма свободен час. ${ti ? "Да те запиша" : "Да Ви запиша"} в листа за изчакване?` };
    }
    const chasove = sv.length > 1 ? `са свободни ${sv.map(chasTekst).join(" и ")}` : `е свободен ${chasTekst(sv[0])}`;
    return {
      tekst: `${ai} Утре при Наско в Dunav ${chasove}. ${ti ? "Запазих ти" : "Запазих Ви"} ${chasTekst(plan.slot.chas)} за мъжко подстригване (от 12,50 €, 1 ч). ${ti ? "Ако искаш друго, пиши ми." : "Ако желаете друго, пишете ми."}`,
    };
  }
  if (plan.chip === "kombo") {
    const s = plan.slot;
    const kyde = s ? `утре в ${chasTekst(s.chas)} при ${majstorPo(s.majstor).kratko} в ${salonNaMajstor(s.majstor).ime}` : "";
    return {
      tekst: s
        ? `${ai} Комбо коса и брада е от 17,50 € и отнема 1 ч (цените са от сайта на GRIT). Най-ранният свободен час е ${kyde}. ${ti ? "Запазих го за теб." : "Запазих го за Вас."}`
        : `${ai} Комбо коса и брада е от 17,50 € и отнема 1 ч (цените са от сайта на GRIT). Утре няма свободен час, ${ti ? "да те запиша" : "да Ви запиша"} в листа за изчакване?`,
    };
  }
  if (plan.chip === "citypark") {
    return {
      chernova: "бул. Дунав 68",
      proverka: "🛡 Хванато преди изпращане: адресът в черновата е на друг салон. Поправено ✓",
      tekst: `${ai} City Park 3 е на ул. „Инж. Стефан Христов Гешов“ 5. Утре там има ${sloveSvobodni(plan.broi ?? 0)}. ${ti ? "Да ти запазя един?" : "Да Ви запазя ли един?"}`,
    };
  }
  return {
    predai: true,
    tekst: `${ai} Детското подстригване е от 10 €, 1 ч. Кой майстор е най-подходящ за дете на 7 г., ще каже салонът. Предадох разговора, ${ti ? "ще ти отговорят" : "ще Ви отговорят"} лично.`,
  };
}
