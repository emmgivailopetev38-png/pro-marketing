/**
 * Кои гласови агенти са наши (26.12.2026). Webhook-ът на ElevenLabs е общ за цялото
 * пространство; в нашия CRM влизат само разговорите на нашите агенти.
 *
 * Списъкът е в env `ELEVENLABS_NASHI_AGENTI` (agent_id със запетаи). Празен или липсващ →
 * всички се приемат, както преди. `vinagi` (агентите, които кодът сам ползва за лийдове:
 * входящият на 0876, Ели, рецепцията, личният) са наши и без да са в списъка. Демо агентите
 * нарочно не са сред тях: разговорите им не влизат в CRM-а.
 * Разговор без agent_id също минава по стария път.
 */
export function eNashAgent(agentId: string | null, spisak: string | undefined | null, ...vinagi: string[]): boolean {
  const nashi = (spisak ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  if (nashi.length === 0 || !agentId) return true;
  return nashi.includes(agentId) || vinagi.includes(agentId);
}
