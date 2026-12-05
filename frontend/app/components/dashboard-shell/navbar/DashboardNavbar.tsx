"use client";

import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { FaBars } from "react-icons/fa";
import { readStoredUser } from "@/components/utils/auth";
import AccountDropdown from "./AccountDropdown";
import QuickLinks from "./QuickLinks";
import type { NavbarConfig } from "./navbarTypes";
import { pageTitle } from "./pageTitle";

// The signed-in account is read from this browser's storage (nothing on the server, so the fallback is shown there).
const subscribe = (callback: () => void) => { window.addEventListener("storage", callback); return () => window.removeEventListener("storage", callback); };
const readUserJson = () => { const user = readStoredUser(); return user ? JSON.stringify({ name: user.name, email: user.email }) : ""; };

/**
 * The top bar of the customer, company and freelancer dashboards: menu button and page title, search, quick links,
 * notifications and the account menu. Everything is white; hovering anything clickable shows the brand yellow.
 */
export default function DashboardNavbar({ config, onToggleSidebar }: { config: NavbarConfig; onToggleSidebar: () => void }) {
  const pathname = usePathname();
  const userJson = useSyncExternalStore(subscribe, readUserJson, () => "");
  const user = userJson ? (JSON.parse(userJson) as { name?: string; email?: string }) : null;

  return (
    <div className="border-b border-gray-200/80 bg-white/90 text-gray-900 backdrop-blur-xl supports-[backdrop-filter]:bg-white/80">
      <div className="flex min-h-16 flex-wrap items-center justify-between gap-x-4 gap-y-0 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button type="button" onClick={onToggleSidebar} aria-label="Toggle menu"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-gray-200 bg-white text-gray-700 shadow-sm transition hover:border-[#FFD60A] hover:bg-[#FFD60A] hover:text-black active:scale-95">
            <FaBars className="h-4 w-4" aria-hidden />
          </button>
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-gray-400">
              <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[#FFD60A]" />{config.area}
            </p>
            <p className="truncate text-lg font-extrabold tracking-tight text-gray-900 sm:text-xl">{pageTitle(pathname, config.home)}</p>
          </div>
        </div>

        {config.search}
        {config.quickLinks?.length ? <QuickLinks links={config.quickLinks} pathname={pathname} home={config.home.href} /> : null}

        <div className="flex items-center gap-2">
          {config.bell}
          <AccountDropdown name={user?.name || config.fallback.name} email={user?.email || config.fallback.email} role={config.fallback.role} links={config.menu} />
        </div>

        {config.quickLinks?.length ? <QuickLinks mobile links={config.quickLinks} pathname={pathname} home={config.home.href} /> : null}
      </div>
    </div>
  );
}
