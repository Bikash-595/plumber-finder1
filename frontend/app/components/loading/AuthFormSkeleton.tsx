import { Skeleton } from "@/components/dashboard/ui/Skeleton";

/** Sign-in / sign-up pages while they load: a centred form card. */
export default function AuthFormSkeleton() {
  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-[#f6f8fb] px-4 py-12" aria-busy="true">
      <div className="w-full max-w-md space-y-4 rounded-2xl bg-white p-8 shadow-sm ring-1 ring-gray-100">
        <Skeleton className="mx-auto h-12 w-12 rounded-full" />
        <Skeleton className="mx-auto h-6 w-48" />
        <Skeleton className="mx-auto h-3.5 w-64 max-w-full" />
        <Skeleton className="h-11 w-full rounded-full" />
        <Skeleton className="h-11 w-full rounded-xl" />
        <Skeleton className="h-11 w-full rounded-xl" />
        <Skeleton className="h-11 w-full rounded-full" />
      </div>
    </main>
  );
}
