import type { CSSProperties } from "react";
import type { Firma } from "@/lib/protokol/firmi";
import { KakShteRaboti } from "./KakShteRaboti";
import { ProtokolKlient } from "./ProtokolKlient";
import st from "./protokol.module.css";

/** Общата рамка на двете страници: цветовете на фирмата, приложението, „Как ще работи при вас“. */
export function ProtokolStranitsa({ firma }: { firma: Firma }) {
  return (
    <div className={st.koren} style={{ "--osnoven": firma.tema.osnoven, "--akcent": firma.tema.akcent } as CSSProperties}>
      <h1 className={st.skritZaglavie}>
        {firma.personalizirana ? `${firma.kratko}: протоколи за абонаментно обслужване` : "Протокол за абонаментно обслужване на пожароизвестителна система"}
      </h1>
      <div className={st.demoLenta}>Демо от ProMarketing · всичко остава на този телефон</div>
      <ProtokolKlient firmaSlug={firma.slug} />
      <KakShteRaboti firma={firma} />
      <p className={st.podpisNaDemoto}>Демо от ProMarketing · 🌐 petevai.com · promarketing.pw</p>
    </div>
  );
}
