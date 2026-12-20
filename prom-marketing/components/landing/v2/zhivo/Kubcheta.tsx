/* =====================================================================
   Kubcheta — живата 3D картина на калкулатора (20.12.2026).

   Всяко квадратче е един работен ден (8 ч) рутина на месец. Тези, които
   AI поема (същото число като „цели работни дни / месец" в разчета),
   се вдигат като зелени кубчета; останалите стоят плоски. Движиш плъзгача
   → кубчетата се вдигат и свалят на живо. Чист CSS 3D (preserve-3d), без
   three. Кутията е с фиксирана височина — нищо около нея не мърда (CLS 0).
   Декоративно (aria-hidden): числата са в текста до нея.
   ===================================================================== */

const MAKS = 40; // над 40 дни на месец картината става каша

export function Kubcheta({ vsichkoDni, spesteniDni }: { vsichkoDni: number; spesteniDni: number }) {
  const obshto = Math.min(MAKS, Math.max(1, Math.round(vsichkoDni)));
  const vdignati = Math.min(obshto, Math.max(0, Math.round(spesteniDni)));
  // по-компактен блок: колоните растат с броя (4 при 8 дни, 8 при 40)
  const KOLONI = Math.min(8, Math.max(3, Math.ceil(Math.sqrt(obshto * 1.6))));
  const redove = Math.ceil(obshto / KOLONI);

  return (
    <div className="pm-kub-kutiya" aria-hidden>
      <div
        className="pm-kub-scena"
        style={{ ["--koloni" as string]: KOLONI, ["--redove" as string]: redove }}
      >
        {Array.from({ length: obshto }, (_, i) => {
          const gore = i < vdignati;
          return (
            <span
              key={i}
              className={`pm-kub${gore ? " is-gore" : ""}`}
              style={{
                ["--k" as string]: i % KOLONI,
                ["--r" as string]: Math.floor(i / KOLONI),
                ["--i" as string]: i,
              }}
            >
              <span className="pm-kub-telo">
                <span className="pm-kub-gore" />
                <span className="pm-kub-pred" />
                <span className="pm-kub-dyasno" />
              </span>
            </span>
          );
        })}
      </div>
    </div>
  );
}
