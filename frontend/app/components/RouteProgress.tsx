"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

// A thin progress bar across the top of the screen while moving from one page to another — it starts when a link is
// clicked (or the app navigates) and finishes when the new page is ready. Dependency-free: it detects the start from
// link clicks and history changes, and the finish from the URL actually changing.

function ProgressBar() {
  const pathname = usePathname();
  const search = useSearchParams();
  const [active, setActive] = useState(false);
  const [progress, setProgress] = useState(0);
  const delay = useRef<number | null>(null);
  const trickle = useRef<number | null>(null);
  const hide = useRef<number | null>(null);
  const firstRun = useRef(true);
  // Show the bar only if the navigation takes longer than this, so instant page changes don't flash it.
  const SHOW_AFTER_MS = 120;

  const clear = useCallback(() => {
    for (const ref of [delay, trickle, hide]) { if (ref.current) { window.clearTimeout(ref.current); window.clearInterval(ref.current); ref.current = null; } }
  }, []);

  const start = useCallback(() => {
    clear();
    delay.current = window.setTimeout(() => {
      setActive(true);
      setProgress(8);
      // Creep towards 90% so the bar keeps moving while the page loads, then the finish snaps it to 100%.
      trickle.current = window.setInterval(() => setProgress((p) => (p < 90 ? p + (90 - p) * 0.12 : p)), 200);
    }, SHOW_AFTER_MS);
  }, [clear]);

  const finish = useCallback(() => {
    // The navigation was instant (bar never shown): just drop the pending timer, no flash.
    if (delay.current) { clear(); return; }
    clear();
    setProgress(100);
    hide.current = window.setTimeout(() => { setActive(false); setProgress(0); }, 280);
  }, [clear]);

  // Detect the start of a navigation.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element | null)?.closest?.("a");
      const href = link?.getAttribute("href");
      if (!link || !href || href.startsWith("#") || link.target === "_blank" || link.hasAttribute("download")) return;
      try {
        const url = new URL(link.href, window.location.href);
        if (url.origin !== window.location.origin) return; // external link: the browser leaves this page
        if (url.pathname === window.location.pathname && url.search === window.location.search) return; // same page
        start();
      } catch { /* not a real URL */ }
    };
    // router.push / router.replace update history directly (e.g. sidebar buttons that call the router).
    const origPush = history.pushState.bind(history);
    const origReplace = history.replaceState.bind(history);
    history.pushState = (...args) => { start(); return origPush(...args); };
    history.replaceState = (...args) => { start(); return origReplace(...args); };
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("click", onClick);
      history.pushState = origPush;
      history.replaceState = origReplace;
    };
  }, [start]);

  // The URL changed → the new page is on screen → finish the bar. (Skip the very first render.)
  useEffect(() => {
    if (firstRun.current) { firstRun.current = false; return; }
    finish();
  }, [pathname, search, finish]);

  if (!active) return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[9999] h-[3px]">
      {/* A shining brand-gradient bar with a glowing tip that races ahead of it. */}
      <div className="pf-progress-bar relative h-full rounded-r-full shadow-[0_0_10px_rgba(255,183,3,0.75)] transition-[width] duration-300 ease-out" style={{ width: `${progress}%` }}>
        <span className="absolute -top-[3px] right-0 h-[9px] w-24 rounded-full bg-[#FFD60A]/60 blur-[6px]" />
      </div>
    </div>
  );
}

/** useSearchParams needs a Suspense boundary; the bar renders nothing on the server. */
export default function RouteProgress() {
  return <Suspense fallback={null}><ProgressBar /></Suspense>;
}
