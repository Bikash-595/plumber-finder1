"use client";

import { type ReactNode } from "react";
import { useInView } from "react-intersection-observer";
import { Skeleton } from "@/components/dashboard/ui/Skeleton";

/**
 * Shows `children` only when the section comes near the screen (400px ahead, so it's ready before it's seen); until
 * then a shimmering placeholder of about the same height holds its place, so the page doesn't jump. Use it for heavy,
 * below-the-fold parts (galleries, maps, embeds) — not for text search engines should read.
 */
export default function LazySection({ children, minHeight = 320, label }: { children: ReactNode; minHeight?: number; label?: string }) {
  const { ref, inView } = useInView({ triggerOnce: true, rootMargin: "400px 0px" });
  if (inView) return <>{children}</>;
  return (
    <div ref={ref} style={{ minHeight }} aria-busy="true" aria-label={label ? `Loading ${label}` : "Loading"} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <Skeleton className="h-5 w-40 rounded-lg" />
      <Skeleton className="mt-4 w-full rounded-xl" />
      <div className="mt-4 grid grid-cols-3 gap-3" style={{ height: Math.max(80, minHeight - 120) }}>
        <Skeleton className="h-full rounded-xl" />
        <Skeleton className="h-full rounded-xl" />
        <Skeleton className="h-full rounded-xl" />
      </div>
    </div>
  );
}
