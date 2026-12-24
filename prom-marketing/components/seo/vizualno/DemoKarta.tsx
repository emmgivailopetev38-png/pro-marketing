/* Лентата „Виж демото“ в героя на браншовите ръководства. */
import Link from "next/link";

const IME: Record<string, string> = {
  "/demo/hotel": "хотел",
  "/demo/shop": "онлайн магазин",
  "/demo/transport": "транспортна фирма",
  "/demo/schetovodstvo": "счетоводна кантора",
};

export function DemoKarta({ href }: { href: string }) {
  const za = IME[href];
  return (
    <Link href={href} className="rk-demo">
      <svg viewBox="0 0 64 48" width="64" height="48" aria-hidden>
        <rect x="1.5" y="1.5" width="61" height="45" rx="6" fill="#fff" stroke="currentColor" strokeWidth="2" />
        <path d="M2 12h60" stroke="currentColor" strokeWidth="2" />
        <circle cx="8" cy="7" r="1.6" fill="currentColor" />
        <circle cx="13.5" cy="7" r="1.6" fill="currentColor" />
        <rect x="8" y="18" width="14" height="22" rx="2" fill="currentColor" opacity="0.18" />
        <path d="M28 40V32M35 40V27M42 40V30M49 40V21" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
      </svg>
      <span>
        <b>Виж демото{za ? ` за ${za}` : ""}</b>
        <small>Отваря се в браузъра и можеш да го разгледаш.</small>
      </span>
      <i aria-hidden>→</i>
    </Link>
  );
}
