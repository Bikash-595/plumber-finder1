import { Skeleton } from "@/components/dashboard/ui/Skeleton";

/** A dashboard page while it loads (inside the dashboard frame): heading, stat cards, and two panels. */
export default function DashboardContentSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="flex items-center gap-3"><Skeleton className="h-11 w-11 rounded-xl" /><div className="space-y-2"><Skeleton className="h-6 w-48" /><Skeleton className="h-3.5 w-72 max-w-full" /></div></div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="space-y-3 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm"><Skeleton className="h-9 w-9 rounded-xl" /><Skeleton className="h-6 w-16" /><Skeleton className="h-3 w-24" /></div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="space-y-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <Skeleton className="h-5 w-40" />
          {Array.from({ length: 4 }, (_, i) => <div key={i} className="flex items-center gap-3"><Skeleton className="h-10 w-10 shrink-0 rounded-full" /><div className="flex-1 space-y-2"><Skeleton className="h-3.5 w-2/3" /><Skeleton className="h-3 w-1/3" /></div><Skeleton className="h-6 w-16 rounded-full" /></div>)}
        </div>
        <div className="space-y-3 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"><Skeleton className="h-5 w-32" />{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-14 w-full rounded-xl" />)}</div>
      </div>
    </div>
  );
}
