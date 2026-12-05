import AuthFormSkeleton from "@/components/loading/AuthFormSkeleton";
import PageLoadingBadge from "@/components/loading/PageLoadingBadge";

/** Sign-in and sign-up pages — shown at once while the next page loads. */
export default function Loading() {
  return (
    <>
      <PageLoadingBadge />
      <div className="pf-loading-enter"><AuthFormSkeleton /></div>
    </>
  );
}
