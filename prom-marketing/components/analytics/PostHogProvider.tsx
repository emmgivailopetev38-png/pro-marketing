"use client";
import { useEffect, Suspense } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import posthog from "posthog-js";
import { PostHogProvider as PHProvider } from "posthog-js/react";
import { eChastenPat } from "@/lib/site/chastni-patishta";

let initialized = false;

function initPostHog() {
  if (initialized || typeof window === "undefined") return;
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;
  if (!key || !host) return;
  posthog.init(key, {
    api_host: host,
    capture_pageview: false, // we handle this manually below
    capture_pageleave: true,
    person_profiles: "identified_only",
    autocapture: true,
    session_recording: { maskAllInputs: true },
  });
  // Expose the singleton so lib/analytics/track.ts can reach the same
  // instance regardless of how the bundler splits chunks.
  (window as Window & { posthog?: typeof posthog }).posthog = posthog;
  initialized = true;
}

function PageViewTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (!pathname || eChastenPat(pathname)) return;
    const qs = searchParams?.toString();
    const url = qs ? `${pathname}?${qs}` : pathname;
    posthog.capture("$pageview", { $current_url: window.location.origin + url });
  }, [pathname, searchParams]);

  return null;
}

export function PostHogProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const chasten = eChastenPat(pathname);
  useEffect(() => {
    if (chasten) {
      // Частна страница: не тръгва; ако вече е тръгнал от публична, спира записа.
      if (initialized) posthog.stopSessionRecording();
      return;
    }
    initPostHog();
  }, [chasten]);

  if (!process.env.NEXT_PUBLIC_POSTHOG_KEY || chasten) {
    return <>{children}</>;
  }

  return (
    <PHProvider client={posthog}>
      <Suspense fallback={null}>
        <PageViewTracker />
      </Suspense>
      {children}
    </PHProvider>
  );
}
