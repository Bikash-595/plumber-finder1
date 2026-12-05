import BlogSkeleton from "@/components/loading/BlogSkeleton";
import PageLoadingBadge from "@/components/loading/PageLoadingBadge";

/** The blog list — shown at once while the next page loads. */
export default function Loading() {
  return (
    <>
      <PageLoadingBadge />
      <div className="pf-loading-enter"><BlogSkeleton /></div>
    </>
  );
}
