"use client";
import { useEffect } from "react";
import Cal, { getCalApi } from "@calcom/embed-react";
import { trackBookingSuccess } from "@/lib/cal/embed";

const USERNAME = process.env.NEXT_PUBLIC_CAL_USERNAME ?? "promarketing";
const SLUG = process.env.NEXT_PUBLIC_CAL_EVENT_SLUG ?? "consultation";

export function BookingEmbed({ calLink, guests }: { calLink?: string; guests?: string[] } = {}) {
  useEffect(() => {
    (async () => {
      const cal = await getCalApi({ namespace: "booking-inline" });
      cal("ui", {
        theme: "light",
        // 22.12.2026: календарът е в зелената гама на сайта
        cssVarsPerTheme: {
          light: { "cal-brand": "#17693a", "cal-brand-emphasis": "#0f4d2a", "cal-brand-text": "#ffffff", "cal-text": "#3f3b38", "cal-text-emphasis": "#1c1917" },
          dark: { "cal-brand": "#17693a" },
        },
        hideEventTypeDetails: false,
      });
      // Без това записаната среща не стига до Meta: вграденият календар е
      // iframe и пикселът не вижда нищо вътре в него. Реклами, които водят
      // насам, иначе оптимизират на сляпо.
      cal("on", {
        action: "bookingSuccessful",
        callback: (e: unknown) => {
          trackBookingSuccess((e as { detail?: unknown } | undefined)?.detail);
        },
      });
    })();
  }, []);

  return (
    // Cal сам преоразмерява iframe-а до съдържанието си (auto-resize), а
    // СТРАНИЦАТА скролва — никакъв вложен скрол-капан на телефон. На мобилно
    // Cal минава в подреден (stacked) изглед автоматично; minHeight пази от
    // колапс докато зарежда.
    <Cal
      namespace="booking-inline"
      calLink={calLink ?? `${USERNAME}/${SLUG}`}
      style={{ width: "100%", height: "auto", minHeight: "560px", overflow: "visible" }}
      // „guests" предпопълва полето Add guests — така клоузърът получава
      // поканата с Meet линка в момента на записването, не чак когато мине
      // календарната задача. Човекът може да го махне, тогава §18 го добавя.
      config={{ layout: "month_view", theme: "light", ...(guests?.length ? { guests } : {}) }}
    />
  );
}
