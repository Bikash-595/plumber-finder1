import { Skeleton } from "@/components/dashboard/ui/Skeleton";

const Card = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => <div className={`rounded-2xl border border-gray-100 bg-white p-5 shadow-sm ${className}`}>{children}</div>;

/** The plumber profile page's layout in placeholder blocks: header, stats, sections, and the booking sidebar. */
export default function ProfileSkeleton() {
  return (
    <main className="min-h-screen bg-gray-50" aria-busy="true">
      <div className="mx-auto max-w-7xl px-3 py-5 sm:px-6 sm:py-8 lg:px-8">
        <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)] lg:gap-8">
          <div className="min-w-0 space-y-5 sm:space-y-6">
            <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
              <Skeleton className="h-40 w-full rounded-none sm:h-56" />
              <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-end">
                <Skeleton className="-mt-14 h-24 w-24 shrink-0 rounded-2xl ring-4 ring-white" />
                <div className="flex-1 space-y-2"><Skeleton className="h-6 w-2/3" /><Skeleton className="h-4 w-1/2" /><div className="flex gap-2 pt-1"><Skeleton className="h-6 w-20 rounded-full" /><Skeleton className="h-6 w-24 rounded-full" /></div></div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <Card key={i} className="space-y-2 p-4"><Skeleton className="h-6 w-12" /><Skeleton className="h-3 w-20" /></Card>)}</div>
            <Card className="space-y-3"><Skeleton className="h-5 w-40" /><Skeleton className="h-3 w-full" /><Skeleton className="h-3 w-11/12" /><Skeleton className="h-3 w-4/5" /></Card>
            <Card className="space-y-4"><Skeleton className="h-5 w-32" /><div className="grid gap-3 sm:grid-cols-2">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-20 w-full rounded-xl" />)}</div></Card>
            <Card className="space-y-3"><Skeleton className="h-5 w-36" /><div className="grid grid-cols-3 gap-2">{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="aspect-square w-full rounded-xl" />)}</div></Card>
          </div>
          <aside className="min-w-0 space-y-5 sm:space-y-6">
            <Card className="space-y-3"><Skeleton className="h-5 w-28" /><Skeleton className="h-10 w-full rounded-full" /><Skeleton className="h-10 w-full rounded-full" /></Card>
            <Card className="space-y-3"><Skeleton className="h-5 w-32" /><Skeleton className="h-11 w-full rounded-xl" /><Skeleton className="h-11 w-full rounded-xl" /><Skeleton className="h-11 w-full rounded-xl" /><Skeleton className="h-11 w-full rounded-full" /></Card>
          </aside>
        </div>
      </div>
    </main>
  );
}
