import BlogSkeleton from "@/components/loading/BlogSkeleton";
import PageLoadingBadge from "@/components/loading/PageLoadingBadge";

/** One article — shown at once while the next page loads. */
export default function Loading() {
  return (
    <>
      <PageLoadingBadge />
      <div className="pf-loading-enter"><BlogSkeleton variant="article" /></div>
    </>
  );
}
