import { OtvoriPomoshtnika } from "@/components/afiliat/pomoshtnik/OtvoriPomoshtnika";
import { Glava, Karta, Podzaglavie } from "@/components/afiliat/Rama";
import { NovLink, SpodeliLink } from "@/components/afiliat/Spodeli";
import { CELI, celPoPat } from "@/lib/afiliat/celi";
import { linkUrl } from "@/lib/afiliat/link";
import { moyatPregled, samoVlyazal } from "@/lib/afiliat/moyat";

export default async function LinkovePage() {
  const p = await moyatPregled(await samoVlyazal());
  const broi = (linkId: string, samoZatvoreni = false) => p.klienti.filter((k) => k.link_id === linkId && (!samoZatvoreni || k.status === "zatvoren")).length;
  return (
    <>
      <Glava title="🔗 Моите линкове" sub="Който отвори сайта през твой линк и до 90 дни си запише час или остави телефона си, без да е говорил с нас преди, се води твой клиент. Пускай линка в групи, на познати или на фирми, с които си говорил." />
      <OtvoriPomoshtnika kam="kak-raboti-linkat">Не е ясно как работи линкът? Питай помощника</OtvoriPomoshtnika>
      <div className="grid gap-3 md:grid-cols-2">
        {p.linkove.map((l) => {
          const cel = celPoPat(l.cel)?.ime ?? l.cel;
          return (
            <Karta key={l.id}>
              <p className="text-[16.5px] font-bold">{l.etiket ?? cel}</p>
              {l.etiket && l.etiket !== cel ? <p className="text-[14px] text-[var(--v2-muted)]">Води към: {cel}</p> : null}
              <p className="v2-mono my-3 break-all text-[14px] text-[var(--v2-cyan-2)]">{linkUrl(l.kod)}</p>
              <p className="mb-4 text-[14.5px] text-[var(--v2-muted)]">
                Кликове: <b className="text-[var(--v2-ink)]">{l.clicks}</b> · Записани: <b className="text-[var(--v2-ink)]">{broi(l.id)}</b> · Затворени: <b className="text-[var(--v2-ink)]">{broi(l.id, true)}</b>
              </p>
              <SpodeliLink kod={l.kod} />
            </Karta>
          );
        })}
      </div>
      <Podzaglavie id="nov">➕ Нов линк</Podzaglavie>
      <NovLink celi={CELI.map(({ path, ime }) => ({ path, ime }))} />
    </>
  );
}
