import { Skeleton } from "@/components/dashboard/ui/Skeleton";
import PlumberCardSkeleton from "./PlumberCardSkeleton";

/** Any public page while it loads: a title area, a search/filter bar, and a grid of cards. */
export default function PublicPageSkeleton({ withFilters = false }: { withFilters?: boolean }) {
  return (
    <main className="min-h-screen bg-white" aria-busy="true">
      <div className="mx-auto max-w-7xl space-y-6 px-3 py-6 sm:px-6 sm:py-10 lg:px-8">
        <div className="space-y-3"><Skeleton className="h-8 w-2/3 max-w-md" /><Skeleton className="h-4 w-full max-w-xl" /></div>
        <div className="flex flex-wrap gap-2"><Skeleton className="h-11 min-w-[12rem] flex-1 rounded-full" /><Skeleton className="h-11 w-32 rounded-full" /><Skeleton className="h-11 w-24 rounded-full" /></div>
        <div className={withFilters ? "grid gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]" : ""}>
          {withFilters && <div className="hidden space-y-3 lg:block">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-24 w-full rounded-2xl" />)}</div>}
          <PlumberCardSkeleton count={6} />
        </div>
      </div>
    </main>
  );
}
