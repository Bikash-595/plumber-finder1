import { Skeleton } from "@/components/dashboard/ui/Skeleton";

/** Blog pages while they load: a list of article cards, or (variant="article") one article. */
export default function BlogSkeleton({ variant = "list" }: { variant?: "list" | "article" }) {
  if (variant === "article") {
    return (
      <main className="min-h-screen bg-white" aria-busy="true">
        <div className="mx-auto max-w-3xl space-y-5 px-4 py-10">
          <Skeleton className="h-4 w-24 rounded-full" />
          <Skeleton className="h-9 w-full" /><Skeleton className="h-9 w-3/4" />
          <div className="flex gap-3"><Skeleton className="h-4 w-28" /><Skeleton className="h-4 w-20" /></div>
          <Skeleton className="aspect-[16/9] w-full rounded-2xl" />
          {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className={`h-3.5 ${i % 3 === 2 ? "w-4/5" : "w-full"}`} />)}
        </div>
      </main>
    );
  }
  return (
    <main className="min-h-screen bg-white" aria-busy="true">
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
        <div className="space-y-3"><Skeleton className="h-8 w-56" /><Skeleton className="h-4 w-full max-w-lg" /></div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="overflow-hidden rounded-2xl border border-gray-100 bg-white">
              <Skeleton className="aspect-[16/10] w-full rounded-none" />
              <div className="space-y-2.5 p-4"><Skeleton className="h-3 w-20 rounded-full" /><Skeleton className="h-5 w-full" /><Skeleton className="h-3 w-full" /><Skeleton className="h-3 w-2/3" /></div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
