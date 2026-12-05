import DashboardContentSkeleton from "@/components/loading/DashboardContentSkeleton";
import PageLoadingBadge from "@/components/loading/PageLoadingBadge";

/** A dashboard page (the sidebar and top bar stay) — shown at once while the next page loads. */
export default function Loading() {
  return (
    <>
      <PageLoadingBadge />
      <div className="pf-loading-enter"><DashboardContentSkeleton /></div>
    </>
  );
}
