import { demoMeta, demoViewport } from "@/components/demo-kit/meta";
import { shrift } from "@/components/demo-kit/shriftove/rubik-onest";
import { PrestizhDemo } from "./PrestizhDemo";

/** /demo/magazin/prestizh: лично демо за Емо, супермаркет „Престиж“. Уау-то: промоция, вкарана веднъж, излиза на 3 места. Всичко е примерно. */
export const metadata = demoMeta({
  url: "https://promarketing.pw/demo/magazin/prestizh",
  title: "Престиж · целият магазин на един екран",
  description: "Промоцията се вкарва веднъж и излиза на сайта, в приложението и в системата.",
  index: false,
});
export const viewport = demoViewport("zelena");

export default function Stranica() {
  return (
    <div className={shrift}>
      <PrestizhDemo />
    </div>
  );
}
