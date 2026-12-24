/** Редът под всяка форма (GDPR чл. 13): за какво са данните и къде е политиката. 24.12.2026 */
export function LichniDanni({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <p className={className} style={style}>
      С данните ти се свързваме с теб и подготвяме разговора.{" "}
      <a href="/privacy" target="_blank" rel="noopener" className="underline underline-offset-2">
        Политика за поверителност
      </a>
    </p>
  );
}
