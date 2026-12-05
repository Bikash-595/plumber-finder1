/** A small floating "Loading" pill with a bouncing water drop, shown on top of a page's loading skeleton. */
export default function PageLoadingBadge({ label = "Loading" }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed left-1/2 top-20 z-[60] -translate-x-1/2 lg:top-36">
      <div className="pf-loading-enter flex items-center gap-2.5 rounded-full bg-[#0b1f3b]/95 py-2 pl-2.5 pr-4 text-sm font-semibold text-white shadow-xl ring-1 ring-white/10 backdrop-blur">
        <span className="relative flex h-6 w-6 items-center justify-center" aria-hidden>
          <span className="pf-ripple absolute h-5 w-5 rounded-full border-2 border-[#FFD60A]/70" />
          <svg viewBox="0 0 24 24" className="pf-drop h-4 w-4 text-[#FFD60A]" fill="currentColor"><path d="M12 2.5c-.3 0-.6.14-.79.4C9.7 4.9 5.5 10.6 5.5 14.5a6.5 6.5 0 0 0 13 0c0-3.9-4.2-9.6-5.71-11.6a1 1 0 0 0-.79-.4Z" /></svg>
        </span>
        {label}
        <span className="flex gap-0.5" aria-hidden>
          {[0, 1, 2].map((i) => <span key={i} className="pf-dot h-1 w-1 rounded-full bg-white" style={{ animationDelay: `${i * 0.15}s` }} />)}
        </span>
      </div>
    </div>
  );
}
