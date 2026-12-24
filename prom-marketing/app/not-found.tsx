import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";

// Next сам слага <meta name="robots" content="noindex"> на 404. `robots: null`
// маха наследения от корена „index, follow“, за да остане само този един.
export const metadata: Metadata = {
  title: "Страницата не е намерена",
  robots: null,
};

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center px-6 text-center">
      <div>
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--color-accent-cyan)]">
          {"// 404"}
        </p>
        <h1 className="mt-3 font-display text-3xl font-bold sm:text-5xl">Страницата не съществува</h1>
        <Button asChild className="mt-8"><Link href="/">Обратно към началото</Link></Button>
      </div>
    </div>
  );
}
