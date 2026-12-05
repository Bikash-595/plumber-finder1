import { Skeleton } from "@/components/dashboard/ui/Skeleton";
import DashboardContentSkeleton from "./DashboardContentSkeleton";

/** The whole dashboard (top bar, sidebar, content) in placeholder blocks — shown while the session is checked. */
export default function DashboardShellSkeleton() {
  return (
    <div className="flex min-h-screen flex-col bg-[#f5f6f8]" role="status" aria-label="Loading your dashboard">
      <div className="flex h-16 items-center justify-between border-b border-gray-200 bg-white px-4 sm:px-6">
        <div className="flex items-center gap-3"><Skeleton className="h-9 w-9 rounded-xl" /><Skeleton className="h-5 w-32" /></div>
        <div className="flex items-center gap-3"><Skeleton className="hidden h-9 w-56 rounded-full md:block" /><Skeleton className="h-9 w-9 rounded-full" /><Skeleton className="h-9 w-9 rounded-full" /></div>
      </div>
      <div className="flex flex-1">
        <aside className="hidden w-64 shrink-0 space-y-2 border-r border-gray-200 bg-white p-4 lg:block">
          {Array.from({ length: 9 }, (_, i) => <div key={i} className="flex items-center gap-3 px-2 py-1.5"><Skeleton className="h-5 w-5 rounded-md" /><Skeleton className={`h-4 ${i % 3 === 0 ? "w-32" : "w-24"}`} /></div>)}
        </aside>
        <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8"><DashboardContentSkeleton /></div>
      </div>
    </div>
  );
}
