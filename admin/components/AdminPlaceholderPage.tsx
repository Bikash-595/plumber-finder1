import type { ReactNode } from "react";
import Link from "next/link";
import AdminSectionPage from "@/components/AdminSectionPage";

interface AdminPlaceholderPageProps {
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  children?: ReactNode;
}

export default function AdminPlaceholderPage({
  title,
  description,
  actionLabel,
  actionHref,
  children,
}: AdminPlaceholderPageProps) {
  return (
    <AdminSectionPage
      title={title}
      description={description}
      actions={
        actionHref ? (
          <Link
            href={actionHref}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-[#0b1f3b] shadow-sm transition hover:bg-gray-100"
          >
            {actionLabel || "Back"}
          </Link>
        ) : undefined
      }
    >
      {/* Honest signal: these pages are planned, and any figures shown are illustrative, not live data. */}
      <div className="mb-4 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
        <span className="mt-0.5 inline-flex h-6 shrink-0 items-center rounded-full bg-amber-400/30 px-2 text-[11px] font-bold uppercase tracking-wide text-amber-800">Coming soon</span>
        <p className="text-sm text-amber-900">This section isn&apos;t live yet. Any numbers below are sample figures to show the layout — not real data. The working tools are in the sidebar sections above.</p>
      </div>
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <p className="text-sm text-gray-700">{description}</p>
        {children ? (
          <div className="mt-6 text-sm text-gray-600">{children}</div>
        ) : (
          <div className="mt-6 rounded-2xl bg-slate-50 p-4 text-sm text-gray-700">
            This area is reserved for advanced admin controls and reports for the selected section.
          </div>
        )}
      </section>
    </AdminSectionPage>
  );
}
