"use client";

/* <video>, чийто плакат се тегли чак когато наближи екрана — за сървърните страници. */

import { useRef, type VideoHTMLAttributes } from "react";
import { useBlizo } from "@/lib/ui/use-blizo";

export function VideoSPlakat({ poster, ...props }: VideoHTMLAttributes<HTMLVideoElement>) {
  const ref = useRef<HTMLVideoElement>(null);
  const blizo = useBlizo(ref);
  return <video {...props} ref={ref} poster={blizo ? poster : undefined} />;
}
