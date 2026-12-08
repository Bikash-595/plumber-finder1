"use client";

import { FaSignOutAlt } from "react-icons/fa";
import SidebarBrand from "./SidebarBrand";
import SidebarGroup from "./SidebarGroup";
import SidebarRail from "./SidebarRail";
import SidebarStatus from "./SidebarStatus";
import type { SidebarConfig } from "./sidebarTypes";
import { useSidebarNavigation } from "./useSidebarNavigation";

/**
 * The sidebar of the customer, company and freelancer dashboards: a light panel with the brand, a status card,
 * collapsible groups of links and log out. `mode` "icons" is the collapsed laptop rail.
 */
export default function DashboardSidebarNav({
  config,
  mode = "open",
  onLinkClick,
}: {
  config: SidebarConfig;
  mode?: "open" | "icons";
  onLinkClick?: () => void;
}) {
  const nav = useSidebarNavigation(
    config.sections,
    config.exactRoutes,
    onLinkClick,
  );
  if (mode === "icons")
    return (
      <SidebarRail
        config={config}
        isActive={nav.isActive}
        onNavigate={nav.navigate}
        onLogout={nav.logout}
      />
    );

  return (
    <aside className="flex h-full w-full flex-col overflow-hidden border-r border-gray-200 bg-gradient-to-b from-white via-white to-gray-50">
      <header className="flex h-[72px] shrink-0 items-center border-b border-gray-100 px-3">
        <SidebarBrand brand={config.brand} onNavigate={nav.navigate} />
      </header>
      {config.status && (
        <div className="shrink-0 px-4 pt-4">
          <SidebarStatus status={config.status} />
        </div>
      )}
      <nav
        aria-label={config.ariaLabel}
        className="min-h-0 flex-1 overflow-y-auto px-3 py-4 [scrollbar-color:#e5e7eb_transparent] [scrollbar-width:thin]"
      >
        <div className="space-y-4">
          {config.sections.map((section) => (
            <SidebarGroup
              key={section.label}
              section={section}
              open={nav.isOpen(section.label)}
              onToggle={() => nav.toggle(section.label)}
              isActive={nav.isActive}
              badge={config.badge}
              onNavigate={nav.navigate}
            />
          ))}
        </div>
      </nav>
      <footer className="shrink-0 border-t border-gray-100 p-3">
        {config.footer}
        <button
          type="button"
          onClick={nav.logout}
          className="group flex min-h-11 w-full items-center gap-3 rounded-xl px-2.5 text-sm font-semibold text-gray-500 transition hover:bg-red-50 hover:text-red-600"
        >
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-gray-100 transition group-hover:bg-red-100">
            <FaSignOutAlt className="h-4 w-4" aria-hidden />
          </span>
          Log out
        </button>
      </footer>
    </aside>
  );
}
