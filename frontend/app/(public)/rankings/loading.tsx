import PublicPageSkeleton from "@/components/loading/PublicPageSkeleton";
import PageLoadingBadge from "@/components/loading/PageLoadingBadge";

/** Top 10 / Top 50 pages — shown at once while the next page loads. */
export default function Loading() {
  return (
    <>
      <PageLoadingBadge />
      <div className="pf-loading-enter"><PublicPageSkeleton /></div>
    </>
  );
}
