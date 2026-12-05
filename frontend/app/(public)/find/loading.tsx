import PublicPageSkeleton from "@/components/loading/PublicPageSkeleton";
import PageLoadingBadge from "@/components/loading/PageLoadingBadge";

/** Find a plumber (filters beside the results) — shown at once while the next page loads. */
export default function Loading() {
  return (
    <>
      <PageLoadingBadge />
      <div className="pf-loading-enter"><PublicPageSkeleton withFilters /></div>
    </>
  );
}
