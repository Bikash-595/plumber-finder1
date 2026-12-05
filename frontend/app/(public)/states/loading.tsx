import PublicPageSkeleton from "@/components/loading/PublicPageSkeleton";
import PageLoadingBadge from "@/components/loading/PageLoadingBadge";

/** Plumbers by state and city — shown at once while the next page loads. */
export default function Loading() {
  return (
    <>
      <PageLoadingBadge />
      <div className="pf-loading-enter"><PublicPageSkeleton withFilters /></div>
    </>
  );
}
