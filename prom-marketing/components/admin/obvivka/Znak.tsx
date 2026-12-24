import { PmMark } from "@/components/landing/PmMark";

/** Знакът на марката в цветовете на новия /admin (пребоядисва го admin-vizia-obvivka.css). */
export function Znak({ id }: { id: string }) {
  return (
    <span className="obv-znak">
      <PmMark id={id} />
      <span>
        Pro <b>Marketing</b>
      </span>
    </span>
  );
}
