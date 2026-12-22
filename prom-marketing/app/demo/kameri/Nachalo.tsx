import { TelefonMini } from "./Mini";
import st from "./kameri.module.css";

export function Nachalo({ pusni }: { pusni: () => void }) {
  return (
    <header className={st.nachalo}>
      <div className={`${st.obvivka} ${st.nachaloMrezha}`}>
        <div>
          <h1 className={st.h1}>Виждаш от телефона колко хора минаха, колко е в касата и какво да провериш</h1>
          <p className={st.podzaglavie}>
            За щандове, магазини и заведения. AI гледа камерите на обектите ти, брои хората и сверява касата с кадъра. Ти питаш, Claude отговаря.
          </p>
          <button type="button" className={st.btnGlaven} onClick={pusni}>
            ▶ Виж как брои
          </button>
        </div>
        <TelefonMini />
      </div>
    </header>
  );
}
