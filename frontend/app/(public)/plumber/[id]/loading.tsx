import ProfileSkeleton from "@/components/loading/ProfileSkeleton";
import PageLoadingBadge from "@/components/loading/PageLoadingBadge";

/** A plumber's profile and its pages — shown at once while the next page loads. */
export default function Loading() {
  return (
    <>
      <PageLoadingBadge />
      <div className="pf-loading-enter"><ProfileSkeleton /></div>
    </>
  );
}
