import type { ReactNode } from "react";
import st from "./ekrani.module.css";

export function Ai() {
  return <span className={st.aiTag}>🤖 AI</span>;
}

export function Primerno() {
  return <span className={st.primerno}>примерно</span>;
}

/* Заглавие на екран: име, за кого е и (по желание) бележка. */
export function Glava({ ikona, ime, zaKogo, ai, deca }: { ikona: string; ime: string; zaKogo: string; ai?: boolean; deca?: ReactNode }) {
  return (
    <header className={st.ekranGlava}>
      <h3 className={st.ekranZ}>
        <span aria-hidden="true">{ikona}</span> {ime} {ai && <Ai />}
      </h3>
      <p className={st.zaKogo}>За кого е: {zaKogo}</p>
      {deca}
    </header>
  );
}

/* Балон със съобщение на AI, използван във всички екрани. */
export function BalonAi({ children, kdo = "🤖 AI · асистентът на GRIT" }: { children: ReactNode; kdo?: string }) {
  return (
    <div className={st.balonAi}>
      <span className={st.kdo}>{kdo}</span>
      {children}
    </div>
  );
}
