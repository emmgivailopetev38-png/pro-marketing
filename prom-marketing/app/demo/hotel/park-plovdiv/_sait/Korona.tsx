/* Малката златна корона от логото на хотела, нарисувана наново (SVG, без файл). */
export function Korona({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 22" aria-hidden="true" focusable="false">
      <path d="M2 7l6.5 5L16 2l7.5 10L30 7l-3 12H5z" fill="currentColor" />
      <rect x="5" y="19.5" width="22" height="2.5" rx="1" fill="currentColor" />
      <circle cx="2" cy="6" r="1.8" fill="currentColor" />
      <circle cx="16" cy="1.8" r="1.8" fill="currentColor" />
      <circle cx="30" cy="6" r="1.8" fill="currentColor" />
    </svg>
  );
}
