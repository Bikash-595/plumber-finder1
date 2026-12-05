/** Placeholder blocks shown while data loads (keeps the layout from jumping); a soft light sweeps across them. */
export function Skeleton({ className = "", dark = false }: { className?: string; dark?: boolean }) {
  return <span aria-hidden className={`pf-shimmer block rounded-lg ${dark ? "pf-shimmer-dark" : ""} ${className}`} />;
}

export function SkeletonRows({ rows = 3, className = "h-20" }: { rows?: number; className?: string }) {
  return (
    <div className="space-y-3" role="status" aria-label="Loading">
      {Array.from({ length: rows }, (_, index) => <Skeleton key={index} className={`w-full rounded-2xl ${className}`} />)}
    </div>
  );
}
