import { Skeleton } from "@/components/dashboard/ui/Skeleton";

/** Placeholder plumber cards in the same grid as PlumberCardGrid (two columns on phones, three when there's room). */
export default function PlumberCardSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="@container" role="status" aria-label="Loading plumbers">
      <div className="grid grid-cols-2 gap-2.5 @[26rem]:gap-4 @[40rem]:gap-5 @[52rem]:grid-cols-3 @[52rem]:gap-6">
        {Array.from({ length: count }, (_, index) => (
          <div key={index} className="overflow-hidden rounded-xl border border-gray-100 bg-white sm:rounded-2xl">
            <Skeleton className="h-32 w-full rounded-none sm:h-44 lg:h-48" />
            <div className="space-y-2.5 p-3 sm:p-4">
              <div className="flex items-center gap-2">
                <Skeleton className="h-8 w-8 shrink-0 rounded-full sm:h-10 sm:w-10" />
                <div className="flex-1 space-y-1.5"><Skeleton className="h-3.5 w-3/4" /><Skeleton className="h-3 w-1/2" /></div>
              </div>
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-5/6" />
              <div className="flex gap-1.5 pt-1"><Skeleton className="h-5 w-14 rounded-full" /><Skeleton className="h-5 w-16 rounded-full" /><Skeleton className="hidden h-5 w-12 rounded-full sm:block" /></div>
              <Skeleton className="mt-1 h-8 w-full rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
