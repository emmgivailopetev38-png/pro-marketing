import { demoMeta, demoViewport } from "@/components/demo-kit/meta";
import { shrift } from "@/components/demo-kit/shriftove/sofia";
import { PrimerDemo } from "./PrimerDemo";

/** /demo/kit/primer: образецът на комплекта. Измислена „Примерна фирма“ за климатици, всичко е примерно.
    Уау-то: AI асистент вдига обажданията за един ден и графикът на двамата техници се пълни пред очите. */
export const metadata = demoMeta({
  url: "https://promarketing.pw/demo/kit/primer",
  title: "Демо · обажданията пълнят графика сами",
  description: "Асистентът вдига телефона, а посещенията се подреждат по техници. Примерен ден.",
  index: false,
});
export const viewport = demoViewport("hladna");

export default function Stranica() {
  return (
    <div className={shrift}>
      <PrimerDemo />
    </div>
  );
}
