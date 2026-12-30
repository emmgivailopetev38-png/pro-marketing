import Link from "next/link";
import { CookieSettingsItem } from "@/components/effects/CookieSettingsItem";
import { Logo } from "@/components/landing/Logo";
import { SAIT_TEL_DISPLAY, SAIT_TEL_HREF } from "@/lib/site/kontakt";
import s from "./prezentacia.module.css";

/* Шапката и долният край на /prezentacia и /chas: без общото меню, за да остане човекът при календара. */

export function Shapka() {
  return (
    <header className={`v2-wrap ${s.shapka}`}>
      <Link href="/" aria-label="ProMarketing, към сайта">
        <Logo markId="pm-prezentacia" />
      </Link>
      <a href={SAIT_TEL_HREF} className={s.tel}>
        {SAIT_TEL_DISPLAY}
      </a>
    </header>
  );
}

export function DolenKrai() {
  return (
    <footer className={s.futar}>
      <div className="v2-wrap">
        <p>
          🌐 <a href="https://petevai.com">petevai.com</a> · <Link href="/">promarketing.pw</Link>
        </p>
        <ul>
          <li>
            <Link href="/privacy">Поверителност</Link>
          </li>
          <li>
            <Link href="/terms">Условия</Link>
          </li>
          <CookieSettingsItem />
        </ul>
        <p>ProMarketing · ЕИК 207223552</p>
      </div>
    </footer>
  );
}
