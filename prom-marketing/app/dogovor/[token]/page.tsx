import { notFound } from "next/navigation";
import { DogovorTekst } from "@/components/dogovori/DogovorTekst";
import { GreshkaForma } from "@/components/dogovori/GreshkaForma";
import { OtkazForma } from "@/components/dogovori/OtkazForma";
import { OtvorenMayak } from "@/components/dogovori/OtvorenMayak";
import { PodpisForma } from "@/components/dogovori/PodpisForma";
import { Sastoyanie } from "@/components/dogovori/Sastoyanie";
import { PmMark } from "@/components/landing/PmMark";
import { vazhnotoNakratko } from "@/components/dogovori/tekst-rules";
import { DG_BUTON_2, DG_KARTA, DG_NOTA } from "@/components/dogovori/vid";
import { dataBg, denSofia } from "@/lib/dogovori/dati-rules";
import { FIRMA } from "@/lib/dogovori/firma";
import { eDogovorToken } from "@/lib/dogovori/status-rules";
import { ST_AKADEMIA } from "@/lib/dogovori/stoinosti";
import { BUTON_OTKAZ, BUTON_PODPIS, type DogovorZaKlient, dogovorZaKlienta } from "@/lib/dogovori/za-stranicite";

export const dynamic = "force-dynamic";
/** Подписаният PDF и копията се правят след отговора на действието (after). */
export const maxDuration = 60;

const koga = (iso: string) => `${dataBg(denSofia(iso))}, ${new Date(iso).toLocaleTimeString("bg-BG", { timeZone: "Europe/Sofia", hour: "2-digit", minute: "2-digit" })} ч.`;

const DANNI = (
  <p>
    {`Когато отваряте и подписвате договора, ${FIRMA.ime}, ЕИК ${FIRMA.eik}, записва името и длъжността, които въвеждате, имейла за кода, датата и часа, IP адреса и вида на браузъра. Данните служат за сключването на договора и за доказването му при спор и се пазят заедно с него до ${ST_AKADEMIA.pazene} след годината, в която той приключи. Повече в `}
    <a href="/privacy" target="_blank" rel="noopener noreferrer" className="font-semibold text-[#0e7490] underline">
      политиката за поверителност
    </a>
    .
  </p>
);

function Tel({ nomer }: { nomer: string }) {
  return (
    <a href={`tel:${nomer.replace(/\s/g, "")}`} className="whitespace-nowrap font-semibold text-[#0e7490] underline">
      {nomer}
    </a>
  );
}

/** Човекът, с когото клиентът е говорил, а без него общият телефон: никъде не остава „обадете се“ без номер. */
function Obadete({ d }: { d: DogovorZaKlient }) {
  return d.targovec ? (
    <p>
      Въпрос? {d.targovec.ime}, <Tel nomer={d.targovec.telefon} />
    </p>
  ) : (
    <p>
      Въпрос? Обадете ни се на <Tel nomer={FIRMA.telefon} />
    </p>
  );
}

function Vrazka() {
  return (
    <p>
      Телефон <Tel nomer={FIRMA.telefon} />
      , имейл{" "}
      <a href={`mailto:${FIRMA.imeil}`} className="font-semibold text-[#0e7490] underline [overflow-wrap:anywhere]">
        {FIRMA.imeil}
      </a>
    </p>
  );
}

