/* Знакът на примерния хотел: планина и слънце (SVG, без файл). Името Korona е от образеца. */
export function Korona({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 22" aria-hidden="true" focusable="false">
      <circle cx="23" cy="6" r="3.2" fill="currentColor" />
      <path d="M1 21L11 7l5 7 3-4 12 11z" fill="currentColor" />
    </svg>
  );
}
