/* Маркировката по EU AI Act, чл. 50: кое във филма е направено с AI.
   Филм без AI глас и кадри казва обратното: записите са истински. */
import type { Film } from "@/lib/seo/filmi";

export function AiEtiket({ f }: { f: Pick<Film, "ai"> }) {
  return f.ai.length ? (
    <span className="fv-ai">🤖 AI {f.ai.join(", ")}</span>
  ) : (
    <span className="fv-ai is-istinski">Истински записи</span>
  );
}
