/**
 * „➕ Нов лийд“, вписан на ръка от екипа (11.12.2026, Ивайло: „въведи да се вмъкват
 * хората ръчно нови лийдове“) — препоръка, лична мрежа, събитие, входящо обаждане,
 * Viber/Messenger, Instagram/TikTok.
 *
 * Това са хора от мрежата на екипа, не от рекламата. Затова картонът им носи свой
 * източник и всички автоматики го подминават: без студената и топлата поредица с
 * писмата, без обаждане от Ели, без събития към Meta (CAPI). Звъни им човекът,
 * който ги е добавил (или комуто мениджърът ги е дал).
 *
 * Чист файл (без база и без "server-only") — ползват го браузърът, правилата,
 * автоматиките и тестовете. Едно място за проверката „ръчен ли е“.
 */

/** contacts.source на ръчно добавения лийд. */
export const RUCHEN_IZVOR = "ekip_ruchno";

/** Активността в картона „➕ Добавен на ръка от …“ — носи продукта и откъде е (metadata). */
export const RUCHEN_AKTIVNOST = "ekip_ruchno";

/** Ръчно добавен от екипа ли е картонът (по contacts.source). */
export function eRuchenLiid(source: string | null | undefined): boolean {
  return (source ?? "").trim() === RUCHEN_IZVOR;
}

/** Откъде е човекът — изборът във формата; ключът стои в contacts.source_ref и в metadata. */
export const RUCHNI_OTKADE = [
  { key: "preporaka", label: "🤝 Препоръка" },
  { key: "lichna_mrezha", label: "👥 Лична мрежа" },
  { key: "sabitie", label: "🎤 Събитие" },
  { key: "vhodyashto", label: "📞 Входящо обаждане" },
  { key: "viber_messenger", label: "💬 Viber или Messenger" },
  { key: "instagram_tiktok", label: "📱 Instagram или TikTok" },
  { key: "drugo", label: "✏️ Друго" },
] as const;

export type RuchnoOtkade = (typeof RUCHNI_OTKADE)[number]["key"];

export function eOtkade(v: unknown): v is RuchnoOtkade {
  return typeof v === "string" && RUCHNI_OTKADE.some((o) => o.key === v);
}

/** „🤝 Препоръка“ — null за непознат ключ. */
export function otkadeLabel(key: string | null | undefined): string | null {
  return RUCHNI_OTKADE.find((o) => o.key === key)?.label ?? null;
}

/** Как стои източникът в списъците: „➕ На ръка · 🤝 Препоръка“. */
export function ruchenIzvorLabel(otkade: string | null | undefined): string {
  const o = otkadeLabel(otkade);
  return o ? `➕ На ръка · ${o}` : "➕ На ръка от екипа";
}
