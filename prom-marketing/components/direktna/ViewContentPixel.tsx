"use client";
import { useEffect } from "react";
import { newEventId, track as pixelTrack } from "@/lib/meta/pixel-client";

/**
 * ViewContent за директната фуния (PageView го праща MetaPixel от layout-а).
 * Пикселът се зарежда асинхронно — чакаме го до ~3 сек., после пращаме веднъж.
 */
export function ViewContentPixel({ contentName }: { contentName: string }) {
  useEffect(() => {
    let sent = false;
    let tries = 0;
    const send = () => {
      if (sent) return;
      if (typeof window.fbq !== "function" && tries++ < 12) {
        timer = window.setTimeout(send, 250);
        return;
      }
      sent = true;
      pixelTrack("ViewContent", { eventID: newEventId(), params: { content_name: contentName, content_category: "direktna_funia" } });
    };
    let timer = window.setTimeout(send, 0);
    return () => window.clearTimeout(timer);
  }, [contentName]);
  return null;
}
