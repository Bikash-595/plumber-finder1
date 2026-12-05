import type { SidebarConfig } from "./sidebarTypes";

/** A short status line under the brand ("2 active bookings", "Ready to work"). */
export default function SidebarStatus({ status }: { status: NonNullable<SidebarConfig["status"]> }) {
  const Icon = status.icon;
  return (
    <div className="relative overflow-hidden rounded-2xl border border-gray-200 bg-gradient-to-br from-white to-gray-50 p-3.5 shadow-sm">
      <span aria-hidden className="absolute -right-6 -top-6 h-16 w-16 rounded-full bg-[#FFD60A]/20 blur-xl" />
      <div className="relative flex items-start gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
          <Icon className="h-4 w-4" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-gray-900">{status.title}</p>
          <p className="mt-0.5 text-xs leading-5 text-gray-500">{status.text}</p>
        </div>
      </div>
    </div>
  );
}
