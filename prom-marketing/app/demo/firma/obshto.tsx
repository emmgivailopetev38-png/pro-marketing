import st from "./stil";

/** Главата на всяка стъпка: номерът в пътеката, за кого е, заглавието. */
export function Glava({ nomer, zaKogo, zaglavie, id }: { nomer: number; zaKogo: string; zaglavie: string; id: string }) {
  return (
    <header className={st.glava}>
      <p className={st.zaKogo}>
        <span className={st.nomer} aria-label={`Стъпка ${nomer} от 7`}>
          {nomer}
        </span>
        {zaKogo}
      </p>
      <h2 id={id} className={st.h2}>
        {zaglavie}
      </h2>
    </header>
  );
}

/** Превключвател с 2–3 бутона. Сменя нещо видимо веднага. */
export function Prevkluchvatel<T extends string>({
  ime,
  izbor,
  varianti,
  priSmyana,
}: {
  ime: string;
  izbor: T;
  varianti: { id: T; etiket: string }[];
  priSmyana: (id: T) => void;
}) {
  return (
    <div className={st.prevkl} role="radiogroup" aria-label={ime}>
      {varianti.map((v) => (
        <button
          key={v.id}
          type="button"
          role="radio"
          aria-checked={izbor === v.id}
          className={izbor === v.id ? st.prevklAktiven : undefined}
          onClick={() => priSmyana(v.id)}
        >
          {v.etiket}
        </button>
      ))}
    </div>
  );
}