function Sledva({ d }: { d: DogovorZaKlient }) {
  if (!d.sledva.length) return null;
  return (
    <>
      <p className="font-semibold">Какво следва</p>
      <ol className="list-decimal space-y-1 pl-5">
        {d.sledva.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ol>
      <Obadete d={d} />
    </>
  );
}

function Lenta({ d }: { d: DogovorZaKlient }) {
  switch (d.status) {
    case "podpisan":
      return (
        <Sastoyanie status={d.status} ton="zeleno" zaglavie="Договорът е подписан">
          <p>
            Подписал: {d.podpisal_ime}
            {d.podpisan_at && `, ${koga(d.podpisan_at)}`}
          </p>
          <p>Изпращаме копие на имейла Ви {d.imeil}.</p>
          <Sledva d={d} />
        </Sastoyanie>
      );
    case "podpisan_harti":
      return (
        <Sastoyanie status={d.status} ton="zeleno" zaglavie="Договорът е подписан на хартия">
          {d.podpisan_at && <p>Дата на подписване: {dataBg(denSofia(d.podpisan_at))}</p>}
          <Sledva d={d} />
        </Sastoyanie>
      );
    case "otkaz_potrebitel":
      return (
        <Sastoyanie status={d.status} ton="sivo" zaglavie="Отказахте се от договора">
          {d.otkaz.napraven_at && <p>Отказът е записан на {koga(d.otkaz.napraven_at)}</p>}
          <p>Потвърждението идва на имейла Ви. Ако до един час го няма, обадете ни се или ни пишете.</p>
          <Vrazka />
        </Sastoyanie>
      );
    case "iztekal":
      return (
        <Sastoyanie status={d.status} ton="zhalto" zaglavie="Срокът за подписване изтече">
          <p>Обадете ни се и ще Ви отворим договора отново.</p>
          {d.targovec && <Obadete d={d} />}
          <Vrazka />
        </Sastoyanie>
      );
    case "otkazan":
    case "anuliran":
      return d.zamenen ? (
        <Sastoyanie status={d.status} ton="zhalto" zaglavie="Този договор е заменен с нов">
          <p>Отворете последния линк, който сте получили от нас. Ако го няма, обадете ни се.</p>
          {d.targovec && <Obadete d={d} />}
          <Vrazka />
        </Sastoyanie>
      ) : d.status === "otkazan" ? (
        <Sastoyanie status={d.status} ton="sivo" zaglavie="Договорът е върнат без подпис">
          <p>Получихме бележката Ви. Ще се свържем с Вас и ще изпратим нов линк, ако е нужен.</p>
          {d.targovec && <Obadete d={d} />}
          <Vrazka />
        </Sastoyanie>
      ) : (
        <Sastoyanie status={d.status} ton="sivo" zaglavie="Този договор вече не е активен">
          <p>Не е нужно да правите нищо. При въпрос сме насреща.</p>
          {d.targovec && <Obadete d={d} />}
          <Vrazka />
        </Sastoyanie>
      );
    default:
      if (d.samo_harti)
        return (
          <Sastoyanie status="chaka" ton="sivo" zaglavie="Прочетете договора тук и го подпишете на хартия">
            <p>Договорът се подписва на хартия от всички управители. Изтеглете PDF файла или се обадете и ще уговорим подписването.</p>
            <Obadete d={d} />
          </Sastoyanie>
        );
      return (
        <Sastoyanie status="chaka" ton="sivo" zaglavie="Прочетете договора и го подпишете тук">
          <p>
            Подписването става онлайн, с код на имейла Ви.
            {d.valid_until && (
              <>
                {" "}
                Линкът важи до <strong>{dataBg(d.valid_until)}</strong>
              </>
            )}
          </p>
          <Obadete d={d} />
        </Sastoyanie>
      );
  }
}

/** Страницата на клиента: чете целия текст, сваля PDF, подписва, връща за поправка или се отказва в срока. */
export default async function DogovorPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!eDogovorToken(token)) notFound();
  const d = await dogovorZaKlienta(token);
  if (!d) notFound();
  const chaka = d.status === "izpraten" || d.status === "otvoren";
  const nakratko = d.potrebitel && d.tekst ? vazhnotoNakratko(d.tekst.blokove) : [];

  return (
    <>
      <div aria-hidden className="h-1.5 bg-[linear-gradient(90deg,#22d3ee,#8b5cf6,#ec4899)]" />
      <main id="top" className="mx-auto max-w-3xl space-y-5 px-4 pb-16 pt-5 sm:pt-7">
        {d.status === "izpraten" && <OtvorenMayak token={token} />}
        <header>
          <p className="mb-5 flex items-center gap-2 text-lg font-bold [font-family:var(--dg-display),sans-serif]">
            <PmMark className="size-9" id="dg" />
            <span>
              Pro<span className="text-[#0e7490]">Marketing</span>
            </span>
          </p>
          <h1 className="mt-1 text-2xl font-bold leading-tight sm:text-3xl">{d.tekst?.zaglavie ?? "Договор"}</h1>
          <p className="mt-1 text-[#475569]">Договор № {d.nomer}</p>
        </header>

        <Lenta d={d} />

        {d.otkaz.zayaven_at && (
          <p role="status" className={DG_KARTA}>
            На {koga(d.otkaz.zayaven_at)} получихме изявление за отказ от този договор. Ще го сверим и ще Ви отговорим.
          </p>
        )}

        {d.tekst && (
          <div className="flex flex-wrap gap-3">
            <a href={`/dogovor/${token}/pdf`} target="_blank" rel="noopener noreferrer" className={DG_BUTON_2}>
              Изтегли PDF
            </a>
            {chaka && !d.samo_harti && (
              <a href="#podpis" className={DG_BUTON_2}>
                Към подписа
              </a>
            )}
          </div>
        )}

        {d.otkaz.mozhe && d.otkaz.posleden_den && (
          <section aria-labelledby="otkaz-z" className={DG_KARTA}>
            <h2 id="otkaz-z" className="mb-3 text-xl font-bold">
              Право на отказ
            </h2>
            <OtkazForma token={token} nomer={d.nomer} posleden_den={dataBg(d.otkaz.posleden_den)} ime={d.podpisal_ime ?? ""} butoni={BUTON_OTKAZ} />
          </section>
        )}

        {d.tekst && (
          <article aria-label="Текст на договора" className={DG_KARTA}>
            <DogovorTekst
              blokove={d.tekst.blokove}
              podpisi={
                <p className="rounded-lg bg-[#f4f6f8] p-3.5">
                  {d.podpisal_ime && d.podpisan_at ? `Подписано електронно от ${d.podpisal_ime} на ${koga(d.podpisan_at)}` : chaka && !d.samo_harti ? "Подписвате електронно, във формата под договора." : "Подписите са на хартиения екземпляр."}
                </p>
              }
            />
          </article>
        )}

        {chaka && d.tekst && d.tekst_sha256 && (
          <>
            {!d.samo_harti && (
            <section id="podpis" aria-labelledby="podpis-z" className={`scroll-mt-4 ${DG_KARTA}`}>
              <h2 id="podpis-z" className="mb-5 text-xl font-bold">
                Подпис
              </h2>
              <PodpisForma
                token={token}
                tekst_sha256={d.tekst_sha256}
                saglasia={d.saglasia}
                organizacia={d.organizacia}
                predlozhi={d.predlozhi}
                imeil={d.imeil}
                buton={d.potrebitel ? BUTON_PODPIS.potrebitel : BUTON_PODPIS.firma}
                danni={DANNI}
                dnes={denSofia()}
                predi={
                  nakratko.length > 0 && (
                    <div className="rounded-xl border border-[#e2e8f0] p-4">
                      <p className="mb-2 font-bold">Важното накратко</p>
                      <DogovorTekst blokove={nakratko} />
                    </div>
                  )
                }
              />
            </section>
            )}
            <section aria-labelledby="greshka-z" className={DG_KARTA}>
              <h2 id="greshka-z" className="text-xl font-bold">
                Нещо не е вярно?
              </h2>
              <p className={`mb-4 mt-1 ${DG_NOTA}`}>Не подписвайте договор с грешка. Върнете ни го и ще го поправим.</p>
              <GreshkaForma token={token} />
            </section>
          </>
        )}

        {d.otkaz.harti && (
          <section aria-label="Отказ от договор, подписан на хартия" className={DG_KARTA}>
            <OtkazForma token={token} nomer={d.nomer} posleden_den={null} ime={d.podpisal_ime ?? ""} butoni={BUTON_OTKAZ} />
          </section>
        )}

        <footer className={`border-t border-[#cbd5e1] pt-4 ${DG_NOTA}`}>
          {FIRMA.ime}, ЕИК {FIRMA.eik}, {FIRMA.adres}
          <Vrazka />
          <p>promarketing.pw · petevai.com</p>
        </footer>
      </main>
    </>
  );
}
